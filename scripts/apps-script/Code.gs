/**
 * WHISPERS OF WAR — GOOGLE APPS SCRIPT BACKEND
 * Organized by Infinity LK Esports
 *
 * SPREADSHEET ID: 15IxsD90BDV4xAYrHUDRPTHkAINdkp2tt0NPqR06lm4E
 * ROOT DRIVE FOLDER ID: 1uplgF_eqHEfMhR6RXdnAhi7ldmIjuS19
 * ADMIN & SENDER EMAIL: infinitylanka.lk@gmail.com
 * WEB APP URL: https://script.google.com/macros/s/AKfycbyBNKUGMZK2EEzuphOJE74ntBlkkCTiFxl0AOvwvq10luO6GpAvsu5yakDjMdTjAx8u/exec
 *
 * Shared tournament state + admin login live in Sync.gs (same project).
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
    POPUPS: 'Popup Images',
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
      // Not available over the web: run initializeDatabaseSchema from the Apps Script editor instead.
      return jsonResponse({
        success: false,
        errorCode: 'NOT_AVAILABLE',
        message: 'Run initializeDatabaseSchema() from the Apps Script editor.',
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
    let payload = {};
    if (e && e.postData && e.postData.contents) {
      payload = JSON.parse(e.postData.contents);
    } else if (e && e.parameter) {
      payload = e.parameter;
    }

    const action = payload.action || 'register';

    // 0a. Read-only shared-state actions (no lock needed, so frequent polling never blocks writes)
    if (action === 'getState') {
      return jsonResponse(handleGetState(payload));
    }

    // Acquire lock to ensure atomic registration ID generation, capacity enforcement and state saves
    lock.waitLock(15000);

    // 0b. Admin login / logout / state save (Sync.gs)
    if (action === 'adminLogin') {
      return jsonResponse(handleAdminLogin(payload));
    }
    if (action === 'adminLogout') {
      return jsonResponse(handleAdminLogout(payload));
    }
    if (action === 'saveState') {
      return jsonResponse(handleSaveState(payload));
    }
    if (action === 'uploadPopupImage') {
      return jsonResponse(handleUploadPopupImage(payload));
    }

    // 1. Health & Ping
    if (action === 'ping' || action === 'status') {
      return jsonResponse({
        success: true,
        status: 'active',
        version: '2.6.0',
        tournament: CONFIG.TOURNAMENT_NAME,
        organizer: CONFIG.ORGANIZER_NAME,
        supportedActions: [
          'checkCapacity',
          'register',
          'sendEmail',
          'sendApprovalEmail',
          'approveTeam',
          'sendRejectionEmail',
          'rejectTeam',
          'sendMatchNotification',
          'matchScheduled',
          'sendAdminEmail',
          'sendAdminNotification',
          'sendAnnouncement',
          'updateTeamStatus',
          'getState',
          'saveState',
          'uploadPopupImage',
          'adminLogin',
          'adminLogout',
          'ping',
        ],
      });
    }

    // 2. Capacity Check
    if (action === 'checkCapacity') {
      const capacity = checkTournamentCapacity();
      return jsonResponse({ success: true, data: capacity });
    }

    // 3. Squad Registration (Creates Sheet Records + Sends Captain Under Review & Admin Alert)
    if (action === 'register') {
      const result = handleTeamRegistration(payload);
      return jsonResponse(result);
    }

    // ------------------------------------------------------------------
    // Everything below sends email or changes sheet records: admins only.
    // (register, checkCapacity, ping, getState and adminLogin stay public.)
    // ------------------------------------------------------------------
    if (!getSessionUser(payload.token)) {
      return jsonResponse({
        success: false,
        errorCode: 'NOT_AUTHENTICATED',
        message: 'Admin login required for this action.',
      });
    }

    // 4. Generic Email Dispatch
    if (action === 'sendEmail') {
      try {
        const to = (payload.to || payload.recipient || '').trim();
        const subject = (payload.subject || '').trim();
        const htmlBody = payload.htmlBody || payload.htmlContent || payload.body || payload.textContent || '';
        const textBody = payload.body || payload.textContent || '';

        if (!to || !isValidEmail(to)) {
          return jsonResponse({ success: false, errorCode: 'INVALID_RECIPIENT', message: 'Valid recipient email is required.' });
        }
        if (!subject) {
          return jsonResponse({ success: false, errorCode: 'MISSING_SUBJECT', message: 'Email subject is required.' });
        }

        sendEmailSafe(to, subject, textBody, {
          htmlBody: htmlBody,
          replyTo: payload.replyTo || CONFIG.ADMIN_EMAIL,
          name: payload.name || CONFIG.ORGANIZER_NAME,
        });

        return jsonResponse({ success: true, message: 'Email dispatched successfully to ' + to });
      } catch (mailErr) {
        return jsonResponse({ success: false, errorCode: 'MAIL_SEND_ERROR', message: mailErr.message || 'Failed to dispatch email' });
      }
    }

    // 5. Squad Approval Notification & Sheet Update
    if (action === 'sendApprovalEmail' || action === 'approveTeam' || action === 'approveRegistration') {
      try {
        const regId = payload.regId || payload.registrationId;
        const captainEmail = (payload.captainEmail || payload.to || '').trim();
        const captainName = payload.captainName || 'Team Captain';
        const teamName = payload.teamName || 'Approved Squad';
        const group = payload.group || 'A';

        if (!captainEmail || !isValidEmail(captainEmail)) {
          return jsonResponse({ success: false, errorCode: 'INVALID_RECIPIENT', message: 'Valid captain email is required for approval notice.' });
        }

        const info = {
          regId: regId || 'WOW-APP',
          teamName: teamName,
          captainName: captainName,
          captainEmail: captainEmail,
          group: group,
        };

        sendCaptainApprovalEmail(info);

        // Notify Admin of Approval
        sendAdminAlertEmail({
          subject: `Squad Approved: ${teamName} (Group ${group})`,
          title: 'TEAM REGISTRATION APPROVED',
          lines: [
            `Registration ID: ${info.regId}`,
            `Team Name: ${teamName}`,
            `Captain: ${captainName} (${captainEmail})`,
            `Assigned Group: Group ${group}`,
            `Status: APPROVED & SEEDED`,
            `Approved By: Admin Portal`,
          ],
        });

        // Update Sheet if regId is provided
        if (regId) {
          updateRegistrationInSheet(regId, 'APPROVED', group);
        }

        return jsonResponse({ success: true, message: `Approval email sent to ${captainEmail} and team seeded into Group ${group}.` });
      } catch (appErr) {
        return jsonResponse({ success: false, errorCode: 'APPROVAL_FLOW_ERROR', message: appErr.message });
      }
    }

    // 6. Squad Rejection Notification & Sheet Update
    if (action === 'sendRejectionEmail' || action === 'rejectTeam' || action === 'rejectRegistration') {
      try {
        const regId = payload.regId || payload.registrationId;
        const captainEmail = (payload.captainEmail || payload.to || '').trim();
        const captainName = payload.captainName || 'Team Captain';
        const teamName = payload.teamName || 'Squad';
        const reason = payload.reason || payload.rejectionReason || 'Roster verification criteria not met';
        const customNote = payload.customNote || '';

        if (!captainEmail || !isValidEmail(captainEmail)) {
          return jsonResponse({ success: false, errorCode: 'INVALID_RECIPIENT', message: 'Valid captain email is required for rejection notice.' });
        }

        const info = {
          regId: regId || 'WOW-REV',
          teamName: teamName,
          captainName: captainName,
          captainEmail: captainEmail,
          reason: customNote ? `${reason} (${customNote})` : reason,
        };

        sendCaptainRejectionEmail(info);

        // Notify Admin of Rejection
        sendAdminAlertEmail({
          subject: `Squad Registration Notice: ${teamName}`,
          title: 'TEAM REGISTRATION NOT ACCEPTED',
          lines: [
            `Registration ID: ${info.regId}`,
            `Team Name: ${teamName}`,
            `Captain: ${captainName} (${captainEmail})`,
            `Reason: ${info.reason}`,
            `Status: REJECTED`,
          ],
        });

        // Update Sheet if regId is provided
        if (regId) {
          updateRegistrationInSheet(regId, 'REJECTED');
        }

        return jsonResponse({ success: true, message: `Rejection notice dispatched to ${captainEmail}.` });
      } catch (rejErr) {
        return jsonResponse({ success: false, errorCode: 'REJECTION_FLOW_ERROR', message: rejErr.message });
      }
    }

    // 7. Match Scheduled Notification (Both Captains + Admin)
    if (action === 'sendMatchNotification' || action === 'matchScheduled' || action === 'notifyMatch') {
      try {
        const teamA = payload.teamA || 'Team A';
        const teamB = payload.teamB || 'Team B';
        const matchId = payload.matchId || payload.id || 'Fixture';
        const stageName = payload.stageName || 'GROUP STAGE MATCH';
        const groupOrBracket = payload.groupOrBracket || (payload.group ? `Group ${payload.group}` : 'Tournament Fixture');
        const format = payload.format || 'BO3';
        const date = payload.date || 'Scheduled Date';
        const time = payload.time || '18:00';
        const venue = payload.venue || 'Infinity Esports Arena';

        const teamACaptainEmail = (payload.teamACaptainEmail || payload.captainEmailA || '').trim();
        const teamBCaptainEmail = (payload.teamBCaptainEmail || payload.captainEmailB || '').trim();
        const teamACaptainName = payload.teamACaptainName || 'Captain A';
        const teamBCaptainName = payload.teamBCaptainName || 'Captain B';

        let emailsSent = 0;

        // Team A Notice
        if (teamACaptainEmail && isValidEmail(teamACaptainEmail)) {
          const htmlA = matchScheduledEmail({
            captainName: teamACaptainName,
            teamA: teamA,
            teamB: teamB,
            stageName: stageName,
            groupOrBracket: groupOrBracket,
            format: format,
            date: date,
            time: time,
            venue: venue,
          });
          sendEmailSafe(teamACaptainEmail, `Whispers of War — Match schedule: ${teamA} vs ${teamB}`, '', {
            htmlBody: htmlA,
          });
          emailsSent++;
        }

        // Team B Notice
        if (teamBCaptainEmail && isValidEmail(teamBCaptainEmail)) {
          const htmlB = matchScheduledEmail({
            captainName: teamBCaptainName,
            teamA: teamA,
            teamB: teamB,
            stageName: stageName,
            groupOrBracket: groupOrBracket,
            format: format,
            date: date,
            time: time,
            venue: venue,
          });
          sendEmailSafe(teamBCaptainEmail, `Whispers of War — Match schedule: ${teamA} vs ${teamB}`, '', {
            htmlBody: htmlB,
          });
          emailsSent++;
        }

        // Admin Notice
        if (payload.notifyAdmin !== false) {
          sendAdminAlertEmail({
            subject: `Match Scheduled: ${teamA} vs ${teamB} (${format})`,
            title: 'OFFICIAL MATCH FIXTURE PUBLISHED',
            lines: [
              `Match ID: ${matchId}`,
              `Matchup: ${teamA} vs ${teamB}`,
              `Stage: ${stageName} (${groupOrBracket})`,
              `Format: ${format}`,
              `Date & Time: ${date} at ${time}`,
              `Notified Captains: ${emailsSent} delivered`,
            ],
          });
        }

        return jsonResponse({
          success: true,
          message: `Match notification processed. Sent to ${emailsSent} team captain(s) and tournament admin.`,
          emailsSent: emailsSent,
        });
      } catch (matchErr) {
        return jsonResponse({ success: false, errorCode: 'MATCH_NOTICE_ERROR', message: matchErr.message });
      }
    }

    // 8. Admin Notification Alert
    if (action === 'sendAdminEmail' || action === 'sendAdminNotification' || action === 'notifyAdmin') {
      try {
        const subject = payload.subject || 'Whispers of War — Tournament Administration Notice';
        const title = payload.title || 'TOURNAMENT EVENT ALERT';
        const lines = Array.isArray(payload.lines) ? payload.lines : [payload.message || payload.body || 'Administrative alert'];

        sendAdminAlertEmail({
          subject: subject,
          title: title,
          lines: lines,
        });

        return jsonResponse({ success: true, message: 'Admin alert email sent to ' + CONFIG.ADMIN_EMAIL });
      } catch (adminErr) {
        return jsonResponse({ success: false, errorCode: 'ADMIN_ALERT_ERROR', message: adminErr.message });
      }
    }

    // 9. Tournament Announcement Broadcast
    if (action === 'sendAnnouncement') {
      try {
        const to = (payload.to || payload.captainEmail || '').trim();
        const subject = payload.subject || 'Whispers of War — Tournament Announcement';
        const messageBody = payload.messageBody || payload.body || '';
        const recipientName = payload.recipientName || payload.captainName || 'Team Captain';
        const teamName = payload.teamName || 'Registered Team';

        if (!to || !isValidEmail(to)) {
          return jsonResponse({ success: false, errorCode: 'INVALID_RECIPIENT', message: 'Valid recipient email required.' });
        }

        const html = announcementEmail({
          recipientName: recipientName,
          teamName: teamName,
          subject: subject,
          messageBody: messageBody,
          importantDate: payload.importantDate,
          importantTime: payload.importantTime,
          venue: payload.venue,
        });

        sendEmailSafe(to, subject, messageBody, { htmlBody: html });

        return jsonResponse({ success: true, message: 'Announcement email sent to ' + to });
      } catch (annErr) {
        return jsonResponse({ success: false, errorCode: 'ANNOUNCEMENT_ERROR', message: annErr.message });
      }
    }

    // 10. Update Team Status & Group in Sheet
    if (action === 'updateTeamStatus') {
      try {
        const regId = payload.registrationId || payload.regId;
        if (!regId) {
          return jsonResponse({ success: false, errorCode: 'MISSING_REG_ID', message: 'Registration ID is required.' });
        }
        const updated = updateRegistrationInSheet(regId, payload.status, payload.group);
        if (updated) {
          return jsonResponse({ success: true, message: `Team ${regId} status updated to ${payload.status || 'UNCHANGED'}.` });
        } else {
          return jsonResponse({ success: false, errorCode: 'NOT_FOUND', message: `Registration ${regId} not found in sheet.` });
        }
      } catch (updateErr) {
        return jsonResponse({ success: false, errorCode: 'UPDATE_ERROR', message: updateErr.message });
      }
    }

    return jsonResponse({
      success: false,
      errorCode: 'INVALID_ACTION',
      message: 'Unknown action requested: ' + action,
      availableActions: [
        'checkCapacity',
        'register',
        'sendEmail',
        'sendApprovalEmail',
        'approveTeam',
        'sendRejectionEmail',
        'rejectTeam',
        'sendMatchNotification',
        'sendAdminEmail',
        'sendAnnouncement',
        'updateTeamStatus',
        'getState',
        'saveState',
        'uploadPopupImage',
        'adminLogin',
        'adminLogout',
        'ping',
      ],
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

  // 5 main players are required; substitutes are optional (up to 2), so empty ones are dropped
  if (Array.isArray(data.players)) {
    data.players = data.players.filter(function (p, i) {
      return i < 5 || (p && [p.realName, p.ign, p.mlbbId].some(function (v) { return String(v || '').trim(); }));
    });
  }
  if (!Array.isArray(data.players) || data.players.length < 5 || data.players.length > 7) {
    return {
      success: false,
      errorCode: 'INVALID_ROSTER_SIZE',
      message: 'Roster must contain 5 main players and up to 2 substitutes.',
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

  // 2. Registration must be open. Any number of teams may register; only approvals are limited.
  const blocked = registrationBlockedReason(sheets);
  if (blocked) return blocked;

  // Check for duplicate team name or captain email (rejected teams may register again)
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

  // 7b. Add the team to the shared tournament state so the Admin Portal (on any device) sees it
  try {
    addRegistrationToSharedState(data, regId, submittedAt, logoUrl, playerPhotoUrls);
  } catch (stateErr) {
    Logger.log('Shared state update warning: ' + stateErr.message);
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

/** Tournament settings and teams as saved by the admin portal (shared state). */
function readSharedTournament() {
  const keys = readState().keys || {};
  const parse = function (key, fallback) {
    try {
      return JSON.parse(keys[key] || '') || fallback;
    } catch (e) {
      return fallback;
    }
  };
  const teams = parse(SYNC.REGISTRATIONS_KEY, null);
  return {
    settings: parse('wow_tournament_settings_v1', {}),
    teams: Array.isArray(teams) ? teams : null,
  };
}

