/**
 * WHISPERS OF WAR — GOOGLE APPS SCRIPT BACKEND
 * Organized by Infinity LK Esports
 *
 * SPREADSHEET ID: 15IxsD90BDV4xAYrHUDRPTHkAINdkp2tt0NPqR06lm4E
 * ROOT DRIVE FOLDER ID: 1uplgF_eqHEfMhR6RXdnAhi7ldmIjuS19
 * ADMIN & SENDER EMAIL: infinitylanka.lk@gmail.com
 * WEB APP URL: https://script.google.com/macros/s/AKfycbyBNKUGMZK2EEzuphOJE74ntBlkkCTiFxl0AOvwvq10luO6GpAvsu5yakDjMdTjAx8u/exec
 */

const CONFIG = {
  SPREADSHEET_ID: '15IxsD90BDV4xAYrHUDRPTHkAINdkp2tt0NPqR06lm4E',
  ROOT_FOLDER_ID: '1uplgF_eqHEfMhR6RXdnAhi7ldmIjuS19',
  ADMIN_EMAIL: 'infinitylanka.lk@gmail.com',
  ORGANIZATION_EMAIL: 'infinitylanka.lk@gmail.com',
  WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbyBNKUGMZK2EEzuphOJE74ntBlkkCTiFxl0AOvwvq10luO6GpAvsu5yakDjMdTjAx8u/exec',
  DEFAULT_TEAM_LIMIT: 16,
  TOURNAMENT_NAME: 'Whispers of War',
  ORGANIZER_NAME: 'Infinity LK Esports',
  SHEETS: {
    TEAMS: 'Teams',
    PLAYERS: 'Players',
    MATCHES: 'Matches',
    STANDINGS: 'Standings',
    SETTINGS: 'Settings',
    ADMINS: 'Admins',
  },
  FOLDERS: {
    LOGOS: 'Team Logos',
    PHOTOS: 'Player Photos',
    ASSETS: 'Tournament Assets',
  },
};

/**
 * Web App GET Handler
 */
