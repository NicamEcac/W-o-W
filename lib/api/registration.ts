/**
 * Whispers of War — Registration API Service
 * Communicates with Google Apps Script Web App without exposing credentials.
 */

import { RegistrationFormData, RegistrationPlayerInput, RegistrationResult, TournamentCapacity } from '@/types';
import { TOURNAMENT_CONFIG } from '@/lib/tournament';
import {
  generateRegistrationReceivedEmail,
  generateAdminAlertEmail,
  recordOutboxEmail,
  dispatchEmailNotification,
} from '@/lib/email';
import { safeSetItem, safeGetItem } from '@/lib/storage/quotaManager';

// Read from client-side environment variables safely
const metaEnv = (import.meta as unknown as { env?: Record<string, string> }).env;
const APPS_SCRIPT_URL =
  metaEnv?.VITE_GOOGLE_APPS_SCRIPT_URL ||
  (typeof process !== 'undefined' ? process.env?.NEXT_PUBLIC_GOOGLE_APPS_SCRIPT_URL : '') ||
  '';

const LOCAL_STORAGE_REG_KEY = 'wow_registered_teams';

/**
 * Image compressor utility:
 * Converts file to base64 and compresses to optimize upload speeds and avoid payload limits.
 */
export async function processAndCompressImage(
  file: File,
  maxDimension = 1000,
  quality = 0.8
): Promise<{ base64: string; fileName: string; mimeType: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to parse image file.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return resolve({
            base64: reader.result as string,
            fileName: file.name,
            mimeType: file.type || 'image/png',
            previewUrl: reader.result as string,
          });
        }

        ctx.drawImage(img, 0, 0, width, height);
        // Use JPEG compression if not PNG with transparency
        const isPng = file.type === 'image/png';
        const mimeType = isPng ? 'image/png' : 'image/jpeg';
        const compressedBase64 = canvas.toDataURL(mimeType, quality);

        resolve({
          base64: compressedBase64,
          fileName: file.name,
          mimeType: mimeType,
          previewUrl: compressedBase64,
        });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Check current tournament capacity and registered teams dynamically from admin settings
 */
export async function getTournamentCapacity(): Promise<TournamentCapacity> {
  // Dynamically resolve team limit and registration status from Admin Settings if set
  let dynamicLimit = TOURNAMENT_CONFIG.formatConfig.teamsCount || 16;
  let dynamicOpen = true;

  try {
    const rawSettings =
      localStorage.getItem('wow_tournament_settings_v1') ||
      localStorage.getItem('wow_admin_settings');
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      if (parsed.teamLimit) dynamicLimit = Number(parsed.teamLimit);
      if (parsed.registrationOpen !== undefined) dynamicOpen = Boolean(parsed.registrationOpen);
    }
  } catch {
    // Ignore fallback
  }

  // Check local registrations count:
  // Approved teams count towards tournament slots (16 teams).
  // Any number of teams can register; the admins choose which ones to approve.
  let approvedCount = 0;
  let totalSubmissions = 0;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_REG_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        approvedCount = list.filter((t: { status?: string }) => t.status === 'APPROVED').length;
        totalSubmissions = list.filter((t: { status?: string }) => t.status !== 'REJECTED' && t.status !== 'DISQUALIFIED').length;
      }
    }
  } catch {
    approvedCount = 0;
    totalSubmissions = 0;
  }

  // Registration closes once 16 teams are APPROVED (or if explicitly closed by admin)
  // Submissions beyond 16 are allowed until 16 teams are approved
  const isApprovedFull = approvedCount >= dynamicLimit;
  const isFull = !dynamicOpen || isApprovedFull;
  return {
    limit: dynamicLimit,
    approvedCount,
    registeredCount: totalSubmissions,
    totalSubmissionsCount: totalSubmissions,
    isFull,
    remainingSlots: Math.max(0, dynamicLimit - approvedCount),
  };
}