/**
 * Tournament capacity. Only APPROVED teams take a slot: any number of teams can register
 * and the admins choose which ones to approve.
 */
function checkTournamentCapacity(sheetsObj) {
  const shared = readSharedTournament();
  const limit = Number(shared.settings.teamLimit) > 0 ? Number(shared.settings.teamLimit) : CONFIG.DEFAULT_TEAM_LIMIT;

  let statuses;
  if (shared.teams) {
    statuses = shared.teams.map(function (t) { return String((t && t.status) || '').toUpperCase(); });
  } else {
    // Nothing shared yet: fall back to the Teams sheet
    const teamsSheet = (sheetsObj && sheetsObj.teams) || SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.TEAMS);
    statuses = teamsSheet && teamsSheet.getLastRow() > 1
      ? teamsSheet.getRange(2, 9, teamsSheet.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]).toUpperCase(); })
      : [];
  }
  const approved = statuses.filter(function (s) { return s === 'APPROVED'; }).length;
  const waiting = statuses.filter(function (s) { return s === 'UNDER_REVIEW' || s === 'PENDING'; }).length;

  return {
    limit: limit,
    approvedCount: approved,
    registeredCount: approved + waiting,
    isFull: approved >= limit,
    remainingSlots: Math.max(0, limit - approved),
  };
}

