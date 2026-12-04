/**
 * WHISPERS OF WAR — EMAIL NOTIFICATION SYSTEM (Part 6)
 * Generates official tournament correspondence from Infinity LK Esports (infinitylanka.lk@gmail.com).
 * Enforces Requirements 10 (Rejection) and 11 (Approval).
 */

import { EmailLogEntry, EmailStatus } from '@/types/admin';
import { safeSetItem, safeGetItem } from '@/lib/storage/quotaManager';

import { OFFICIAL_SENDER_EMAIL } from './templates';
import { getAdminToken } from '@/lib/sync';

// Email templates live in ./templates (shared website-style layout)
export * from './templates';

/**
 * Helper to strip large embedded base64 images and styles before writing to outbox
 */
export function sanitizeOutboxHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/src="data:image\/[^;]+;base64,[^"]+"/gi, 'src="" alt="[Logo]"')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/<\/?(html|head|body)[^>]*>/gi, '')
    .trim();
}

/**
 * Directly records an already-dispatched or simulated email to the local outbox
 */
export function recordOutboxEmail(entryData: {
  to: string;
  from?: string;
  subject: string;
  preview?: string;
  type: EmailLogEntry['type'];
  registrationId?: string;
  teamName?: string;
  htmlContent: string;
  status?: 'SENT' | 'FAILED' | 'QUEUED';
}): EmailLogEntry {
  const nowIso = new Date().toISOString();
  const entry: EmailLogEntry = {
    id: 'EML-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    to: entryData.to,
    from: entryData.from || OFFICIAL_SENDER_EMAIL,
    subject: entryData.subject,
    preview: entryData.preview || entryData.subject,
    type: entryData.type,
    registrationId: entryData.registrationId || 'TOURNAMENT-NOTICE',
    teamName: entryData.teamName || 'Tournament Captain',
    status: entryData.status || 'SENT',
    dispatchedAt: nowIso,
    sentAt: nowIso,
    htmlContent: sanitizeOutboxHtml(entryData.htmlContent),
  };

  try {
    const existingJson = safeGetItem('wow_email_outbox_v1');
    const logs: EmailLogEntry[] = existingJson ? JSON.parse(existingJson) : [];
    logs.unshift(entry);
    safeSetItem('wow_email_outbox_v1', JSON.stringify(logs.slice(0, 15)));
  } catch (e) {
    console.warn('Failed to record email to outbox:', e);
  }

  return entry;
}

/**
 * Storage key for sent email fingerprints (Strict Idempotency Guard)
 */
const DEDUPLICATION_STORAGE_KEY = 'wow_sent_email_fingerprints_v1';

export function getSentEmailFingerprints(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = safeGetItem(DEDUPLICATION_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

export function recordSentEmailFingerprint(fingerprint: string): void {
  if (typeof window === 'undefined') return;
  try {
    const set = getSentEmailFingerprints();
    set.add(fingerprint);
    safeSetItem(DEDUPLICATION_STORAGE_KEY, JSON.stringify(Array.from(set).slice(-50)));
  } catch (e) {
    console.warn('Failed to record sent email fingerprint:', e);
  }
}

/**
 * Validates email format
 */
export function isValidEmailAddress(email: string): boolean {
  if (!email) return false;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).trim().toLowerCase());
}

/**
 * Dispatches an email notification:
 * 1. Validates recipient address
 * 2. Checks deduplication fingerprint (guarantees the same notification is never sent twice to the same participant)
 * 3. Dispatches via Google Apps Script with ONE standard consistent HTML template
 * 4. Circuit breaker protection against quota/retry spam
 * 5. Logs to local admin email outbox and server audit logs
 */