function doGet(e) {
  try {
    const action = e && e.parameter ? e.parameter.action : 'ping';

    if (action === 'checkCapacity') {
      const capacity = checkTournamentCapacity();
      return jsonResponse({
        success: true,
        data: capacity,
      });
    }

    if (action === 'init') {
      initializeDatabaseSchema();
      return jsonResponse({
        success: true,
        message: 'Whispers of War database schema and drive folders initialized successfully.',
      });
    }

    return jsonResponse({
      success: true,
      status: 'active',
      tournament: CONFIG.TOURNAMENT_NAME,
      organizer: CONFIG.ORGANIZER_NAME,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return jsonResponse({
      success: false,
      errorCode: 'GET_REQUEST_FAILED',
      message: err.message || 'Internal error handling GET request.',
    });
  }
}

/**
 * Web App POST Handler
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    // Acquire lock to ensure atomic registration ID generation and capacity enforcement
    lock.waitLock(15000);

    let payload = {};
    if (e && e.postData && e.postData.contents) {
      payload = JSON.parse(e.postData.contents);
    } else if (e && e.parameter) {
      payload = e.parameter;
    }

    const action = payload.action || 'register';

    if (action === 'checkCapacity') {
      const capacity = checkTournamentCapacity();
      return jsonResponse({ success: true, data: capacity });
    }

    if (action === 'register') {
      const result = handleTeamRegistration(payload);
      return jsonResponse(result);
    }

    return jsonResponse({
      success: false,
      errorCode: 'INVALID_ACTION',
      message: 'Unknown action requested: ' + action,
    });
  } catch (err) {
    return jsonResponse({
      success: false,
      errorCode: 'SERVER_ERROR',
      message: err.message || 'An unexpected error occurred during processing.',
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {
      // Ignore lock release errors
    }
  }
}

/**
 * Core Team Registration Processor
 */
function handleTeamRegistration(data) {
  // 1. Data Validation
  if (!data.teamName || !data.teamName.trim()) {
    return { success: false, errorCode: 'MISSING_TEAM_NAME', message: 'Team Name is required.' };
  }
  if (!data.captainName || !data.captainName.trim()) {
    return { success: false, errorCode: 'MISSING_CAPTAIN_NAME', message: 'Captain Real Name is required.' };
  }
  if (!data.captainEmail || !isValidEmail(data.captainEmail)) {
    return { success: false, errorCode: 'INVALID_CAPTAIN_EMAIL', message: 'A valid Captain Email is required.' };
  }
  if (!data.captainPhone || !data.captainPhone.trim()) {
    return { success: false, errorCode: 'MISSING_CAPTAIN_PHONE', message: 'Captain WhatsApp Phone is required.' };
  }
  if (!data.captainAltPhone || !data.captainAltPhone.trim()) {
    return { success: false, errorCode: 'MISSING_ALT_PHONE', message: 'Captain Alternate Phone is required.' };
  }

  // Check players array: exactly 5 main + 2 substitutes = 7 players
  if (!data.players || !Array.isArray(data.players) || data.players.length !== 7) {
    return {
      success: false,
      errorCode: 'INVALID_ROSTER_SIZE',
      message: 'Roster must contain exactly 7 players (5 main starters + 2 substitutes).',
    };
  }

  // Validate individual players & check duplicate MLBB IDs
  const mlbbIds = new Set();
  for (let i = 0; i < data.players.length; i++) {
    const p = data.players[i];
    if (!p.realName || !p.realName.trim()) {
      return { success: false, errorCode: 'MISSING_PLAYER_REAL_NAME', message: `Player #${i + 1} real name is required.` };
    }
    if (!p.ign || !p.ign.trim()) {
      return { success: false, errorCode: 'MISSING_PLAYER_IGN', message: `Player #${i + 1} (${p.realName}) In-Game Name (IGN) is required.` };
    }
    if (!p.mlbbId || !p.mlbbId.trim()) {
      return { success: false, errorCode: 'MISSING_PLAYER_MLBB_ID', message: `Player #${i + 1} (${p.ign}) MLBB ID is required.` };
    }

    const cleanMlbbId = p.mlbbId.trim();
    if (mlbbIds.has(cleanMlbbId)) {
      return {
        success: false,
        errorCode: 'DUPLICATE_MLBB_ID',
        message: `Duplicate MLBB ID detected within roster: ${cleanMlbbId} is used by multiple players.`,
      };
    }
    mlbbIds.add(cleanMlbbId);
  }

  // Ensure Database Schema is initialized
  const sheets = initializeDatabaseSchema();

  // 2. Check Team Capacity
  const capacity = checkTournamentCapacity(sheets);
  if (capacity.isFull) {
    return {
      success: false,
      errorCode: 'TOURNAMENT_FULL',
      message: `Registration is closed. The tournament has reached its configured limit of ${capacity.limit} squads.`,
    };
  }

  // Check for duplicate team name or captain email
  const isDuplicate = checkDuplicateTeam(sheets.teams, data.teamName, data.captainEmail);
  if (isDuplicate) {
    return {
      success: false,
      errorCode: 'DUPLICATE_REGISTRATION',
      message: 'A registration with this Team Name or Captain Email already exists.',
    };
  }

  // 3. Generate Next Registration ID (WOW-2026-001)
  const regId = generateNextRegistrationId(sheets.teams);

  // 4. Upload Team Logo to Google Drive
  let logoUrl = '';
  if (data.teamLogoBase64) {
    try {
      const logosFolder = getOrCreateSubFolder(CONFIG.FOLDERS.LOGOS);
      logoUrl = saveBase64File(
        logosFolder,
        data.teamLogoBase64,
        data.teamLogoFileName || `${regId}_logo.png`,
        data.teamLogoMimeType || 'image/png'
      );
    } catch (uploadErr) {
      Logger.log('Logo upload warning: ' + uploadErr.message);
      logoUrl = 'Upload failed: ' + uploadErr.message;
    }
  }

  // 5. Upload Player Photos (Optional)
  const playerPhotoUrls = [];
  const photosFolder = getOrCreateSubFolder(CONFIG.FOLDERS.PHOTOS);
  for (let i = 0; i < data.players.length; i++) {
    const p = data.players[i];
    let photoUrl = '';
    if (p.photoBase64) {
      try {
        photoUrl = saveBase64File(
          photosFolder,
          p.photoBase64,
          p.photoFileName || `${regId}_p${i + 1}_${p.ign}.png`,
          p.photoMimeType || 'image/png'
        );
      } catch (pErr) {
        Logger.log('Player photo upload warning: ' + pErr.message);
      }
    }
    playerPhotoUrls.push(photoUrl);
  }

  // 6. Save Team Record in Teams Sheet
  const submittedAt = new Date().toISOString();
  const teamRow = [
    regId,
    data.teamName.trim(),
    (data.clanName || '').trim(),
    logoUrl,
    data.captainName.trim(),
    data.captainEmail.trim(),
    data.captainPhone.trim(),
    data.captainAltPhone.trim(),
    'UNDER_REVIEW',
    '', // Group assigned later by admin
    submittedAt,
    '', // Reviewed At
    '', // Rejection Reason
  ];
  sheets.teams.appendRow(teamRow);

  // 7. Save Players in Players Sheet (7 rows)
  for (let i = 0; i < data.players.length; i++) {
    const p = data.players[i];
    let role = 'MEMBER';
    if (i === 0) role = 'CAPTAIN';
    else if (i >= 5) role = 'SUBSTITUTE';

    const playerRow = [
      regId,
      data.teamName.trim(),
      role,
      p.realName.trim(),
      p.ign.trim(),
      p.mlbbId.trim(),
      playerPhotoUrls[i] || '',
    ];
    sheets.players.appendRow(playerRow);
  }

  // 8. Dispatch Emails (Wrapped in try/catch so email failures never abort database save)
  try {
    sendAdminNotificationEmail({
      regId: regId,
      teamName: data.teamName,
      clanName: data.clanName || 'N/A',
      captainName: data.captainName,
      captainEmail: data.captainEmail,
      captainPhone: data.captainPhone,
      submittedAt: submittedAt,
      logoUrl: logoUrl,
    });
  } catch (adminMailErr) {
    Logger.log('Admin notification email failed: ' + adminMailErr.message);
  }

  try {
    sendCaptainUnderReviewEmail({
      regId: regId,
      teamName: data.teamName,
      captainName: data.captainName,
      captainEmail: data.captainEmail,
      submittedAt: submittedAt,
    });
  } catch (captainMailErr) {
    Logger.log('Captain confirmation email failed: ' + captainMailErr.message);
  }

  return {
    success: true,
    registrationId: regId,
    status: 'UNDER_REVIEW',
    submittedAt: submittedAt,
    message: 'Your registration has been submitted successfully and is currently under review.',
  };
}

/**
 * Check Tournament Capacity
 */
function checkTournamentCapacity(sheetsObj) {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const settingsSheet = (sheetsObj && sheetsObj.settings) || ss.getSheetByName(CONFIG.SHEETS.SETTINGS);
  const teamsSheet = (sheetsObj && sheetsObj.teams) || ss.getSheetByName(CONFIG.SHEETS.TEAMS);

  let limit = CONFIG.DEFAULT_TEAM_LIMIT;
  if (settingsSheet) {
    const data = settingsSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === 'TEAM_LIMIT') {
        const val = parseInt(data[i][1], 10);
        if (!isNaN(val) && val > 0) limit = val;
        break;
      }
    }
  }

  let activeCount = 0;
  if (teamsSheet && teamsSheet.getLastRow() > 1) {
    const statusCol = teamsSheet.getRange(2, 9, teamsSheet.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < statusCol.length; i++) {
      const status = String(statusCol[i][0]).toUpperCase();
      // Only APPROVED and UNDER_REVIEW count against capacity; REJECTED do not
      if (status === 'APPROVED' || status === 'UNDER_REVIEW') {
        activeCount++;
      }
    }
  }

  return {
    limit: limit,
    registeredCount: activeCount,
    isFull: activeCount >= limit,
    remainingSlots: Math.max(0, limit - activeCount),
  };
}

