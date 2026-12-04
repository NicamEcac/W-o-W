/**
 * WHISPERS OF WAR — ROBUST STORAGE & QUOTA MANAGEMENT SYSTEM
 * Protects localStorage against QuotaExceededError (e.g., 5MB browser quota limits).
 * Automatically detects quota pressure, aggressively prunes old non-essential logs,
 * compresses outbox history, and provides resilient in-memory/sessionStorage fallbacks.
 */

// In-memory fallback map for when localStorage is completely full or disabled
const memoryStore = new Map<string, string>();

/**
 * Checks if an error is a browser storage quota exceeded error
 */
export function isQuotaExceededError(err: unknown): boolean {
  if (!err) return false;
  const e = err as { name?: string; code?: number; number?: number; message?: string };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014 ||
    e.number === -2147024882 ||
    (typeof e.message === 'string' &&
      (e.message.toLowerCase().includes('quota') ||
        e.message.toLowerCase().includes('storage') ||
        e.message.toLowerCase().includes('exceeded')))
  );
}

/**
 * Sanitizes and compresses email outbox payload before writing to persistent storage.
 * Strips huge base64 image data URIs and inline style boilerplate.
 */
export function sanitizeOutboxJson(rawJson: string, maxItems = 15): string {
  try {
    const parsed = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return rawJson;

    const trimmed = parsed
      .filter((item) => item && typeof item === 'object')
      .slice(0, maxItems)
      .map((item: any) => {
        let cleanHtml = typeof item.htmlContent === 'string' ? item.htmlContent : '';
        if (cleanHtml) {
          // Strip inline style tags
          cleanHtml = cleanHtml.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
          // Strip massive base64 image strings
          cleanHtml = cleanHtml.replace(/src="data:image\/[^;]+;base64,[^"]+"/gi, 'src="" alt="[Logo]"');
          // Strip boilerplate wrapper tags
          cleanHtml = cleanHtml.replace(/<!DOCTYPE[^>]*>/gi, '').replace(/<\/?(html|head|body)[^>]*>/gi, '');
          // Truncate based on target items
          const maxHtmlLen = maxItems <= 5 ? 600 : 1200;
          if (cleanHtml.length > maxHtmlLen) {
            cleanHtml = cleanHtml.slice(0, maxHtmlLen) + '...';
          }
        }

        return {
          id: item.id,
          to: item.to,
          from: item.from,
          subject: item.subject,
          preview: (item.preview || item.subject || '').slice(0, 140),
          type: item.type,
          registrationId: item.registrationId,
          teamName: item.teamName,
          status: item.status,
          error: item.error,
          dispatchedAt: item.dispatchedAt,
          sentAt: item.sentAt,
          htmlContent: cleanHtml,
          eventId: item.eventId,
        };
      });

    return JSON.stringify(trimmed);
  } catch {
    return '[]';
  }
}

/**
 * Proactively cleans up non-essential cached data in localStorage to free up space
 */
export function runStorageCleanup(): void {
  if (typeof window === 'undefined') return;

  try {
    // 1. Prune Email Outbox: Sanitize and keep at most 10 recent emails
    try {
      const rawOutbox = localStorage.getItem('wow_email_outbox_v1');
      if (rawOutbox) {
        const cleaned = sanitizeOutboxJson(rawOutbox, 10);
        localStorage.setItem('wow_email_outbox_v1', cleaned);
      }
    } catch {
      try {
        localStorage.removeItem('wow_email_outbox_v1');
      } catch {}
    }

    // 2. Prune Audit Logs: Keep only 15 most recent entries
    try {
      for (const logKey of ['wow_audit_logs', 'wow_audit_logs_v1']) {
        const rawAudit = localStorage.getItem(logKey);
        if (rawAudit) {
          const parsed = JSON.parse(rawAudit);
          if (Array.isArray(parsed) && parsed.length > 15) {
            localStorage.setItem(logKey, JSON.stringify(parsed.slice(-15)));
          }
        }
      }
    } catch {}

    // 3. Prune Sent Email Deduplication Fingerprints: Keep only recent 25
    try {
      const rawFp = localStorage.getItem('wow_sent_email_fingerprints_v1');
      if (rawFp) {
        const parsed = JSON.parse(rawFp);
        if (Array.isArray(parsed) && parsed.length > 25) {
          localStorage.setItem(
            'wow_sent_email_fingerprints_v1',
            JSON.stringify(parsed.slice(-25))
          );
        }
      }
    } catch {}

    // 4. Remove transient drafts and old cache keys
    try {
      localStorage.removeItem('wow_mailbox_draft');
    } catch {}
  } catch {
    // Silent catch for background storage cleanup
  }
}

/**
 * Safely sets an item in localStorage with automatic quota recovery.
 * Never throws QuotaExceededError to caller.
 */
export function safeSetItem(key: string, value: string): boolean {
  if (typeof window === 'undefined') {
    memoryStore.set(key, value);
    return true;
  }

  // Always keep in-memory tier up-to-date as instant fallback
  memoryStore.set(key, value);

  // Proactive compression for known high-volume keys
  let targetValue = value;
  if (key === 'wow_email_outbox_v1') {
    targetValue = sanitizeOutboxJson(value, 15);
  }

  try {
    localStorage.setItem(key, targetValue);
    return true;
  } catch (err) {
    if (isQuotaExceededError(err)) {
      // Pass 1: Run non-essential cleanup
      runStorageCleanup();

      if (key === 'wow_email_outbox_v1') {
        targetValue = sanitizeOutboxJson(value, 8);
      }

      try {
        localStorage.setItem(key, targetValue);
        return true;
      } catch (retryErr) {
        if (isQuotaExceededError(retryErr)) {
          // Pass 2: Deep recovery by purging secondary logs
          try {
            localStorage.removeItem('wow_audit_logs');
            localStorage.removeItem('wow_audit_logs_v1');
            localStorage.removeItem('wow_sent_email_fingerprints_v1');
            localStorage.removeItem('wow_mailbox_draft');

            if (key === 'wow_email_outbox_v1') {
              targetValue = sanitizeOutboxJson(value, 5);
            }
            localStorage.setItem(key, targetValue);
            return true;
          } catch {
            // Proceed to sessionStorage fallback
          }
        }
      }
    }

    // Pass 3: Fallback to sessionStorage
    try {
      sessionStorage.setItem(key, targetValue);
      return true;
    } catch {
      // Memory store is already populated
      return true;
    }
  }
}

/**
 * Safely gets an item from localStorage, falling back to sessionStorage or memory store
 */
export function safeGetItem(key: string): string | null {
  if (typeof window === 'undefined') {
    return memoryStore.get(key) || null;
  }

  try {
    const fromLocal = localStorage.getItem(key);
    if (fromLocal !== null) return fromLocal;
  } catch {}

  try {
    const fromSession = sessionStorage.getItem(key);
    if (fromSession !== null) return fromSession;
  } catch {}

  return memoryStore.get(key) || null;
}

/**
 * Safely removes an item from all storage tiers
 */
export function safeRemoveItem(key: string): void {
  memoryStore.delete(key);
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(key);
  } catch {}

  try {
    sessionStorage.removeItem(key);
  } catch {}
}