/** The 5 main players plus only the substitutes that were actually filled in. */
export function filledRoster(players: RegistrationPlayerInput[]): RegistrationPlayerInput[] {
  return players.filter((p, i) => i < 5 || Boolean(p.realName?.trim() || p.ign?.trim() || p.mlbbId?.trim()));
}

/**
 * Submit Team Registration with robust stability & automatic email notifications
 */
export async function submitTeamRegistration(
  formData: RegistrationFormData
): Promise<RegistrationResult> {
  // 1. Client-Side Defensive Pre-Checks
  if (!formData.teamName?.trim()) {
    return { success: false, errorCode: 'MISSING_TEAM_NAME', message: 'Team Name is required.' };
  }
  if (!formData.captainName?.trim()) {
    return { success: false, errorCode: 'MISSING_CAPTAIN_NAME', message: 'Captain Real Name is required.' };
  }
  if (!formData.captainEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.captainEmail.trim())) {
    return { success: false, errorCode: 'INVALID_CAPTAIN_EMAIL', message: 'A valid Captain Email address is required.' };
  }
  if (!formData.captainPhone?.trim()) {
    return { success: false, errorCode: 'MISSING_CAPTAIN_PHONE', message: 'Captain WhatsApp Phone is required.' };
  }
  if (!formData.captainAltPhone?.trim()) {
    return { success: false, errorCode: 'MISSING_ALT_PHONE', message: 'Captain Alternate Phone is required.' };
  }
  if (!formData.teamLogoBase64) {
    return { success: false, errorCode: 'MISSING_LOGO', message: 'Team Logo is required for tournament broadcasts.' };
  }

  // Main 5 players are mandatory. Substitutes are optional (up to 2).
  if (!formData.players || formData.players.length < 5) {
    return {
      success: false,
      errorCode: 'INVALID_ROSTER_SIZE',
      message: 'The tournament roster requires the 5 starting main players (Captain + 4 Main Starters).',
    };
  }

  // Check super admin settings for whether player photos are required
  let isPhotoRequired = false;
  if (typeof window !== 'undefined') {
    try {
      const rawSettings = localStorage.getItem('wow_tournament_settings_v1');
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings);
        if (parsed.requirePlayerPhotos === true) isPhotoRequired = true;
      }
    } catch {
      // fallback to optional
    }
  }

  // Verify each player & check duplicate MLBB IDs
  const seenMlbbIds = new Set<string>();
  for (let i = 0; i < formData.players.length; i++) {
    const p = formData.players[i];
    const isMain = i < 5;
    const roleLabel = i === 0 ? 'Player 1 (Captain)' : i < 5 ? `Player ${i + 1}` : `Substitute ${i - 4}`;

    if (isMain) {
      if (!p.realName?.trim()) {
        return { success: false, errorCode: 'MISSING_PLAYER_REAL_NAME', message: `${roleLabel} real name is required.` };
      }
      if (!p.ign?.trim()) {
        return { success: false, errorCode: 'MISSING_PLAYER_IGN', message: `${roleLabel} In-Game Name (IGN) is required.` };
      }
      if (!p.mlbbId?.trim()) {
        return { success: false, errorCode: 'MISSING_PLAYER_MLBB_ID', message: `${roleLabel} Mobile Legends ID is required.` };
      }
      if (isPhotoRequired && !p.photoBase64 && !(p as any).photoPreviewUrl) {
        return { success: false, errorCode: 'MISSING_PLAYER_PHOTO', message: `${roleLabel} photo upload is required by tournament admin.` };
      }
    } else {
      // Substitute is optional: only validate if any field is filled
      const hasAnyField = p.realName?.trim() || p.ign?.trim() || p.mlbbId?.trim() || p.photoBase64;
      if (hasAnyField) {
        if (!p.realName?.trim()) {
          return { success: false, errorCode: 'MISSING_PLAYER_REAL_NAME', message: `${roleLabel} real name is required if adding a substitute.` };
        }
        if (!p.ign?.trim()) {
          return { success: false, errorCode: 'MISSING_PLAYER_IGN', message: `${roleLabel} In-Game Name (IGN) is required if adding a substitute.` };
        }
        if (!p.mlbbId?.trim()) {
          return { success: false, errorCode: 'MISSING_PLAYER_MLBB_ID', message: `${roleLabel} Mobile Legends ID is required if adding a substitute.` };
        }
        if (isPhotoRequired && !p.photoBase64 && !(p as any).photoPreviewUrl) {
          return { success: false, errorCode: 'MISSING_PLAYER_PHOTO', message: `${roleLabel} photo upload is required by tournament admin.` };
        }
      }
    }

    if (p.mlbbId?.trim()) {
      const cleanId = p.mlbbId.trim();
      if (seenMlbbIds.has(cleanId)) {
        return {
          success: false,
          errorCode: 'DUPLICATE_MLBB_ID',
          message: `Duplicate MLBB ID detected: ID "${cleanId}" is used by multiple players in your roster. Each player must have a unique account.`,
        };
      }
      seenMlbbIds.add(cleanId);
    }
  }

  // 2. Real Backend Submission via Google Apps Script Web App (if configured)
  if (APPS_SCRIPT_URL && APPS_SCRIPT_URL.trim().startsWith('http')) {
    try {
      const payload = {
        action: 'register',
        teamName: formData.teamName.trim(),
        clanName: formData.clanName?.trim() || '',
        teamLogoBase64: formData.teamLogoBase64,
        teamLogoFileName: formData.teamLogoFileName || `${formData.teamName}_logo.png`,
        teamLogoMimeType: formData.teamLogoMimeType || 'image/png',
        captainName: formData.captainName.trim(),
        captainEmail: formData.captainEmail.trim(),
        captainPhone: formData.captainPhone.trim(),
        captainAltPhone: formData.captainAltPhone.trim(),
        players: filledRoster(formData.players).map((p, idx) => ({
          role: idx === 0 ? 'CAPTAIN' : idx < 5 ? 'MEMBER' : 'SUBSTITUTE',
          lane: p.lane || (idx < 5 ? 'Mid Lane' : 'Substitute'),
          realName: p.realName.trim(),
          ign: p.ign.trim(),
          mlbbId: p.mlbbId.trim(),
          photoBase64: p.photoBase64 || '',
          photoFileName: p.photoFileName || '',
          photoMimeType: p.photoMimeType || '',
        })),
      };

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 120000);

      const response = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const json: RegistrationResult = await response.json();
        if (json.success) {
          const actualRegId = json.registrationId || 'WOW-' + Date.now();
          const submittedAt = new Date().toISOString();

          // Sync into local tournament registrations store so Admin Panel sees it immediately
          try {
            let existingList: any[] = [];
            const raw = localStorage.getItem(LOCAL_STORAGE_REG_KEY);
            if (raw) {
              try {
                existingList = JSON.parse(raw);
              } catch {
                existingList = [];
              }
            }
            const appScriptRecord = {
              registrationId: actualRegId,
              teamName: formData.teamName.trim(),
              clanName: formData.clanName?.trim() || '',
              logoUrl: formData.teamLogoBase64 || '',
              teamLogoBase64: formData.teamLogoBase64 || '',
              captainName: formData.captainName.trim(),
              captainEmail: formData.captainEmail.trim(),
              captainPhone: formData.captainPhone.trim(),
              captainAltPhone: formData.captainAltPhone.trim(),
              status: 'UNDER_REVIEW',
              submittedAt,
              registrationTime: new Date().toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }),
              players: filledRoster(formData.players).map((p, idx) => ({
                role: idx === 0 ? 'CAPTAIN' : idx < 5 ? 'MEMBER' : 'SUBSTITUTE',
                lane: p.lane || (idx === 0 ? 'Gold Lane' : idx === 1 ? 'EXP Lane' : idx === 2 ? 'Mid Lane' : idx === 3 ? 'Roamer' : idx === 4 ? 'Jungler' : 'Substitute'),
                realName: p.realName.trim(),
                ign: p.ign.trim(),
                mlbbId: p.mlbbId.trim(),
              })),
            };

            const existingIndex = existingList.findIndex(
              (r) => r.registrationId === actualRegId ||
                     (r.teamName && r.teamName.toLowerCase() === formData.teamName.trim().toLowerCase() &&
                      r.captainEmail && r.captainEmail.toLowerCase() === formData.captainEmail.trim().toLowerCase())
            );

            if (existingIndex !== -1) {
              existingList[existingIndex] = { ...existingList[existingIndex], ...appScriptRecord };
            } else {
              existingList.push(appScriptRecord);
            }

            safeSetItem(LOCAL_STORAGE_REG_KEY, JSON.stringify(existingList));

            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('wow_registrations_updated'));
              window.dispatchEvent(new CustomEvent('wow_admin_state_changed'));
              window.dispatchEvent(new CustomEvent('wow_admin_state_change'));
              window.dispatchEvent(new Event('storage'));
            }
          } catch (storageErr) {
            console.warn('Sync to local admin store warning:', storageErr);
          }

          // Record successfully dispatched emails from Apps Script to the Admin Outbox
          const emailData = generateRegistrationReceivedEmail({
            captainName: formData.captainName.trim(),
            captainEmail: formData.captainEmail.trim(),
            teamName: formData.teamName.trim(),
            registrationId: actualRegId,
          });

          // 1. Captain Under Review Confirmation
          recordOutboxEmail({
            to: formData.captainEmail.trim(),
            subject: emailData.subject,
            type: 'SUBMISSION_RECEIVED',
            teamName: formData.teamName.trim(),
            registrationId: actualRegId,
            htmlContent: emailData.htmlContent,
            status: 'SENT',
          });

          // 2. Admin Alert Record
          const adminNotice = generateAdminAlertEmail({
            subject: `New Whispers of War Registration — ${formData.teamName.trim()}`,
            title: 'NEW SQUAD REGISTRATION SUBMITTED',
            lines: [
              `Registration ID: ${actualRegId}`,
              `Team Name: ${formData.teamName.trim()}`,
              `Captain: ${formData.captainName.trim()} (${formData.captainEmail.trim()})`,
              `Captain Phone: ${formData.captainPhone.trim()}`,
              `Roster Size: ${formData.players.length} Players`,
              `Status: UNDER REVIEW (Dispatched via Apps Script)`,
            ],
          });
          recordOutboxEmail({
            to: adminNotice.to,
            subject: adminNotice.subject,
            type: 'ANNOUNCEMENT',
            teamName: formData.teamName.trim(),
            registrationId: actualRegId,
            htmlContent: adminNotice.htmlContent,
            status: 'SENT',
          });

          return json;
        }
        // The backend refused the team (closed, full, duplicate...): show the real reason
        return { ...json, success: false, message: json.message || 'Registration was not accepted. Please try again.' };
      }
      throw new Error('Backend HTTP ' + response.status);
    } catch (networkErr: unknown) {
      // Never report success unless the backend has saved the team
      console.warn('Registration could not be confirmed:', networkErr);
      return {
        success: false,
        errorCode: 'NETWORK_ERROR',
        message:
          'We could not confirm your registration. Check your email for a confirmation first. If there is none after a few minutes, press submit again.',
      };
    }
  }

  // 3. No backend configured (local development only): keep the registration in this browser
  await new Promise((resolve) => setTimeout(resolve, 600));

  // Read existing mock registrations from localStorage
  let registeredList: any[] = [];
  try {
    const existing = localStorage.getItem(LOCAL_STORAGE_REG_KEY);
    if (existing) registeredList = JSON.parse(existing);
  } catch {
    registeredList = [];
  }

  // Dynamic settings check
  let teamLimit = TOURNAMENT_CONFIG.formatConfig.teamsCount || 16;
  let isRegistrationOpen = true;
  try {
    const rawSettings =
      localStorage.getItem('wow_tournament_settings_v1') ||
      localStorage.getItem('wow_admin_settings');
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      if (parsed.teamLimit) teamLimit = Number(parsed.teamLimit);
      if (parsed.registrationOpen !== undefined) isRegistrationOpen = Boolean(parsed.registrationOpen);
    }
  } catch {
    // Ignore fallback
  }

  if (!isRegistrationOpen) {
    return {
      success: false,
      errorCode: 'REGISTRATION_CLOSED',
      message: 'Registration Closed — Maximum Teams Reached',
    };
  }

  const approvedCountInStore = registeredList.filter((item) => item.status === 'APPROVED').length;
  // Registration is closed once 16 teams are APPROVED. Submissions beyond 16 are accepted if fewer than 16 are approved.
  if (approvedCountInStore >= teamLimit) {
    return {
      success: false,
      errorCode: 'TOURNAMENT_FULL',
      message: `Registration Closed — All ${teamLimit} tournament slots have been filled.`,
    };
  }

  // Check duplicate team name or email in local preview (excluding rejected and disqualified registrations)
  const duplicate = registeredList.find(
    (item) =>
      item.status !== 'REJECTED' &&
      item.status !== 'DISQUALIFIED' &&
      (item.teamName?.toLowerCase() === formData.teamName.trim().toLowerCase() ||
        item.captainEmail?.toLowerCase() === formData.captainEmail.trim().toLowerCase())
  );
  if (duplicate) {
    return {
      success: false,
      errorCode: 'DUPLICATE_REGISTRATION',
      message: 'A registration with this Team Name or Captain Email already exists in the system.',
    };
  }

  // Check duplicate MLBB ID across previously registered teams (excluding rejected and disqualified teams)
  const incomingIds = new Set(filledRoster(formData.players).map((p) => p.mlbbId.trim().toLowerCase()));
  for (const existingTeam of registeredList) {
    if (existingTeam.status === 'REJECTED' || existingTeam.status === 'DISQUALIFIED') continue;
    if (existingTeam.players && Array.isArray(existingTeam.players)) {
      for (const p of existingTeam.players) {
        if (p.mlbbId && incomingIds.has(p.mlbbId.trim().toLowerCase())) {
          return {
            success: false,
            errorCode: 'DUPLICATE_MLBB_ID',
            message: `Mobile Legends ID "${p.mlbbId}" is already registered under squad "${existingTeam.teamName}". Players cannot be registered on multiple rosters.`,
          };
        }
      }
    }
  }

  // Generate ID: WOW-2026-001 ensuring true uniqueness
  const currentYear = new Date().getFullYear();
  let nextSeq = registeredList.length + 1;
  let candidateId = `WOW-${currentYear}-${String(nextSeq).padStart(3, '0')}`;
  while (registeredList.some((r) => r.registrationId === candidateId)) {
    nextSeq++;
    candidateId = `WOW-${currentYear}-${String(nextSeq).padStart(3, '0')}`;
  }
  const registrationId = candidateId;
  const submittedAt = new Date().toISOString();

  // Save to local storage with full logo & lane roles
  const record = {
    registrationId,
    teamName: formData.teamName.trim(),
    clanName: formData.clanName?.trim() || '',
    logoUrl: formData.teamLogoBase64 || '',
    teamLogoBase64: formData.teamLogoBase64 || '',
    captainName: formData.captainName.trim(),
    captainEmail: formData.captainEmail.trim(),
    captainPhone: formData.captainPhone.trim(),
    captainAltPhone: formData.captainAltPhone.trim(),
    status: 'UNDER_REVIEW',
    submittedAt,
    registrationTime: new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    players: filledRoster(formData.players).map((p, idx) => ({
      role: idx === 0 ? 'CAPTAIN' : idx < 5 ? 'MEMBER' : 'SUBSTITUTE',
      lane: p.lane || (idx === 0 ? 'Gold Lane' : idx === 1 ? 'EXP Lane' : idx === 2 ? 'Mid Lane' : idx === 3 ? 'Roamer' : idx === 4 ? 'Jungler' : 'Substitute'),
      realName: p.realName.trim(),
      ign: p.ign.trim(),
      mlbbId: p.mlbbId.trim(),
    })),
  };

  const existingTeamIndex = registeredList.findIndex(
    (r) => r.registrationId === registrationId ||
           (r.teamName && r.teamName.toLowerCase() === formData.teamName.trim().toLowerCase() &&
            r.captainEmail && r.captainEmail.toLowerCase() === formData.captainEmail.trim().toLowerCase())
  );

  if (existingTeamIndex !== -1) {
    registeredList[existingTeamIndex] = record;
  } else {
    registeredList.push(record);
  }

  try {
    safeSetItem(LOCAL_STORAGE_REG_KEY, JSON.stringify(registeredList));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('wow_registrations_updated'));
      window.dispatchEvent(new CustomEvent('wow_admin_state_changed'));
      window.dispatchEvent(new CustomEvent('wow_admin_state_change'));
      window.dispatchEvent(new Event('storage'));
    }
  } catch (storageErr) {
    console.warn('Storage save notice:', storageErr);
  }

  // 1. Dispatch Registration Received Email notification to Captain
  const captainEmailAddress = formData.captainEmail.trim();
  const emailNotice = generateRegistrationReceivedEmail({
    captainName: formData.captainName.trim(),
    captainEmail: captainEmailAddress,
    teamName: formData.teamName.trim(),
    registrationId,
  });
  dispatchEmailNotification({
    to: captainEmailAddress,
    subject: emailNotice.subject,
    htmlContent: emailNotice.htmlContent,
    textContent: emailNotice.textContent,
    type: 'RECEIVED',
    teamName: formData.teamName.trim(),
    registrationId,
    eventId: `REGISTRATION_RECEIVED:${registrationId}:${captainEmailAddress}`,
  });

  // 2. Dispatch New Registration Notification to Admin
  const adminAlert = generateAdminAlertEmail({
    subject: `New Whispers of War Registration — ${formData.teamName.trim()}`,
    title: 'NEW SQUAD REGISTRATION SUBMITTED',
    lines: [
      `Registration ID: ${registrationId}`,
      `Team Name: ${formData.teamName.trim()}`,
      `Captain: ${formData.captainName.trim()} (${captainEmailAddress})`,
      `Captain Phone: ${formData.captainPhone.trim()}`,
      `Roster Count: ${formData.players.length} Players`,
      `Submission Time: ${submittedAt}`,
      `Status: UNDER REVIEW (Stored in Tournament Database)`,
    ],
  });
  dispatchEmailNotification({
    to: adminAlert.to,
    subject: adminAlert.subject,
    htmlContent: adminAlert.htmlContent,
    textContent: adminAlert.textContent,
    type: 'ADMIN_ALERT',
    teamName: formData.teamName.trim(),
    registrationId,
    eventId: `REGISTRATION_ADMIN:${registrationId}`,
  });

  return {
    success: true,
    registrationId,
    status: 'UNDER_REVIEW',
    submittedAt,
    message: 'Your registration has been submitted successfully and is currently under review.',
  };
}

/**
 * Helper to check if Apps Script URL is configured
 */
export function isAppsScriptConfigured(): boolean {
  return Boolean(APPS_SCRIPT_URL && APPS_SCRIPT_URL.trim().startsWith('http'));
}