/**
 * Check for Duplicate Team Name or Captain Email
 */
function checkDuplicateTeam(teamsSheet, teamName, captainEmail) {
  if (teamsSheet.getLastRow() <= 1) return false;

  const data = teamsSheet.getRange(2, 2, teamsSheet.getLastRow() - 1, 5).getValues();
  const lowerTeam = teamName.toLowerCase().trim();
  const lowerEmail = captainEmail.toLowerCase().trim();

  for (let i = 0; i < data.length; i++) {
    const existingTeam = String(data[i][0]).toLowerCase().trim();
    const existingEmail = String(data[i][4]).toLowerCase().trim();
    if (existingTeam === lowerTeam || existingEmail === lowerEmail) {
      return true;
    }
  }
  return false;
}

/**
 * Generate Next Atomic Registration ID (e.g. WOW-2026-001)
 */
function generateNextRegistrationId(teamsSheet) {
  const currentYear = new Date().getFullYear();
  let maxSeq = 0;

  if (teamsSheet.getLastRow() > 1) {
    const ids = teamsSheet.getRange(2, 1, teamsSheet.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      const str = String(ids[i][0]);
      const match = str.match(/WOW-\d{4}-(\d+)/);
      if (match && match[1]) {
        const num = parseInt(match[1], 10);
        if (num > maxSeq) maxSeq = num;
      }
    }
  }

  const nextSeq = maxSeq + 1;
  const padded = String(nextSeq).padStart(3, '0');
  return `WOW-${currentYear}-${padded}`;
}

