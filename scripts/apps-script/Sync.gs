/**
 * WHISPERS OF WAR — SHARED TOURNAMENT STATE & ADMIN LOGIN
 *
 * Lets every visitor see the same tournament data (registrations, groups, matches,
 * standings, brackets) and checks admin logins on the server instead of in the browser.
 *
 * Storage:
 *  - Tournament state: a JSON file "wow_shared_state.json" in the root Drive folder.
 *  - Version counter, state file id and admin accounts: Script Properties.
 *  - Admin login sessions: Script Cache (6 hours).
 *
 * ONE-TIME SETUP: edit the passwords in setupAdminAccounts() below, run it once from the
 * Apps Script editor, then blank the passwords out again (they are stored hashed).
 */

const SYNC = {
  STATE_FILE_NAME: 'wow_shared_state.json',
  PROP_STATE_FILE_ID: 'WOW_STATE_FILE_ID',
  PROP_STATE_VERSION: 'WOW_STATE_VERSION',
  PROP_ADMIN_ACCOUNTS: 'WOW_ADMIN_ACCOUNTS',
  SESSION_TTL_SECONDS: 6 * 60 * 60,
  MAX_STATE_CHARS: 9 * 1024 * 1024,
  MAX_LOGIN_FAILURES: 5,
  LOGIN_LOCK_SECONDS: 15 * 60,
  REGISTRATIONS_KEY: 'wow_registered_teams',
  // Only these browser-storage keys are shared. Anything else is ignored.
  ALLOWED_KEYS: [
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
  ],
  // Visible to logged-in admins only.
  PRIVATE_KEYS: ['wow_audit_logs_v1'],
  // Removed from registrations before they are sent to the public.
  PRIVATE_TEAM_FIELDS: [
    'captainEmail',
    'captainPhone',
    'captainAltPhone',
    'rejectionReason',
    'customRejectionNote',
    'emailStatus',
    'emailError',
    'reviewedBy',
    'disqualifiedBy',
  ],
};

const ROLE_PERMISSIONS = {
  SUPER_ADMIN: ['ALL'],
  MATCH_ADMIN: ['VIEW_MATCHES', 'SCHEDULE_MATCHES', 'ENTER_RESULTS', 'ENTER_KILLS', 'MARK_WALKOVER', 'UPDATE_MATCH_STATUS'],
};

/* ============================================================
 * ONE-TIME ADMIN ACCOUNT SETUP (run from the Apps Script editor)
 * ============================================================ */

/**
 * 1. Type a password (at least 10 characters) for each account you want to enable.
 * 2. Select "setupAdminAccounts" in the toolbar and click Run.
 * 3. Delete the passwords from this function again and save.
 *
 * Leaving a password blank keeps that account's existing password (if it has one).
 * Accounts not listed here are removed.
 */