export async function dispatchEmailNotification(payload: {
  to: string;
  subject: string;
  htmlContent: string;
  textContent: string;
  type:
    | 'APPROVAL'
    | 'REJECTION'
    | 'RECEIVED'
    | 'MATCH_SCHEDULED'
    | 'MATCH_WINNER'
    | 'MATCH_LOSER'
    | 'ANNOUNCEMENT'
    | 'ADMIN_ALERT'
    | 'GROUP_ASSIGNMENT'
    | 'DISQUALIFICATION'
    | 'TEST';
  teamName?: string;
  registrationId?: string;
  captainName?: string;
  group?: string;
  reason?: string;
  customNote?: string;
  force?: boolean;
  eventId?: string;
  matchDetails?: {
    matchId?: string;
    teamA?: string;
    teamB?: string;
    stageName?: string;
    groupOrBracket?: string;
    format?: string;
    date?: string;
    time?: string;
    venue?: string;
  };
}): Promise<{
  success: boolean;
  status: EmailStatus;
  error?: string;
  message?: string;
  queued?: boolean;
  deduplicated?: boolean;
}> {
  const recipient = (payload.to || '').trim();

  // 1. Validate recipient
  if (!isValidEmailAddress(recipient)) {
    console.warn('Email dispatch aborted: Invalid recipient email address:', payload.to);
    return {
      success: false,
      status: 'FAILED',
      error: `Invalid or missing recipient email address: "${payload.to}"`,
      message: `Invalid recipient: ${payload.to}`,
    };
  }

  // 2. Strict Deduplication / Idempotency Check (Requirement 12)
  // Guarantee the same notification is never sent more than once for a given tournament event
  let fingerprint: string;
  const cleanRecipient = recipient.toLowerCase().trim();
  const cleanRegId = (payload.registrationId || '').toLowerCase().trim();

  if (payload.eventId) {
    fingerprint = `${payload.type}::${cleanRecipient}::${payload.eventId.trim()}`;
  } else if (payload.type === 'APPROVAL' || payload.type === 'REJECTION' || payload.type === 'RECEIVED' || payload.type === 'DISQUALIFICATION') {
    fingerprint = `${payload.type}::${cleanRecipient}::${cleanRegId}`;
  } else if (payload.type === 'GROUP_ASSIGNMENT') {
    fingerprint = `${payload.type}::${cleanRecipient}::${cleanRegId}::${payload.group || 'DRAW'}`;
  } else if (payload.matchDetails?.matchId) {
    fingerprint = `${payload.type}::${cleanRecipient}::${payload.matchDetails.matchId}`;
  } else {
    fingerprint = `${payload.type}::${cleanRecipient}::${cleanRegId}::${payload.subject.trim()}`;
  }

  if (!payload.force && payload.type !== 'ADMIN_ALERT' && payload.type !== 'ANNOUNCEMENT' && payload.type !== 'TEST') {
    const sentSet = getSentEmailFingerprints();
    if (sentSet.has(fingerprint)) {
      console.info(`[Email Deduplication] Suppressed duplicate ${payload.type} notification to ${recipient} (Fingerprint: ${fingerprint})`);
      return {
        success: true,
        status: 'DUPLICATE',
        queued: false,
        deduplicated: true,
        message: `Duplicate email suppressed for ${recipient}`,
      };
    }
  }

  // 3. Quota Exceeded Circuit Breaker (Prevents repeated retry loop every few seconds — Problems A & C)
  const quotaCooldownUntil = Number(safeGetItem('wow_email_quota_exceeded_until') || 0);
  if (!payload.force && payload.type !== 'TEST' && Date.now() < quotaCooldownUntil) {
    const remainingSeconds = Math.ceil((quotaCooldownUntil - Date.now()) / 1000);
    console.warn(`[Email Circuit Breaker] Suppressed email to ${recipient}. Google email quota exceeded. Cooldown active (${remainingSeconds}s remaining).`);
    return {
      success: false,
      status: 'QUOTA_EXCEEDED',
      error: 'Google email quota/rate limit has been reached. Please try again later.',
      message: 'Google email quota/rate limit has been reached. Please try again later.',
    };
  }

  const nowIso = new Date().toISOString();
  const entryId = 'EML-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5);

  let dispatchSuccess = true;
  let dispatchStatus: EmailStatus = 'SENT';
  let dispatchError: string | undefined;
  let isQueued = false;

  // 4. Dispatch via Google Apps Script Web App (Centralized Service)
  const scriptUrl =
    (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GOOGLE_APPS_SCRIPT_URL;

  if (!scriptUrl || !scriptUrl.startsWith('http')) {
    // No email backend configured: do NOT pretend the email was sent.
    dispatchSuccess = false;
    dispatchStatus = 'FAILED';
    dispatchError =
      'Email backend not configured: set VITE_GOOGLE_APPS_SCRIPT_URL in .env (or your hosting provider) and rebuild/restart the site.';
    console.error('[Email] ' + dispatchError);
  } else {
    const appsScriptBody = {
      action: 'sendEmail',
      // The backend only sends email for logged-in admins
      token: getAdminToken(),
      type: payload.type,
      to: recipient,
      recipient: recipient,
      subject: payload.subject,
      htmlBody: payload.htmlContent,
      htmlContent: payload.htmlContent,
      body: payload.textContent,
      textContent: payload.textContent,
      eventId: fingerprint,
      regId: payload.registrationId,
      registrationId: payload.registrationId,
      teamName: payload.teamName,
      captainName: payload.captainName,
      captainEmail: recipient,
      group: payload.group,
      reason: payload.reason,
      customNote: payload.customNote,
      ...(payload.matchDetails || {}),
    };

    try {
      const response = await fetch(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(appsScriptBody),
      });

      if (response.ok) {
        const json = await response.json().catch(() => ({ success: true, status: 'SENT' }));
        if (json && json.success === false) {
          dispatchSuccess = false;
          const rawMsg = json.message || json.errorDetails || '';

          if (json.errorCode === 'NOT_AUTHENTICATED') {
            dispatchStatus = 'FAILED';
            dispatchError = 'Not sent: your admin login has expired. Log in again and resend from Email Outbox.';
          } else if (json.status === 'QUOTA_EXCEEDED' || /service invoked too many times|quota|rate limit|limit exceeded/i.test(rawMsg)) {
            dispatchStatus = 'QUOTA_EXCEEDED';
            dispatchError = 'Google email quota/rate limit has been reached. Please try again later.';
            // Set 5 minute cooldown to stop repeated spamming
            safeSetItem('wow_email_quota_exceeded_until', String(Date.now() + 5 * 60 * 1000));
          } else if (
            json.status === 'AUTHORIZATION_REQUIRED' ||
            /https:\/\/www\.googleapis\.com\/auth\/script\.send_mail|permission|authorization|not have permission/i.test(rawMsg)
          ) {
            dispatchStatus = 'AUTHORIZATION_REQUIRED';
            dispatchError =
              'Apps Script authorization required for scope https://www.googleapis.com/auth/script.send_mail. Please authorize the script in Google Apps Script.';
            safeSetItem('wow_apps_script_auth_needed', 'true');
            if (typeof window !== 'undefined' && !(window as any).__appsScriptAuthWarned) {
              (window as any).__appsScriptAuthWarned = true;
              console.warn('Apps Script email dispatch notice:', dispatchError);
            }
          } else {
            dispatchStatus = (json.status as EmailStatus) || 'FAILED';
            dispatchError = json.message || 'Apps Script returned failure';
            console.warn('Apps Script email dispatch notice:', dispatchError);
          }
        } else {
          dispatchSuccess = true;
          dispatchStatus = (json && (json.status as EmailStatus)) || 'SENT';
          // Clear quota cooldown on successful dispatch
          if (typeof window !== 'undefined') {
            localStorage.removeItem('wow_email_quota_exceeded_until');
          }
        }
      } else {
        dispatchError = `Apps Script HTTP Error ${response.status}`;
        dispatchSuccess = false;
        dispatchStatus = 'FAILED';
      }
    } catch (err) {
      console.warn('Apps Script network dispatch exception:', err);
      dispatchError = err instanceof Error ? err.message : 'Network connection failure';
      dispatchSuccess = false;
      dispatchStatus = 'FAILED';
      isQueued = true;
    }
  }

  // 5. Record fingerprint on success to prevent future duplicate emails
  if (dispatchSuccess && payload.type !== 'ADMIN_ALERT' && payload.type !== 'ANNOUNCEMENT' && payload.type !== 'TEST') {
    recordSentEmailFingerprint(fingerprint);
  }

  // 6. Post to local server for audit trail and logging
  try {
    fetch('/api/email/dispatch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: entryId,
        to: recipient,
        subject: payload.subject,
        type: payload.type,
        teamName: payload.teamName,
        registrationId: payload.registrationId,
        status: dispatchStatus,
        error: dispatchError,
      }),
    }).catch(() => {});
  } catch {
    // Ignore client-side fetch errors for optional server logging
  }

  // 7. Log entry to Outbox (Single canonical log entry with comprehensive status)
  try {
    const entry: EmailLogEntry = {
      id: entryId,
      to: recipient,
      from: OFFICIAL_SENDER_EMAIL,
      subject: payload.subject,
      preview: payload.textContent.slice(0, 100) + '...',
      type:
        payload.type === 'RECEIVED'
          ? 'SUBMISSION_RECEIVED'
          : payload.type === 'ADMIN_ALERT'
          ? 'ANNOUNCEMENT'
          : payload.type,
      registrationId: payload.registrationId || 'TOURNAMENT-NOTICE',
      teamName: payload.teamName || 'Tournament Captain',
      status: dispatchStatus,
      error: dispatchError,
      errorMessage: dispatchError,
      eventId: fingerprint,
      eventType: payload.type,
      relatedMatch: payload.matchDetails?.matchId,
      relatedTeam: payload.teamName,
      dispatchedAt: nowIso,
      sentAt: dispatchSuccess ? nowIso : nowIso,
      htmlContent: sanitizeOutboxHtml(payload.htmlContent),
    };

    const existingJson = safeGetItem('wow_email_outbox_v1');
    const logs: EmailLogEntry[] = existingJson ? JSON.parse(existingJson) : [];
    logs.unshift(entry);
    safeSetItem('wow_email_outbox_v1', JSON.stringify(logs.slice(0, 15)));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('wow_email_outbox_updated', { detail: { entry } }));
    }
  } catch (e) {
    console.warn('Failed to log email to outbox:', e);
  }

  return {
    success: dispatchSuccess,
    status: dispatchStatus,
    error: dispatchError,
    message: dispatchError || 'Email dispatched successfully.',
    queued: isQueued,
  };
}