/**
 * Google Drive: Get or Create Subfolder inside Root
 */
function getOrCreateSubFolder(folderName) {
  const rootFolder = DriveApp.getFolderById(CONFIG.ROOT_FOLDER_ID);
  const subFolders = rootFolder.getFoldersByName(folderName);
  if (subFolders.hasNext()) {
    return subFolders.next();
  }
  return rootFolder.createFolder(folderName);
}

/**
 * Google Drive: Save Base64 File and return public/accessible URL
 */
function saveBase64File(folder, base64String, fileName, mimeType) {
  // Strip data URL prefix if present
  let cleanBase64 = base64String;
  if (cleanBase64.indexOf(',') > -1) {
    cleanBase64 = cleanBase64.split(',')[1];
  }

  const decodedBytes = Utilities.base64Decode(cleanBase64);
  const blob = Utilities.newBlob(decodedBytes, mimeType, fileName);
  const file = folder.createFile(blob);

  // Set permissions so tournament organizers and website can view
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (permErr) {
    Logger.log('Could not set public permissions: ' + permErr.message);
  }

  return file.getUrl();
}

/**
 * Initialize Database Schema (Auto-creates missing sheets & headers)
 */
function initializeDatabaseSchema() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);

  // 1. Teams Sheet
  let teamsSheet = ss.getSheetByName(CONFIG.SHEETS.TEAMS);
  if (!teamsSheet) {
    teamsSheet = ss.insertSheet(CONFIG.SHEETS.TEAMS);
  }
  if (teamsSheet.getLastRow() === 0) {
    const headers = [
      'Registration ID',
      'Team Name',
      'Clan Name',
      'Logo URL',
      'Captain Name',
      'Captain Email',
      'Captain Phone',
      'Captain Alternate Phone',
      'Status',
      'Group',
      'Submitted At',
      'Reviewed At',
      'Rejection Reason',
    ];
    teamsSheet.appendRow(headers);
    formatHeaderRow(teamsSheet);
  }

  // 2. Players Sheet
  let playersSheet = ss.getSheetByName(CONFIG.SHEETS.PLAYERS);
  if (!playersSheet) {
    playersSheet = ss.insertSheet(CONFIG.SHEETS.PLAYERS);
  }
  if (playersSheet.getLastRow() === 0) {
    const headers = [
      'Registration ID',
      'Team Name',
      'Role',
      'Real Name',
      'IGN',
      'MLBB ID',
      'Photo URL',
    ];
    playersSheet.appendRow(headers);
    formatHeaderRow(playersSheet);
  }

  // 3. Matches Sheet
  let matchesSheet = ss.getSheetByName(CONFIG.SHEETS.MATCHES);
  if (!matchesSheet) {
    matchesSheet = ss.insertSheet(CONFIG.SHEETS.MATCHES);
  }
  if (matchesSheet.getLastRow() === 0) {
    const headers = [
      'Match ID',
      'Round',
      'Stage',
      'Team A',
      'Team B',
      'Score A',
      'Score B',
      'Format',
      'Status',
      'Scheduled Time',
      'Winner ID',
    ];
    matchesSheet.appendRow(headers);
    formatHeaderRow(matchesSheet);
  }

  // 4. Standings Sheet
  let standingsSheet = ss.getSheetByName(CONFIG.SHEETS.STANDINGS);
  if (!standingsSheet) {
    standingsSheet = ss.insertSheet(CONFIG.SHEETS.STANDINGS);
  }
  if (standingsSheet.getLastRow() === 0) {
    const headers = [
      'Group',
      'Rank',
      'Team Name',
      'Played',
      'Wins',
      'Losses',
      'Points',
      'Game Difference',
    ];
    standingsSheet.appendRow(headers);
    formatHeaderRow(standingsSheet);
  }

  // 5. Settings Sheet
  let settingsSheet = ss.getSheetByName(CONFIG.SHEETS.SETTINGS);
  if (!settingsSheet) {
    settingsSheet = ss.insertSheet(CONFIG.SHEETS.SETTINGS);
  }
  if (settingsSheet.getLastRow() === 0) {
    settingsSheet.appendRow(['Key', 'Value', 'Description']);
    formatHeaderRow(settingsSheet);
    settingsSheet.appendRow(['TEAM_LIMIT', '16', 'Maximum registered squads allowed']);
    settingsSheet.appendRow(['REGISTRATION_STATUS', 'OPEN', 'Current registration portal status']);
    settingsSheet.appendRow(['ADMIN_EMAIL', CONFIG.ADMIN_EMAIL, 'Email address for admin alerts']);
    settingsSheet.appendRow(['TOURNAMENT_DATE', '2026-10-20T18:00:00+05:30', 'Tournament kickoff date']);
  }

  // 6. Admins Sheet
  let adminsSheet = ss.getSheetByName(CONFIG.SHEETS.ADMINS);
  if (!adminsSheet) {
    adminsSheet = ss.insertSheet(CONFIG.SHEETS.ADMINS);
  }
  if (adminsSheet.getLastRow() === 0) {
    adminsSheet.appendRow(['Admin ID', 'Email', 'Name', 'Role', 'Added At']);
    formatHeaderRow(adminsSheet);
    adminsSheet.appendRow([
      'ADMIN-001',
      CONFIG.ADMIN_EMAIL,
      'Super Administrator',
      'SUPER_ADMIN',
      new Date().toISOString(),
    ]);
  }

  return {
    teams: teamsSheet,
    players: playersSheet,
    matches: matchesSheet,
    standings: standingsSheet,
    settings: settingsSheet,
    admins: adminsSheet,
  };
}