function setupAdminAccounts() {
  const ACCOUNTS = [
    { id: 'adm-000', email: 'infinitylanka.lk@gmail.com', name: 'Infinity LK (Super Admin)', role: 'SUPER_ADMIN', password: '' },
    { id: 'adm-001', email: 'superadmin@whispersofwar.lk', name: 'Nisal Fernando (Tournament Director)', role: 'SUPER_ADMIN', password: '' },
    { id: 'adm-002', email: 'admin@whispersofwar.lk', name: 'Infinity LK Lead Admin', role: 'SUPER_ADMIN', password: '' },
    { id: 'adm-003', email: 'referee@whispersofwar.lk', name: 'Kasun Perera (Head Referee)', role: 'MATCH_ADMIN', password: '' },
    { id: 'adm-004', email: 'matchadmin@whispersofwar.lk', name: 'Lahiru Silva (Match Official)', role: 'MATCH_ADMIN', password: '' },
  ];

  const existing = loadAdminAccounts();
  const result = [];
  const report = [];

  ACCOUNTS.forEach(function (acc) {
    const email = String(acc.email || '').trim().toLowerCase();
    if (!email) return;
    if (acc.role !== 'SUPER_ADMIN' && acc.role !== 'MATCH_ADMIN') {
      throw new Error('Role for ' + email + ' must be SUPER_ADMIN or MATCH_ADMIN.');
    }
    const prev = existing.filter(function (e) { return e.email === email; })[0];
    const record = {
      id: acc.id || (prev && prev.id) || 'adm-' + Utilities.getUuid().slice(0, 8),
      email: email,
      name: acc.name || email,
      role: acc.role,
      createdAt: (prev && prev.createdAt) || new Date().toISOString(),
    };

    if (acc.password) {
      if (String(acc.password).length < 10) {
        throw new Error('Password for ' + email + ' must be at least 10 characters.');
      }
      record.salt = Utilities.getUuid();
      record.hash = hashPassword(record.salt, acc.password);
      report.push(email + ': password set');
    } else if (prev && prev.hash) {
      record.salt = prev.salt;
      record.hash = prev.hash;
      report.push(email + ': kept existing password');
    } else {
      report.push(email + ': NO PASSWORD (cannot log in)');
    }
    result.push(record);
  });

  PropertiesService.getScriptProperties().setProperty(SYNC.PROP_ADMIN_ACCOUNTS, JSON.stringify(result));
  Logger.log('Admin accounts saved:\n' + report.join('\n'));
  Logger.log('Now delete the passwords from setupAdminAccounts() and save the file.');
}

/* ============================================================
 * ADMIN LOGIN
 * ============================================================ */

function hashPassword(salt, password) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '::' + password, Utilities.Charset.UTF_8);
  return Utilities.base64Encode(bytes);
}