/** Why a new registration can't be accepted right now, or null if it can. */
function registrationBlockedReason(sheets) {
  const settings = readSharedTournament().settings;
  const deadline = settings.registrationDeadline ? new Date(settings.registrationDeadline).getTime() : NaN;
  if (settings.siteShutdown === true || settings.registrationOpen === false || (!isNaN(deadline) && Date.now() >= deadline)) {
    return { success: false, errorCode: 'REGISTRATION_CLOSED', message: 'Registration is closed.' };
  }
  const capacity = checkTournamentCapacity(sheets);
  if (capacity.isFull) {
    return {
      success: false,
      errorCode: 'TOURNAMENT_FULL',
      message: `Registration is closed. All ${capacity.limit} teams have been approved.`,
    };
  }
  return null;
}

/**
 * Check for Duplicate Team Name or Captain Email.
 * Teams that were rejected or disqualified don't count, so they can register again.
 */
function checkDuplicateTeam(teamsSheet, teamName, captainEmail) {
  if (teamsSheet.getLastRow() <= 1) return false;

  const inactive = {};
  (readSharedTournament().teams || []).forEach(function (t) {
    if (t && (t.status === 'REJECTED' || t.status === 'DISQUALIFIED')) inactive[String(t.registrationId)] = true;
  });

  const data = teamsSheet.getRange(2, 1, teamsSheet.getLastRow() - 1, 6).getValues();
  const lowerTeam = teamName.toLowerCase().trim();
  const lowerEmail = captainEmail.toLowerCase().trim();

  for (let i = 0; i < data.length; i++) {
    if (inactive[String(data[i][0]).trim()]) continue;
    const existingTeam = String(data[i][1]).toLowerCase().trim();
    const existingEmail = String(data[i][5]).toLowerCase().trim();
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
    settingsSheet.appendRow(['TEAM_LIMIT', '16', 'Maximum approved squads (the admin portal setting is used first)']);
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


function sendCaptainUnderReviewEmail(info) {
  const subject = `Whispers of War — Registration received [${info.regId}]`;
  const html = underReviewEmail(info);
  sendEmailSafe(info.captainEmail, subject, '', {
    htmlBody: html,
    name: CONFIG.ORGANIZER_NAME,
    replyTo: CONFIG.ADMIN_EMAIL,
  });
}

function sendCaptainApprovalEmail(info) {
  const subject = `Whispers of War — Registration approved [${info.regId}]`;
  const html = approvedEmail(info);
  sendEmailSafe(info.captainEmail, subject, '', {
    htmlBody: html,
    name: CONFIG.ORGANIZER_NAME,
    replyTo: CONFIG.ADMIN_EMAIL,
  });
}

function sendCaptainRejectionEmail(info) {
  const subject = `Whispers of War — Registration Notice [${info.regId}]`;
  const html = rejectedEmail(info);
  sendEmailSafe(info.captainEmail, subject, '', {
    htmlBody: html,
    name: CONFIG.ORGANIZER_NAME,
    replyTo: CONFIG.ADMIN_EMAIL,
  });
}

// Emoji and other characters Gmail's script service turns into "??"
const EMAIL_EMOJI = /(?:[\u{10000}-\u{10FFFF}\u2600-\u27BF]\uFE0F?\u200D?)+/gu;

/** Plain, readable subject line: no emoji, fancy-font letters turned into normal ones. */
function cleanEmailSubject(subject) {
  const clean = String(subject || '')
    .normalize('NFKC')
    .replace(EMAIL_EMOJI, ' ')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  return clean || 'Whispers of War';
}

/** Keeps emoji in the email body working by writing them as HTML codes. */
function encodeHtmlEmoji(html) {
  return String(html || '').replace(/[\u{10000}-\u{10FFFF}]/gu, function (ch) { return '&#' + ch.codePointAt(0) + ';'; });
}

/** Readable text version of an HTML email. Emails with no text version are more likely to be marked as spam. */
function htmlToPlainText(html) {
  return String(html || '')
    .replace(/<(head|style|title)[\s\S]*?<\/\1>/gi, '')
    .replace(/<a [^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '$2: $1')
    .replace(/<br\s*\/?>|<\/(p|div|tr|table)>/gi, '\n')
    .replace(/<\/td>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#8599;/g, '')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Universal safe email sender with GmailApp primary & MailApp fallback
 */
function sendEmailSafe(to, subject, body, options) {
  if (!to || !isValidEmail(to)) {
    throw new Error('Invalid or missing recipient email address: ' + to);
  }
  subject = cleanEmailSubject(subject);
  body = String(body || '').trim() || htmlToPlainText(options && options.htmlBody);
  body = body.replace(EMAIL_EMOJI, '');
  const opts = {
    name: (options && options.name) || CONFIG.ORGANIZER_NAME,
    replyTo: (options && options.replyTo) || CONFIG.ADMIN_EMAIL,
  };
  if (options && options.htmlBody) {
    opts.htmlBody = encodeHtmlEmoji(options.htmlBody);
    // Attach the Whispers of War logos referenced as cid:wow-mark / cid:wow-wordmark
    const inlineImages = buildInlineImages(options.htmlBody);
    if (Object.keys(inlineImages).length) opts.inlineImages = inlineImages;
  }

  try {
    GmailApp.sendEmail(to, subject, body || '', opts);
  } catch (gmailErr) {
    // Fallback to MailApp if GmailApp scope is restricted
    try {
      MailApp.sendEmail({
        to: to,
        subject: subject,
        body: body || '',
        htmlBody: opts.htmlBody,
        inlineImages: opts.inlineImages,
        name: opts.name,
        replyTo: opts.replyTo,
      });
    } catch (mailErr) {
      throw new Error('All Google email dispatch providers failed. GmailApp: ' + gmailErr.message + '; MailApp: ' + mailErr.message);
    }
  }
}


/**
 * Updates a registration's status and group in Google Sheets
 */
function updateRegistrationInSheet(regId, status, group) {
  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const teamsSheet = ss.getSheetByName(CONFIG.SHEETS.TEAMS);
    if (!teamsSheet) return false;

    const data = teamsSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === String(regId).trim()) {
        const row = i + 1;
        if (status) {
          teamsSheet.getRange(row, 9).setValue(status); // Column I: Status
        }
        if (group) {
          teamsSheet.getRange(row, 10).setValue(group); // Column J: Group
        }
        teamsSheet.getRange(row, 12).setValue(new Date().toISOString()); // Column L: Updated At
        return true;
      }
    }
    return false;
  } catch (e) {
    console.error('Failed to update sheet row:', e);
    return false;
  }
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
