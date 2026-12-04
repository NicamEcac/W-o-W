/**
 * Whispers of War — Registration API Service
 * Communicates with Google Apps Script Web App without exposing credentials.
 */

import { RegistrationFormData, RegistrationResult, TournamentCapacity } from '@/types';
import { TOURNAMENT_CONFIG } from '@/lib/tournament';

// Read from client-side environment variables safely, with production Web App default
const metaEnv = (import.meta as unknown as { env?: Record<string, string> }).env;
const APPS_SCRIPT_URL =
  metaEnv?.VITE_GOOGLE_APPS_SCRIPT_URL ||
  (typeof process !== 'undefined' ? process.env?.NEXT_PUBLIC_GOOGLE_APPS_SCRIPT_URL : '') ||
  'https://script.google.com/macros/s/AKfycbyBNKUGMZK2EEzuphOJE74ntBlkkCTiFxl0AOvwvq10luO6GpAvsu5yakDjMdTjAx8u/exec';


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
    const rawSettings = localStorage.getItem('wow_admin_settings');
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      if (parsed.teamLimit) dynamicLimit = Number(parsed.teamLimit);
      if (parsed.registrationOpen !== undefined) dynamicOpen = Boolean(parsed.registrationOpen);
    }
  } catch {
    // Ignore fallback
  }

  // Check local registrations count
  let localCount = 0;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_REG_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) localCount = list.length;
    }
  } catch {
    localCount = 0;
  }

  const isFull = !dynamicOpen || localCount >= dynamicLimit;
  return {
    limit: dynamicLimit,
    registeredCount: localCount,
    isFull,
    remainingSlots: dynamicOpen ? Math.max(0, dynamicLimit - localCount) : 0,
  };
}

/**
 * Submit Team Registration to Google Apps Script Web App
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

  // Exactly 7 players required (5 main + 2 subs)
  if (!formData.players || formData.players.length !== 7) {
    return {
      success: false,
      errorCode: 'INVALID_ROSTER_SIZE',
      message: 'The tournament roster requires exactly 5 main players and 2 substitutes.',
    };
  }

  // Verify each player & check duplicate MLBB IDs
  const seenMlbbIds = new Set<string>();
  for (let i = 0; i < formData.players.length; i++) {
    const p = formData.players[i];
    const roleLabel = i === 0 ? 'Player 1 (Captain)' : i < 5 ? `Player ${i + 1}` : `Substitute ${i - 4}`;

    if (!p.realName?.trim()) {
      return { success: false, errorCode: 'MISSING_PLAYER_REAL_NAME', message: `${roleLabel} real name is required.` };
    }
    if (!p.ign?.trim()) {
      return { success: false, errorCode: 'MISSING_PLAYER_IGN', message: `${roleLabel} In-Game Name (IGN) is required.` };
    }
    if (!p.mlbbId?.trim()) {
      return { success: false, errorCode: 'MISSING_PLAYER_MLBB_ID', message: `${roleLabel} Mobile Legends ID is required.` };
    }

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

  // 2. Real Backend Submission via Google Apps Script Web App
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
        players: formData.players.map((p, idx) => ({
          role: idx === 0 ? 'CAPTAIN' : idx < 5 ? 'MEMBER' : 'SUBSTITUTE',
          realName: p.realName.trim(),
          ign: p.ign.trim(),
          mlbbId: p.mlbbId.trim(),
          photoBase64: p.photoBase64 || '',
          photoFileName: p.photoFileName || '',
          photoMimeType: p.photoMimeType || '',
        })),
      };

      const controller = new AbortController();
      // 35s timeout to allow Drive image upload and Sheets append in Apps Script
      const timeoutId = setTimeout(() => controller.abort(), 35000);

      // Using text/plain prevents CORS preflight issues on Google Apps Script Web Apps
      const response = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Server returned HTTP status ${response.status}`);
      }

      const json: RegistrationResult = await response.json();
      if (!json.success) {
        return {
          success: false,
          errorCode: json.errorCode || 'BACKEND_ERROR',
          message: json.message || 'The registration was rejected by the tournament server.',
        };
      }

      return json;
    } catch (networkErr: unknown) {
      const err = networkErr as Error;
      console.error('Google Apps Script request error:', err);
      // Return structured friendly error without crashing
      return {
        success: false,
        errorCode: 'NETWORK_OR_SERVER_ERROR',
        message:
          'Unable to reach the tournament registration server. Please check your internet connection or try again in a few moments.',
      };
    }
  }

  // 3. Simulated Mock Mode (When VITE_GOOGLE_APPS_SCRIPT_URL is not configured yet in local/preview)
  // This guarantees the frontend NEVER crashes and allows full testing with realistic behavior!
  await new Promise((resolve) => setTimeout(resolve, 1400)); // Realistic network latency simulation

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
    const rawSettings = localStorage.getItem('wow_admin_settings');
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
      message: 'Tournament registration has been officially closed by tournament administration.',
    };
  }

  if (registeredList.length >= teamLimit) {
    return {
      success: false,
      errorCode: 'TOURNAMENT_FULL',
      message: `Tournament capacity has been reached (${teamLimit} teams registered). Registration is now closed.`,
    };
  }

  // Check duplicate team name or email in local preview
  const duplicate = registeredList.find(
    (item) =>
      item.teamName.toLowerCase() === formData.teamName.toLowerCase() ||
      item.captainEmail.toLowerCase() === formData.captainEmail.toLowerCase()
  );
  if (duplicate) {
    return {
      success: false,
      errorCode: 'DUPLICATE_REGISTRATION',
      message: 'A registration with this Team Name or Captain Email already exists in the system.',
    };
  }

  // Check duplicate MLBB ID across previously registered teams
  const incomingIds = new Set(formData.players.map((p) => p.mlbbId.trim().toLowerCase()));
  for (const existingTeam of registeredList) {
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

  // Generate ID: WOW-2026-001
  const currentYear = new Date().getFullYear();
  const nextSeq = registeredList.length + 1;
  const registrationId = `WOW-${currentYear}-${String(nextSeq).padStart(3, '0')}`;
  const submittedAt = new Date().toISOString();

  // Save to local storage
  const record = {
    registrationId,
    teamName: formData.teamName,
    clanName: formData.clanName || '',
    captainName: formData.captainName,
    captainEmail: formData.captainEmail,
    captainPhone: formData.captainPhone,
    captainAltPhone: formData.captainAltPhone,
    status: 'UNDER_REVIEW',
    submittedAt,
    players: formData.players.map((p, idx) => ({
      role: idx === 0 ? 'CAPTAIN' : idx < 5 ? 'MEMBER' : 'SUBSTITUTE',
      realName: p.realName,
      ign: p.ign,
      mlbbId: p.mlbbId,
    })),
  };
  registeredList.push(record);
  try {
    localStorage.setItem(LOCAL_STORAGE_REG_KEY, JSON.stringify(registeredList));
  } catch (storageErr) {
    console.warn('LocalStorage save notice:', storageErr);
  }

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