function loadAdminAccounts() {
  const raw = PropertiesService.getScriptProperties().getProperty(SYNC.PROP_ADMIN_ACCOUNTS);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function toPublicAdminUser(acc) {
  return {
    id: acc.id,
    email: acc.email,
    name: acc.name,
    role: acc.role,
    permissions: ROLE_PERMISSIONS[acc.role] || [],
    createdAt: acc.createdAt,
    lastLogin: new Date().toISOString(),
  };
}

function handleAdminLogin(payload) {
  const email = String(payload.email || '').trim().toLowerCase();
  const password = String(payload.password || '');
  if (!email || !password) {
    return { success: false, errorCode: 'MISSING_CREDENTIALS', message: 'Email and password are required.' };
  }

  const cache = CacheService.getScriptCache();
  const failKey = 'LOGIN_FAIL_' + email.replace(/[^a-z0-9]/g, '_').slice(0, 200);
  const failures = Number(cache.get(failKey) || 0);
  if (failures >= SYNC.MAX_LOGIN_FAILURES) {
    return { success: false, errorCode: 'TOO_MANY_ATTEMPTS', message: 'Too many failed attempts. Try again in 15 minutes.' };
  }

  const accounts = loadAdminAccounts();
  if (!accounts.length) {
    return {
      success: false,
      errorCode: 'NO_ADMIN_ACCOUNTS',
      message: 'No admin accounts are set up yet. Run setupAdminAccounts() in the Apps Script editor.',
    };
  }

  const acc = accounts.filter(function (a) { return a.email === email; })[0];
  const ok = acc && acc.hash && hashPassword(acc.salt, password) === acc.hash;
  if (!ok) {
    cache.put(failKey, String(failures + 1), SYNC.LOGIN_LOCK_SECONDS);
    return { success: false, errorCode: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' };
  }

  cache.remove(failKey);
  const user = toPublicAdminUser(acc);
  const token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
  cache.put('SESS_' + token, JSON.stringify(user), SYNC.SESSION_TTL_SECONDS);

  return {
    success: true,
    token: token,
    user: user,
    expiresAt: Date.now() + SYNC.SESSION_TTL_SECONDS * 1000,
  };
}

function handleAdminLogout(payload) {
  if (payload.token) {
    CacheService.getScriptCache().remove('SESS_' + String(payload.token));
  }
  return { success: true };
}

/** Returns the admin user for a valid token (and extends the session), or null. */
function getSessionUser(token) {
  if (!token) return null;
  const cache = CacheService.getScriptCache();
  const key = 'SESS_' + String(token);
  const raw = cache.get(key);
  if (!raw) return null;
  cache.put(key, raw, SYNC.SESSION_TTL_SECONDS);
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

/* ============================================================
 * SHARED STATE STORAGE
 * ============================================================ */

function getStateVersion() {
  return Number(PropertiesService.getScriptProperties().getProperty(SYNC.PROP_STATE_VERSION) || 0);
}

function getStateFile(createIfMissing) {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(SYNC.PROP_STATE_FILE_ID);
  if (id) {
    try {
      return DriveApp.getFileById(id);
    } catch (e) {
      // File was deleted; fall through and recreate
    }
  }
  if (!createIfMissing) return null;
  const folder = DriveApp.getFolderById(CONFIG.ROOT_FOLDER_ID);
  const file = folder.createFile(SYNC.STATE_FILE_NAME, '{}', MimeType.PLAIN_TEXT);
  props.setProperty(SYNC.PROP_STATE_FILE_ID, file.getId());
  return file;
}

function readState() {
  const empty = { version: 0, updatedAt: null, updatedBy: null, keys: {}, keyVersions: {} };
  const file = getStateFile(false);
  if (!file) return empty;
  try {
    const parsed = JSON.parse(file.getBlob().getDataAsString() || '{}');
    return {
      version: Number(parsed.version || 0),
      updatedAt: parsed.updatedAt || null,
      updatedBy: parsed.updatedBy || null,
      keys: parsed.keys || {},
      keyVersions: parsed.keyVersions || {},
    };
  } catch (e) {
    return empty;
  }
}

function writeState(state) {
  const json = JSON.stringify(state);
  if (json.length > SYNC.MAX_STATE_CHARS) {
    throw new Error('Tournament data is too large to save (' + Math.round(json.length / 1024) + ' KB).');
  }
  getStateFile(true).setContent(json);
  PropertiesService.getScriptProperties().setProperty(SYNC.PROP_STATE_VERSION, String(state.version));
}

/** Removes private keys and captain contact details for public visitors. */
function toPublicKeys(keys) {
  const out = {};
  // Group draws stay secret until the Super Admin clicks "Inform Teams of Their Groups"
  let settings = {};
  try {
    settings = JSON.parse(keys.wow_tournament_settings_v1 || '{}') || {};
  } catch (e) {
    settings = {};
  }
  // Website shut down by an admin: visitors get the settings only, no teams or matches
  if (settings.siteShutdown === true) {
    return { wow_tournament_settings_v1: keys.wow_tournament_settings_v1 };
  }
  const groupsInformed = !!settings.groupsInformed;
  Object.keys(keys).forEach(function (k) {
    if (SYNC.PRIVATE_KEYS.indexOf(k) !== -1) return;
    // Visitors only get the pop-ups that are switched on
    if (k === 'wow_popups_v1') {
      try {
        out[k] = JSON.stringify(JSON.parse(keys[k]).filter(function (p) { return p && p.enabled === true; }));
      } catch (e) {
        // Unreadable pop-ups are not sent
      }
      return;
    }
    if (k === SYNC.REGISTRATIONS_KEY) {
      try {
        const teams = JSON.parse(keys[k]);
        if (Array.isArray(teams)) {
          out[k] = JSON.stringify(
            teams.map(function (t) {
              const copy = {};
              Object.keys(t || {}).forEach(function (f) {
                if (SYNC.PRIVATE_TEAM_FIELDS.indexOf(f) === -1) copy[f] = t[f];
              });
              if (!groupsInformed) delete copy.group;
              // Cards hidden by an admin: don't send the photo links to visitors either
              if (t && t.hidePlayerCards && Array.isArray(t.players)) {
                copy.players = t.players.map(function (p) {
                  const player = Object.assign({}, p);
                  delete player.photoUrl;
                  return player;
                });
              }
              return copy;
            })
          );
          return;
        }
      } catch (e) {
        return; // Unreadable registrations are not exposed
      }
    }
    out[k] = keys[k];
  });
  return out;
}

/* ============================================================
 * WEB APP ACTIONS
 * ============================================================ */

/**
 * getState: { sinceVersion?, token? }
 * Public visitors get the redacted state; a valid admin token returns everything.
 */
function handleGetState(payload) {
  const currentVersion = getStateVersion();
  const user = getSessionUser(payload.token);
  const sinceVersion = Number(payload.sinceVersion || -1);

  // sessionValid tells an admin browser when its login has expired (public data is still served)
  if (sinceVersion === currentVersion) {
    return { success: true, unchanged: true, version: currentVersion, sessionValid: !!user };
  }

  const state = readState();
  return {
    success: true,
    version: state.version,
    updatedAt: state.updatedAt,
    keys: user ? state.keys : toPublicKeys(state.keys),
    keyVersions: state.keyVersions,
    scope: user ? 'admin' : 'public',
    sessionValid: !!user,
  };
}

/**
 * saveState: { token, changes: { key: string | null }, baseKeyVersions: { key: number } }
 * Rejects a change if someone else saved that same key since this browser last loaded it.
 */
function handleSaveState(payload) {
  const user = getSessionUser(payload.token);
  if (!user) {
    return { success: false, errorCode: 'NOT_AUTHENTICATED', message: 'Your admin session has expired. Please log in again.' };
  }

  const changes = payload.changes || {};
  const base = payload.baseKeyVersions || {};
  const changedKeys = Object.keys(changes).filter(function (k) { return SYNC.ALLOWED_KEYS.indexOf(k) !== -1; });
  if (!changedKeys.length) {
    return { success: true, version: getStateVersion(), message: 'Nothing to save.' };
  }

  // Match admins may only change match/standings/bracket data
  if (user.role !== 'SUPER_ADMIN') {
    const blocked = changedKeys.filter(function (k) {
      return ['wow_registered_teams', 'wow_tournament_settings_v1', 'wow_homepage_content_v1', 'wow_popups_v1'].indexOf(k) !== -1;
    });
    if (blocked.length) {
      return { success: false, errorCode: 'FORBIDDEN', message: 'Your role cannot change: ' + blocked.join(', ') };
    }
  }

  const state = readState();
  const conflicts = changedKeys.filter(function (k) {
    return Number(state.keyVersions[k] || 0) !== Number(base[k] || 0);
  });
  if (conflicts.length) {
    return {
      success: false,
      errorCode: 'VERSION_CONFLICT',
      message: 'Another admin changed this data at the same time.',
      conflicts: conflicts,
      version: state.version,
      keys: state.keys,
      keyVersions: state.keyVersions,
    };
  }

  const newVersion = state.version + 1;
  changedKeys.forEach(function (k) {
    const v = changes[k];
    if (v === null || v === undefined) {
      delete state.keys[k];
    } else {
      state.keys[k] = String(v);
    }
    state.keyVersions[k] = newVersion;
  });
  state.version = newVersion;
  state.updatedAt = new Date().toISOString();
  state.updatedBy = user.email;
  writeState(state);

  return { success: true, version: newVersion, keyVersions: state.keyVersions };
}

/**
 * uploadPopupImage: { token, imageBase64, fileName, mimeType }
 * Saves a pop-up image in the Drive folder "Popup Images" and returns a link the website can show.
 */
function handleUploadPopupImage(payload) {
  const user = getSessionUser(payload.token);
  if (!user) {
    return { success: false, errorCode: 'NOT_AUTHENTICATED', message: 'Your admin session has expired. Please log in again.' };
  }
  if (user.role !== 'SUPER_ADMIN') {
    return { success: false, errorCode: 'FORBIDDEN', message: 'Only a Super Admin can upload pop-up images.' };
  }
  const mimeType = String(payload.mimeType || '');
  const image = String(payload.imageBase64 || '');
  if (['image/png', 'image/jpeg', 'image/webp'].indexOf(mimeType) === -1 || !image) {
    return { success: false, errorCode: 'INVALID_IMAGE', message: 'Choose a PNG, JPG or WebP image.' };
  }
  if (image.length > 8 * 1024 * 1024) {
    return { success: false, errorCode: 'IMAGE_TOO_LARGE', message: 'This image is too large.' };
  }
  const fileName = String(payload.fileName || 'popup').replace(/[^\w.\- ]+/g, '_').slice(0, 80);
  const url = saveBase64File(getOrCreateSubFolder(CONFIG.FOLDERS.POPUPS), image, Date.now() + '_' + fileName, mimeType);
  return { success: true, url: driveImageUrl(url).replace('sz=w512', 'sz=w1920') };
}

/* ============================================================
 * REGISTRATION → SHARED STATE
 * ============================================================ */

/** Turns a Drive file link into a direct image link the website can display. */
function driveImageUrl(url) {
  if (!url || String(url).indexOf('Upload failed') === 0) return '';
  const m = String(url).match(/\/d\/([a-zA-Z0-9_-]+)/) || String(url).match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w512' : String(url);
}

/** Called from handleTeamRegistration (inside the script lock). */
function addRegistrationToSharedState(data, regId, submittedAt, logoUrl, playerPhotoUrls) {
  const defaultLanes = ['Gold Lane', 'EXP Lane', 'Mid Lane', 'Roamer', 'Jungler', 'Substitute', 'Substitute'];
  const logo = driveImageUrl(logoUrl);
  const record = {
    registrationId: regId,
    teamName: String(data.teamName).trim(),
    clanName: String(data.clanName || '').trim(),
    teamLogoUrl: logo,
    logoUrl: logo,
    captainName: String(data.captainName).trim(),
    captainEmail: String(data.captainEmail).trim(),
    captainPhone: String(data.captainPhone).trim(),
    captainAltPhone: String(data.captainAltPhone).trim(),
    status: 'UNDER_REVIEW',
    submittedAt: submittedAt,
    registrationTime: Utilities.formatDate(new Date(submittedAt), 'Asia/Colombo', 'MMM d, yyyy, hh:mm a'),
    players: data.players.map(function (p, idx) {
      return {
        role: idx === 0 ? 'CAPTAIN' : idx < 5 ? 'MEMBER' : 'SUBSTITUTE',
        lane: p.lane || defaultLanes[idx] || 'Substitute',
        realName: String(p.realName).trim(),
        ign: String(p.ign).trim(),
        mlbbId: String(p.mlbbId).trim(),
        photoUrl: driveImageUrl(playerPhotoUrls[idx] || ''),
      };
    }),
  };

  const state = readState();
  let teams = [];
  try {
    teams = JSON.parse(state.keys[SYNC.REGISTRATIONS_KEY] || '[]');
    if (!Array.isArray(teams)) teams = [];
  } catch (e) {
    teams = [];
  }
  if (teams.some(function (t) { return t && t.registrationId === regId; })) return;
  teams.push(record);

  const newVersion = state.version + 1;
  state.keys[SYNC.REGISTRATIONS_KEY] = JSON.stringify(teams);
  state.keyVersions[SYNC.REGISTRATIONS_KEY] = newVersion;
  state.version = newVersion;
  state.updatedAt = new Date().toISOString();
  state.updatedBy = 'registration:' + regId;
  writeState(state);
}

/* ============================================================
 * ONE-TIME IMPORT OF EXISTING REGISTRATIONS (run from the editor)
 * ============================================================ */

/**
 * Copies every team already in the "Teams" / "Players" sheets into the shared state,
 * so registrations made before this update appear in the Admin Portal.
 * Safe to run more than once: teams already in the shared state are left unchanged.
 */
function importRegistrationsFromSheet() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const teamsSheet = ss.getSheetByName(CONFIG.SHEETS.TEAMS);
    const playersSheet = ss.getSheetByName(CONFIG.SHEETS.PLAYERS);
    if (!teamsSheet || teamsSheet.getLastRow() < 2) {
      Logger.log('No teams found in the Teams sheet.');
      return;
    }

    const playerRows = playersSheet && playersSheet.getLastRow() > 1 ? playersSheet.getDataRange().getValues().slice(1) : [];
    const defaultLanes = ['Gold Lane', 'EXP Lane', 'Mid Lane', 'Roamer', 'Jungler', 'Substitute', 'Substitute'];

    const state = readState();
    let teams = [];
    try {
      teams = JSON.parse(state.keys[SYNC.REGISTRATIONS_KEY] || '[]');
      if (!Array.isArray(teams)) teams = [];
    } catch (e) {
      teams = [];
    }
    const known = {};
    teams.forEach(function (t) { if (t && t.registrationId) known[t.registrationId] = true; });

    let added = 0;
    teamsSheet.getDataRange().getValues().slice(1).forEach(function (r) {
      const regId = String(r[0] || '').trim();
      if (!regId || known[regId]) return;
      const status = String(r[8] || 'UNDER_REVIEW').toUpperCase();
      const group = String(r[9] || '').trim();
      const submittedAt = r[10] instanceof Date ? r[10].toISOString() : String(r[10] || new Date().toISOString());
      const roster = playerRows.filter(function (p) { return String(p[0]).trim() === regId; });
      const logo = driveImageUrl(String(r[3] || ''));

      const record = {
        registrationId: regId,
        teamName: String(r[1] || '').trim(),
        clanName: String(r[2] || '').trim(),
        teamLogoUrl: logo,
        logoUrl: logo,
        captainName: String(r[4] || '').trim(),
        captainEmail: String(r[5] || '').trim(),
        captainPhone: String(r[6] || '').trim(),
        captainAltPhone: String(r[7] || '').trim(),
        status: ['UNDER_REVIEW', 'APPROVED', 'REJECTED', 'DISQUALIFIED'].indexOf(status) !== -1 ? status : 'UNDER_REVIEW',
        submittedAt: submittedAt,
        players: roster.map(function (p, idx) {
          return {
            role: String(p[2] || (idx === 0 ? 'CAPTAIN' : idx < 5 ? 'MEMBER' : 'SUBSTITUTE')),
            lane: defaultLanes[idx] || 'Substitute',
            realName: String(p[3] || '').trim(),
            ign: String(p[4] || '').trim(),
            mlbbId: String(p[5] || '').trim(),
            photoUrl: driveImageUrl(String(p[6] || '')),
          };
        }),
      };
      if (/^[ABCD]$/.test(group)) record.group = group;
      if (r[12]) record.rejectionReason = String(r[12]);
      teams.push(record);
      known[regId] = true;
      added++;
    });

    if (!added) {
      Logger.log('All sheet registrations are already in the shared state. Nothing imported.');
      return;
    }

    const newVersion = state.version + 1;
    state.keys[SYNC.REGISTRATIONS_KEY] = JSON.stringify(teams);
    state.keyVersions[SYNC.REGISTRATIONS_KEY] = newVersion;
    state.version = newVersion;
    state.updatedAt = new Date().toISOString();
    state.updatedBy = 'importRegistrationsFromSheet';
    writeState(state);
    Logger.log('Imported ' + added + ' team(s). Shared state is now version ' + newVersion + '.');
  } finally {
    lock.releaseLock();
  }
}