/**
 * Standard Centralized Email Service Alias (Requirements 3 & 14)
 */
export const sendTournamentEmail = dispatchEmailNotification;

/**
 * Re-attempts dispatch of a previously logged or failed email
 * Single attempt only — NO continuous retry loop
 */
export async function retryEmailNotification(entryId: string): Promise<{
  success: boolean;
  status?: EmailStatus;
  error?: string;
}> {
  try {
    const existingJson = safeGetItem('wow_email_outbox_v1');
    if (!existingJson) return { success: false, error: 'No email logs found.' };

    const logs: EmailLogEntry[] = JSON.parse(existingJson);
    const targetIdx = logs.findIndex((l) => l.id === entryId);
    if (targetIdx === -1) return { success: false, error: 'Email log not found.' };

    const target = logs[targetIdx];
    const res = await dispatchEmailNotification({
      to: target.to,
      subject: target.subject,
      htmlContent: target.htmlContent || target.fullBody || '',
      textContent: target.preview || target.subject,
      type: target.type as any,
      teamName: target.teamName,
      registrationId: target.registrationId,
      force: true, // Manual retry forces a fresh single attempt
    });

    logs[targetIdx] = {
      ...target,
      status: res.status,
      error: res.error,
      errorMessage: res.error,
      sentAt: res.success ? new Date().toISOString() : target.sentAt,
    };
    safeSetItem('wow_email_outbox_v1', JSON.stringify(logs.slice(0, 15)));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('wow_email_outbox_updated'));
    }

    return {
      success: res.success,
      status: res.status,
      error: res.error,
    };
  } catch (err) {
    return {
      success: false,
      status: 'FAILED',
      error: err instanceof Error ? err.message : 'Retry failed.',
    };
  }
}

