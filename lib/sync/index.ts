/**
 * WHISPERS OF WAR — SHARED TOURNAMENT STATE SYNC
 *
 * The site keeps its tournament data in browser storage. This module mirrors the shared
 * keys to the Google Apps Script backend (Sync.gs) so every visitor sees the same data:
 *  - Everyone: loads the latest state on page load and checks for updates every 30s.
 *  - Logged-in admins: local changes are detected and saved to the backend within ~2s.
 *
 * Conflicts are detected per key: if two admins change the same data at once, the second
 * save is rejected, the latest data is loaded, and that admin is asked to redo the change.
 */

import { safeGetItem, safeSetItem, safeRemoveItem } from '@/lib/storage/quotaManager';
import { DUMMY_TEAMS_15 } from '@/lib/tournament/dummyTeams';
import { showToast } from '@/lib/toast';

export const SYNC_KEYS = [
  'wow_registered_teams',
  'wow_tournament_settings_v1',
  'wow_homepage_content_v1',
  'wow_tournament_matches_v1',
  'wow_standings_overrides_v1',
  'wow_standings_manual_overrides',
  'wow_tiebreak_resolutions',
  'wow_contenders_for_finals',
  'wow_double_elim_matches_v2',
  'wow_double_elim_seeds_v2',
  'wow_manual_top_seed_id',
  'wow_popups_v1',
  'wow_audit_logs_v1',
] as const;

const SESSION_KEY = 'wow_admin_session_v1';
const META_KEY = 'wow_sync_meta_v1';
// Per-device "first run" flags that would otherwise overwrite shared data with demo data
const FIRST_RUN_FLAGS = ['wow_db_seeded_15_v5', 'wow_matches_reset_v7'];

const PUBLIC_POLL_MS = 30_000;
const ADMIN_POLL_MS = 15_000;
const PUSH_CHECK_MS = 2_000;
const INITIAL_LOAD_TIMEOUT_MS = 6_000;

interface SyncMeta {
  version: number;
  scope: 'public' | 'admin' | null;
  keyVersions: Record<string, number>;
  /** Hash of each key's value as last loaded from / saved to the backend */
  baseline: Record<string, string>;
}

interface StateResponse {
  success: boolean;
  unchanged?: boolean;
  version: number;
  keys?: Record<string, string>;
  keyVersions?: Record<string, number>;
  scope?: 'public' | 'admin';
  sessionValid?: boolean;
  errorCode?: string;
  message?: string;
  conflicts?: string[];
}

const scriptUrl: string =
  ((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GOOGLE_APPS_SCRIPT_URL || '').trim();

export function isSyncConfigured(): boolean {
  return scriptUrl.startsWith('http');
}

/* ---------------- helpers ---------------- */

// Demo teams seeded into every new browser must never be published as real registrations
const DEMO_TEAM_SIGNATURES = new Set(
  DUMMY_TEAMS_15.map((t) => (t.teamName + '|' + t.captainEmail).toLowerCase())
);

/** The value of a key as it would be shared (demo teams removed). */
function shareableValue(key: string, value: string | null): string | null {
  if (key !== 'wow_registered_teams' || value === null) return value;
  try {
    const teams = JSON.parse(value);
    if (!Array.isArray(teams)) return value;
    const real = teams.filter(
      (t) => !(t && DEMO_TEAM_SIGNATURES.has((String(t.teamName) + '|' + String(t.captainEmail)).toLowerCase()))
    );
    return real.length === teams.length ? value : JSON.stringify(real);
  } catch {
    return value;
  }
}

function localShareable(key: string): string | null {
  return shareableValue(key, safeGetItem(key));
}

function hashValue(value: string | null): string {
  if (value === null) return 'null';
  // FNV-1a 32-bit + length: cheap change detection without storing a second copy of the data
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36) + ':' + value.length;
}