function formatHeaderRow(sheet) {
  const range = sheet.getRange(1, 1, 1, sheet.getLastColumn());
  range.setBackground('#C1121F');
  range.setFontColor('#FFFFFF');
  range.setFontWeight('bold');
  sheet.setFrozenRows(1);
}

/**
 * Email Templates
 */
function sendAdminNotificationEmail(info) {
  const subject = `New Whispers of War Registration — ${info.teamName}`;
  const html = `
    <div style="font-family: Arial, sans-serif; background-color: #050505; color: #FFFFFF; padding: 30px; border-radius: 8px;">
      <div style="text-align: center; border-bottom: 2px solid #C1121F; padding-bottom: 15px; margin-bottom: 20px;">
        <h1 style="color: #E63946; margin: 0; font-size: 24px; text-transform: uppercase;">WHISPERS OF WAR</h1>
        <p style="color: #A1A1AA; margin: 5px 0 0 0; font-size: 12px; letter-spacing: 2px;">INFINITY LK ESPORTS • NEW SQUAD SUBMISSION</p>
      </div>
      <p style="font-size: 15px; color: #E4E4E7;">A new squad has submitted their registration for review:</p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 8px; color: #A1A1AA;">Registration ID:</td>
          <td style="padding: 8px; font-weight: bold; color: #E63946;">${info.regId}</td>
        </tr>
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 8px; color: #A1A1AA;">Team Name:</td>
          <td style="padding: 8px; font-weight: bold; color: #FFFFFF;">${info.teamName}</td>
        </tr>
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 8px; color: #A1A1AA;">Clan Name:</td>
          <td style="padding: 8px; color: #FFFFFF;">${info.clanName}</td>
        </tr>
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 8px; color: #A1A1AA;">Captain:</td>
          <td style="padding: 8px; color: #FFFFFF;">${info.captainName}</td>
        </tr>
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 8px; color: #A1A1AA;">Captain Email:</td>
          <td style="padding: 8px; color: #FFFFFF;">${info.captainEmail}</td>
        </tr>
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 8px; color: #A1A1AA;">Captain Phone:</td>
          <td style="padding: 8px; color: #FFFFFF;">${info.captainPhone}</td>
        </tr>
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 8px; color: #A1A1AA;">Submitted Date:</td>
          <td style="padding: 8px; color: #FFFFFF;">${info.submittedAt}</td>
        </tr>
        <tr>
          <td style="padding: 8px; color: #A1A1AA;">Current Status:</td>
          <td style="padding: 8px; color: #F59E0B; font-weight: bold;">UNDER REVIEW</td>
        </tr>
      </table>
      ${info.logoUrl ? `<p><a href="${info.logoUrl}" style="color: #E63946;">View Uploaded Team Logo</a></p>` : ''}
      <div style="margin-top: 30px; text-align: center;">
        <a href="https://docs.google.com/spreadsheets/d/${CONFIG.SPREADSHEET_ID}/edit" style="display: inline-block; background-color: #C1121F; color: #FFFFFF; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 6px; text-transform: uppercase;">
          REVIEW REGISTRATION IN GOOGLE SHEETS
        </a>
      </div>
    </div>
  `;

  GmailApp.sendEmail(CONFIG.ADMIN_EMAIL, subject, '', {
    htmlBody: html,
    name: CONFIG.ORGANIZER_NAME,
    replyTo: info.captainEmail || CONFIG.ADMIN_EMAIL,
  });
}