/**
 * Dedicated Safe Email Test Function (Requirement 7)
 * Verifies that the Google Apps Script project can actually send email to usavpn127@gmail.com
 * Returns one of: SUCCESS, QUOTA_EXCEEDED, AUTHORIZATION_REQUIRED, FAILED
 */
export async function testTournamentEmailService(): Promise<{
  success: boolean;
  status: 'SUCCESS' | 'QUOTA_EXCEEDED' | 'AUTHORIZATION_REQUIRED' | 'FAILED';
  message: string;
  details?: string;
}> {
  // Clear any existing cooldown for explicit test
  if (typeof window !== 'undefined') {
    localStorage.removeItem('wow_email_quota_exceeded_until');
  }

  const scriptUrl =
    (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GOOGLE_APPS_SCRIPT_URL;

  if (!scriptUrl || !scriptUrl.startsWith('http')) {
    return {
      success: false,
      status: 'FAILED',
      message: 'VITE_GOOGLE_APPS_SCRIPT_URL environment variable is not configured.',
    };
  }

  try {
    const res = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'testTournamentEmail' }),
    });

    if (res.ok) {
      const json = await res.json();
      const status =
        json.status === 'SUCCESS' || json.result === 'SUCCESS'
          ? 'SUCCESS'
          : json.status === 'QUOTA_EXCEEDED' || json.result === 'QUOTA_EXCEEDED'
          ? 'QUOTA_EXCEEDED'
          : json.status === 'AUTHORIZATION_REQUIRED' || json.result === 'AUTHORIZATION_REQUIRED'
          ? 'AUTHORIZATION_REQUIRED'
          : 'FAILED';

      return {
        success: status === 'SUCCESS',
        status: status,
        message: json.message || (status === 'SUCCESS' ? 'Test email accepted by Google.' : 'Test email failed.'),
        details: json.details || json.errorDetails,
      };
    } else {
      return {
        success: false,
        status: 'FAILED',
        message: `HTTP ${res.status}: Apps Script returned error.`,
      };
    }
  } catch (err) {
    return {
      success: false,
      status: 'FAILED',
      message: err instanceof Error ? err.message : 'Network failure reaching Google Apps Script.',
    };
  }
}