function loadMeta(): SyncMeta {
  try {
    const raw = safeGetItem(META_KEY);
    if (raw) {
      const m = JSON.parse(raw);
      // A site update added a shared key this browser has never loaded: load everything once
      const hasNewKeys = SYNC_KEYS.some((key) => m.baseline?.[key] === undefined);
      return {
        version: hasNewKeys ? -1 : Number(m.version || 0),
        scope: m.scope || null,
        keyVersions: m.keyVersions || {},
        baseline: m.baseline || {},
      };
    }
  } catch {
    // ignore
  }
  return { version: -1, scope: null, keyVersions: {}, baseline: {} };
}

let meta: SyncMeta = loadMeta();

function saveMeta(): void {
  safeSetItem(META_KEY, JSON.stringify(meta));
}

/** Backend session token for the logged-in admin, or null. */
export function getAdminToken(): string | null {
  try {
    const raw = safeGetItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !s.token || !s.remote || (s.expiresAt && Date.now() > s.expiresAt)) return null;
    return String(s.token);
  } catch {
    return null;
  }
}

async function callBackend<T>(body: Record<string, unknown>, timeoutMs = 20_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error('Backend HTTP ' + res.status);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function notifyApp(changedKeys: string[]): void {
  if (typeof window === 'undefined' || changedKeys.length === 0) return;
  for (const key of changedKeys) {
    try {
      window.dispatchEvent(new StorageEvent('storage', { key, newValue: safeGetItem(key) }));
    } catch {
      // StorageEvent constructor unsupported: the custom events below still refresh the stores
    }
  }
  [
    'wow_admin_state_changed',
    'wow_admin_state_change',
    'wow_registrations_updated',
    'wow_standings_updated',
    'wow_matches_updated',
    'wow_bracket_updated',
    'wow_double_elim_updated',
    'wow_sync_applied',
  ].forEach((name) => window.dispatchEvent(new CustomEvent(name)));
}

function forceLocalLogout(reason: string): void {
  safeRemoveItem(SESSION_KEY);
  meta.scope = null;
  meta.version = -1;
  saveMeta();
  notifyApp([]);
  window.dispatchEvent(new CustomEvent('wow_admin_state_changed'));
  console.warn('[Sync] ' + reason);
}

/* ---------------- apply remote state ---------------- */

/**
 * Writes remote values into browser storage.
 * For a logged-in admin, keys with unsaved local edits are kept (they will be pushed),
 * unless `overwrite` lists them (used after a conflict).
 */
function applyRemote(resp: StateResponse, overwrite: string[] = []): string[] {
  const isAdmin = resp.scope === 'admin';
  const remoteKeys = resp.keys || {};
  const remoteVersions = resp.keyVersions || {};
  const changed: string[] = [];

  for (const key of SYNC_KEYS) {
    const local = safeGetItem(key);
    const localHash = hashValue(shareableValue(key, local));
    const hasLocalEdit = meta.baseline[key] !== undefined && meta.baseline[key] !== localHash;
    const keepLocal = isAdmin && hasLocalEdit && !overwrite.includes(key);

    if (Object.prototype.hasOwnProperty.call(remoteKeys, key)) {
      const remote = remoteKeys[key];
      if (keepLocal) continue;
      if (local !== remote) {
        safeSetItem(key, remote);
        changed.push(key);
      }
      meta.baseline[key] = hashValue(remote);
    } else if (isAdmin && remoteVersions[key]) {
      // Key existed on the backend and was deleted there
      if (keepLocal) continue;
      if (local !== null) {
        safeRemoveItem(key);
        changed.push(key);
      }
      meta.baseline[key] = hashValue(null);
    } else if (meta.baseline[key] === undefined) {
      // Never shared yet: treat what this browser already has as the starting point,
      // so old local/demo data is not published automatically.
      meta.baseline[key] = localHash;
    }
  }

  meta.version = resp.version;
  meta.scope = resp.scope || 'public';
  meta.keyVersions = { ...remoteVersions };
  saveMeta();

  if (resp.version > 0) {
    // Shared data exists: stop first-run code from replacing it with demo data
    FIRST_RUN_FLAGS.forEach((flag) => {
      if (!safeGetItem(flag)) safeSetItem(flag, 'true');
    });
  }
  return changed;
}

/* ---------------- pull & push ---------------- */

let busy = false;
let lastError: string | null = null;
/** True while an admin's change is waiting to be saved online */
let saveFailed = false;

export function getLastSyncError(): string | null {
  return lastError;
}

/** Loads the latest shared state. Returns true if anything in browser storage changed. */
export async function pullState(): Promise<boolean> {
  if (!isSyncConfigured() || busy) return false;
  busy = true;
  try {
    const token = getAdminToken();
    const wantScope = token ? 'admin' : 'public';
    const sinceVersion = meta.scope === wantScope ? meta.version : -1;
    const resp = await callBackend<StateResponse>({ action: 'getState', sinceVersion, token: token || undefined });
    if (!resp.success) throw new Error(resp.message || 'getState failed');
    lastError = null;

    if (token && resp.sessionValid === false) {
      forceLocalLogout('Admin session expired on the server. Please log in again.');
      return false;
    }
    if (resp.unchanged) return false;

    const changed = applyRemote(resp);
    notifyApp(changed);
    return changed.length > 0;
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err);
    console.info('[Sync] Could not load shared tournament data:', lastError);
    return false;
  } finally {
    busy = false;
  }
}