function sendCaptainUnderReviewEmail(info) {
  const subject = `Whispers of War — Registration Under Review [${info.regId}]`;
  const html = underReviewEmail(info);
  GmailApp.sendEmail(info.captainEmail, subject, '', {
    htmlBody: html,
    name: CONFIG.ORGANIZER_NAME,
    replyTo: CONFIG.ADMIN_EMAIL,
  });
}

function sendCaptainApprovalEmail(info) {
  const subject = `Whispers of War — Squad Registration Approved! [${info.regId}]`;
  const html = approvedEmail(info);
  GmailApp.sendEmail(info.captainEmail, subject, '', {
    htmlBody: html,
    name: CONFIG.ORGANIZER_NAME,
    replyTo: CONFIG.ADMIN_EMAIL,
  });
}

function sendCaptainRejectionEmail(info) {
  const subject = `Whispers of War — Registration Notice [${info.regId}]`;
  const html = rejectedEmail(info);
  GmailApp.sendEmail(info.captainEmail, subject, '', {
    htmlBody: html,
    name: CONFIG.ORGANIZER_NAME,
    replyTo: CONFIG.ADMIN_EMAIL,
  });
}

/**
 * Reusable HTML Email Templates
 */
function underReviewEmail(info) {
  return `
    <div style="font-family: Arial, sans-serif; background-color: #050505; color: #FFFFFF; padding: 35px; border-radius: 10px; max-width: 600px; margin: auto;">
      <div style="text-align: center; border-bottom: 2px solid #C1121F; padding-bottom: 20px; margin-bottom: 25px;">
        <h1 style="color: #FFFFFF; margin: 0; font-size: 26px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase;">
          WHISPERS <span style="color: #E63946;">OF WAR</span>
        </h1>
        <p style="color: #A1A1AA; margin: 6px 0 0 0; font-size: 12px; font-weight: bold; letter-spacing: 2px;">
          ORGANIZED BY INFINITY LK ESPORTS
        </p>
      </div>

      <div style="background-color: #121212; border: 1px solid rgba(193, 18, 31, 0.4); border-radius: 8px; padding: 20px; margin-bottom: 25px;">
        <p style="font-size: 15px; color: #E4E4E7; margin: 0 0 10px 0;">Greetings Captain <strong>${info.captainName}</strong>,</p>
        <p style="font-size: 14px; color: #A1A1AA; line-height: 1.6; margin: 0;">
          Your registration for squad <strong>${info.teamName}</strong> has been successfully received by the Whispers of War committee.
        </p>
      </div>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 25px; font-size: 14px;">
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 10px; color: #A1A1AA;">Registration ID:</td>
          <td style="padding: 10px; font-weight: bold; font-family: monospace; font-size: 16px; color: #E63946;">${info.regId}</td>
        </tr>
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 10px; color: #A1A1AA;">Team Name:</td>
          <td style="padding: 10px; font-weight: bold; color: #FFFFFF;">${info.teamName}</td>
        </tr>
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 10px; color: #A1A1AA;">Status:</td>
          <td style="padding: 10px; font-weight: bold; color: #F59E0B;">UNDER REVIEW</td>
        </tr>
      </table>

      <div style="background-color: #0A0A0A; border-left: 3px solid #E63946; padding: 15px; margin-bottom: 25px;">
        <h4 style="margin: 0 0 8px 0; color: #FFFFFF; font-size: 13px; text-transform: uppercase;">What Happens Next?</h4>
        <ul style="margin: 0; padding-left: 20px; color: #A1A1AA; font-size: 13px; line-height: 1.6;">
          <li>Our referees are verifying your team's MLBB Server IDs and player rosters.</li>
          <li>Ensure all 7 players are ready and adhere to our fair-play zero-tolerance policy.</li>
          <li>You will receive an official approval or notice email once verification concludes.</li>
        </ul>
      </div>

      <div style="text-align: center; border-top: 1px solid #27272A; padding-top: 20px; font-size: 12px; color: #71717A;">
        <p style="margin: 0;">Whispers of War • Official Mobile Legends Esports Championship</p>
        <p style="margin: 4px 0 0 0;">Sender & Support: infinitylanka.lk@gmail.com</p>
      </div>
    </div>
  `;
}