/** Sends this admin's unsaved changes to the backend. */
export async function pushChanges(): Promise<void> {
  const token = getAdminToken();
  if (!isSyncConfigured() || !token || busy || meta.scope !== 'admin') return;

  const changes: Record<string, string | null> = {};
  const baseKeyVersions: Record<string, number> = {};
  for (const key of SYNC_KEYS) {
    if (meta.baseline[key] === undefined) continue;
    const local = localShareable(key);
    if (hashValue(local) !== meta.baseline[key]) {
      changes[key] = local;
      baseKeyVersions[key] = meta.keyVersions[key] || 0;
    }
  }
  const keys = Object.keys(changes);
  if (keys.length === 0) return;

  busy = true;
  try {
    const resp = await callBackend<StateResponse>({ action: 'saveState', token, changes, baseKeyVersions }, 30_000);
    lastError = null;

    if (resp.success) {
      keys.forEach((k) => {
        meta.baseline[k] = hashValue(changes[k]);
      });
      meta.version = resp.version;
      meta.keyVersions = { ...(resp.keyVersions || meta.keyVersions) };
      saveMeta();
      if (saveFailed) showToast('success', 'Back online: your changes are now saved.');
      saveFailed = false;
      window.dispatchEvent(new CustomEvent('wow_sync_saved', { detail: { keys, version: resp.version } }));
      return;
    }

    if (resp.errorCode === 'VERSION_CONFLICT') {
      const conflicts = resp.conflicts || keys;
      const changed = applyRemote({ ...resp, success: true, scope: 'admin' }, conflicts);
      notifyApp(changed);
      window.alert(
        'Another admin changed the same tournament data at the same time.\n\n' +
          'The latest data has been loaded. Please check it and redo your last change if it is missing.'
      );
      return;
    }

    if (resp.errorCode === 'NOT_AUTHENTICATED') {
      forceLocalLogout(resp.message || 'Session expired');
      window.alert('Your admin session has expired. Please log in again. Your last change was not saved.');
      return;
    }

    lastError = resp.message || resp.errorCode || 'saveState failed';
    console.warn('[Sync] Save rejected:', lastError);
    if (resp.errorCode === 'FORBIDDEN') {
      window.alert('Not saved: ' + lastError);
      // Drop the forbidden local edits so they are not retried forever
      await pullStateOverwriting(keys);
    }
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err);
    console.warn('[Sync] Could not save changes (will retry):', lastError);
    if (!saveFailed) {
      showToast('error', 'Your last change is only on this device: the online save failed. Keep this page open, it retries automatically.');
    }
    saveFailed = true;
  } finally {
    busy = false;
  }
}