function approvedEmail(info) {
  return `
    <div style="font-family: Arial, sans-serif; background-color: #050505; color: #FFFFFF; padding: 35px; border-radius: 10px; max-width: 600px; margin: auto;">
      <div style="text-align: center; border-bottom: 2px solid #10B981; padding-bottom: 20px; margin-bottom: 25px;">
        <h1 style="color: #FFFFFF; margin: 0; font-size: 26px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase;">
          WHISPERS <span style="color: #E63946;">OF WAR</span>
        </h1>
        <p style="color: #10B981; margin: 6px 0 0 0; font-size: 13px; font-weight: bold; letter-spacing: 2px;">
          ✓ REGISTRATION OFFICIALLY APPROVED
        </p>
      </div>

      <div style="background-color: #121212; border: 1px solid rgba(16, 185, 129, 0.4); border-radius: 8px; padding: 20px; margin-bottom: 25px;">
        <p style="font-size: 15px; color: #E4E4E7; margin: 0 0 10px 0;">Congratulations Captain <strong>${info.captainName}</strong>,</p>
        <p style="font-size: 14px; color: #A1A1AA; line-height: 1.6; margin: 0;">
          Your squad <strong>${info.teamName}</strong> has been officially verified, approved, and assigned to the Whispers of War tournament roster!
        </p>
      </div>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 25px; font-size: 14px;">
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 10px; color: #A1A1AA;">Registration ID:</td>
          <td style="padding: 10px; font-weight: bold; font-family: monospace; font-size: 16px; color: #10B981;">${info.regId}</td>
        </tr>
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 10px; color: #A1A1AA;">Team Name:</td>
          <td style="padding: 10px; font-weight: bold; color: #FFFFFF;">${info.teamName}</td>
        </tr>
        ${info.group ? `
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 10px; color: #A1A1AA;">Tournament Group:</td>
          <td style="padding: 10px; font-weight: bold; color: #E63946;">Group ${info.group}</td>
        </tr>` : ''}
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 10px; color: #A1A1AA;">Status:</td>
          <td style="padding: 10px; font-weight: bold; color: #10B981;">APPROVED & SEEDED</td>
        </tr>
      </table>

      <div style="background-color: #0A0A0A; border-left: 3px solid #10B981; padding: 15px; margin-bottom: 25px;">
        <h4 style="margin: 0 0 8px 0; color: #FFFFFF; font-size: 13px; text-transform: uppercase;">Captain Next Steps</h4>
        <ul style="margin: 0; padding-left: 20px; color: #A1A1AA; font-size: 13px; line-height: 1.6;">
          <li>Join the official WhatsApp/Discord Captains channel for schedule announcements.</li>
          <li>Review the official tournament rulebook at <strong>/rules</strong>.</li>
          <li>Captains must check in with referees at least 30 minutes before match time.</li>
        </ul>
      </div>

      <div style="text-align: center; border-top: 1px solid #27272A; padding-top: 20px; font-size: 12px; color: #71717A;">
        <p style="margin: 0;">Whispers of War • Official Mobile Legends Esports Championship</p>
        <p style="margin: 4px 0 0 0;">Sender & Support: infinitylanka.lk@gmail.com</p>
      </div>
    </div>
  `;
}

function rejectedEmail(info) {
  return `
    <div style="font-family: Arial, sans-serif; background-color: #050505; color: #FFFFFF; padding: 35px; border-radius: 10px; max-width: 600px; margin: auto;">
      <div style="text-align: center; border-bottom: 2px solid #EF4444; padding-bottom: 20px; margin-bottom: 25px;">
        <h1 style="color: #FFFFFF; margin: 0; font-size: 26px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase;">
          WHISPERS <span style="color: #E63946;">OF WAR</span>
        </h1>
        <p style="color: #EF4444; margin: 6px 0 0 0; font-size: 13px; font-weight: bold; letter-spacing: 2px;">
          REGISTRATION NOTICE
        </p>
      </div>

      <div style="background-color: #121212; border: 1px solid rgba(239, 68, 68, 0.4); border-radius: 8px; padding: 20px; margin-bottom: 25px;">
        <p style="font-size: 15px; color: #E4E4E7; margin: 0 0 10px 0;">Dear Captain <strong>${info.captainName}</strong>,</p>
        <p style="font-size: 14px; color: #A1A1AA; line-height: 1.6; margin: 0;">
          Thank you for registering squad <strong>${info.teamName}</strong> (ID: ${info.regId}) for Whispers of War. Following referee verification, your registration could not be accepted.
        </p>
      </div>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 25px; font-size: 14px;">
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 10px; color: #A1A1AA;">Registration ID:</td>
          <td style="padding: 10px; font-weight: bold; font-family: monospace; font-size: 16px; color: #EF4444;">${info.regId}</td>
        </tr>
        <tr style="border-bottom: 1px solid #27272A;">
          <td style="padding: 10px; color: #A1A1AA;">Reason:</td>
          <td style="padding: 10px; font-weight: bold; color: #EF4444;">${info.reason || 'Verification criteria not met or roster duplicate detected.'}</td>
        </tr>
      </table>

      <div style="background-color: #0A0A0A; border-left: 3px solid #EF4444; padding: 15px; margin-bottom: 25px;">
        <h4 style="margin: 0 0 8px 0; color: #FFFFFF; font-size: 13px; text-transform: uppercase;">Need Assistance?</h4>
        <p style="margin: 0; color: #A1A1AA; font-size: 13px; line-height: 1.6;">
          If you believe this was in error, please contact tournament administration directly at <a href="mailto:infinitylanka.lk@gmail.com" style="color: #E63946;">infinitylanka.lk@gmail.com</a> quoting your Registration ID.
        </p>
      </div>

      <div style="text-align: center; border-top: 1px solid #27272A; padding-top: 20px; font-size: 12px; color: #71717A;">
        <p style="margin: 0;">Whispers of War • Official Mobile Legends Esports Championship</p>
        <p style="margin: 4px 0 0 0;">Sender & Support: infinitylanka.lk@gmail.com</p>
      </div>
    </div>
  `;
}

/**
 * Utility: Email Validation
 */
function isValidEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
}

/**
 * Utility: JSON Response Output
 */
function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}