async function pullStateOverwriting(keys: string[]): Promise<void> {
  const token = getAdminToken();
  const resp = await callBackend<StateResponse>({ action: 'getState', sinceVersion: -1, token: token || undefined });
  if (resp.success && !resp.unchanged) notifyApp(applyRemote(resp, keys));
}

/* ---------------- pop-ups ---------------- */

/** True if the Apps Script has been updated to the version that stores pop-ups. Throws if it can't be reached. */
export async function backendSupportsPopups(): Promise<boolean> {
  const resp = await callBackend<{ supportedActions?: string[] }>({ action: 'ping' });
  return Boolean(resp.supportedActions?.includes('uploadPopupImage'));
}

/** Uploads a pop-up image to Google Drive and returns its link. */
export async function uploadPopupImage(image: { base64: string; mimeType: string; fileName: string }): Promise<string> {
  const token = getAdminToken();
  if (!token) throw new Error('Your admin login has expired. Log in again.');
  const resp = await callBackend<{ success: boolean; url?: string; message?: string }>(
    { action: 'uploadPopupImage', token, imageBase64: image.base64, mimeType: image.mimeType, fileName: image.fileName },
    90_000
  );
  if (!resp.success || !resp.url) throw new Error(resp.message || 'The image could not be uploaded.');
  return resp.url;
}

/* ---------------- admin login ---------------- */

export interface RemoteLoginResult {
  success: boolean;
  error?: string;
  token?: string;
  expiresAt?: number;
  user?: {
    id: string;
    email: string;
    name: string;
    role: 'SUPER_ADMIN' | 'MATCH_ADMIN';
    permissions: string[];
    createdAt: string;
    lastLogin?: string;
  };
}

export async function remoteAdminLogin(email: string, password: string): Promise<RemoteLoginResult> {
  if (!isSyncConfigured()) {
    return { success: false, error: 'Login is unavailable: the site backend (VITE_GOOGLE_APPS_SCRIPT_URL) is not configured.' };
  }
  try {
    const resp = await callBackend<{
      success: boolean;
      message?: string;
      token?: string;
      expiresAt?: number;
      user?: RemoteLoginResult['user'];
    }>({ action: 'adminLogin', email, password });
    if (!resp.success) return { success: false, error: resp.message || 'Login failed.' };
    return { success: true, token: resp.token, expiresAt: resp.expiresAt, user: resp.user };
  } catch (err) {
    return { success: false, error: 'Could not reach the login server. Check your connection and try again.' };
  }
}

export function remoteAdminLogout(token: string | null): void {
  if (!isSyncConfigured() || !token) return;
  callBackend({ action: 'adminLogout', token }).catch(() => {});
  meta.scope = null;
  meta.version = -1;
  saveMeta();
}

/** Call right after a successful login so the admin immediately gets the full data. */
export async function onAdminLoggedIn(): Promise<void> {
  meta.version = -1;
  meta.scope = null;
  saveMeta();
  await pullState();
}

/* ---------------- lifecycle ---------------- */

let started = false;

/**
 * Loads shared data before the app renders (bounded by a timeout), then keeps it fresh.
 */
export async function startSync(): Promise<void> {
  if (started || typeof window === 'undefined' || !isSyncConfigured()) return;
  started = true;

  await Promise.race([pullState(), new Promise((r) => setTimeout(r, INITIAL_LOAD_TIMEOUT_MS))]);

  let lastPull = Date.now();
  window.setInterval(() => {
    const interval = getAdminToken() ? ADMIN_POLL_MS : PUBLIC_POLL_MS;
    if (document.visibilityState === 'visible' && Date.now() - lastPull >= interval) {
      lastPull = Date.now();
      pullState();
    }
  }, 5_000);

  window.setInterval(() => {
    pushChanges();
  }, PUSH_CHECK_MS);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      lastPull = Date.now();
      pullState();
    }
  });

  // Try to save pending admin edits before the tab closes
  window.addEventListener('pagehide', () => {
    pushChanges();
  });
}
