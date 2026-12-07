/**
 * WHISPERS OF WAR — ADMIN UNIFIED DATA STORE & RBAC DISPATCHER (Part 6)
 * Coordinates registrations, match results, tournament settings, homepage CMS,
 * audit logging, and email dispatch with atomic consistency.
 */

import { useState, useEffect, useCallback } from 'react';
import {
  AdminUser,
  AdminRole,
  AdminSession,
  RegisteredTeamRecord,
  TournamentSettings,
  HomepageContent,
  AuditLogEntry,
  EmailLogEntry,
  EmailStatus,
  RejectionReasonOption,
} from '@/types/admin';
import { TournamentMatch } from '@/types';
import { hasPermission } from '@/lib/auth';
import { remoteAdminLogin, remoteAdminLogout, onAdminLoggedIn } from '@/lib/sync';
import {
  generateApprovalEmail,
  generateRejectionEmail,
  generateMatchScheduledEmail,
  generateWinnerEmail,
  generateLoserEmail,
  generateAnnouncementEmail,
  generateAdminAlertEmail,
  generateGroupAssignmentEmail,
  generateDisqualificationEmail,
  dispatchEmailNotification,
  sendTournamentEmail,
  retryEmailNotification,
  testTournamentEmailService,
} from '@/lib/email';
import { DUMMY_TEAMS_15, seed15DummyTeamsToDatabase, LS_DB_VERSION_KEY } from '@/lib/tournament/dummyTeams';
import { getStoredMatches, saveStoredMatches, formatMatchDateDisplay, getRegisteredTournamentTeams } from '@/lib/tournament/store';
import { calculateGroupStandings, calculateOverallStandings, calculateMatchPoints, generateKnockoutPairings } from '@/lib/tournament/scoring';
import { OFFICIAL_TEAMS } from '@/lib/tournament/scheduleData';
import {
  updateBracketWithMatchResult,
  getStoredBracketMatches,
  saveStoredBracketMatches,
  getComputedBracketMatches,
  getActiveBracketSeeds,
} from '@/lib/tournament/bracketStore';
import {
  createDefaultBracketMatches,
  computeDoubleEliminationBracket,
} from '@/lib/tournament/bracketEngine';
import { BracketTeamSlot } from '@/types/bracket';
import { safeSetItem, safeGetItem } from '@/lib/storage/quotaManager';


export interface CreateMatchParams {
  stage: 'GROUP_STAGE' | 'KNOCKOUT_STAGE' | 'DOUBLE_ELIMINATION' | 'FINAL_FOUR' | 'GRAND_FINALS';
  stageLabel?: string;
  group?: 'A' | 'B' | 'C' | 'D';
  date?: string;
  time?: string;
  format?: 'BO1' | 'BO3' | 'BO5';
  status?: 'UPCOMING' | 'LIVE' | 'COMPLETED' | 'WALKOVER';
  teamA: {
    id: string;
    name: string;
    tag?: string;
    initials?: string;
    logoUrl?: string;
  };
  teamB: {
    id: string;
    name: string;
    tag?: string;
    initials?: string;
    logoUrl?: string;
  };
  notes?: string;
  streamUrl?: string;
}

// LocalStorage Persistence Keys
const LS_ADMIN_SESSION_KEY = 'wow_admin_session_v1';
const LS_SETTINGS_KEY = 'wow_tournament_settings_v1';
const LS_HOMEPAGE_KEY = 'wow_homepage_content_v1';
const LS_REGISTRATIONS_KEY = 'wow_registered_teams';
const LS_AUDIT_LOGS_KEY = 'wow_audit_logs_v1';
const LS_EMAIL_OUTBOX_KEY = 'wow_email_outbox_v1';

// Initial Defaults
export const DEFAULT_SETTINGS: TournamentSettings = {
  tournamentName: 'Whispers of War',
  tournamentDate: '2026-10-20T18:00:00+05:30',
  registrationOpen: true,
  teamLimit: 16,
  homepageAnnouncement: 'Whispers of War 2026 registrations are live! Official draft protocol strictly enforced.',
  contactEmail: 'infinitylanka.lk@gmail.com',
  defaultMatchDuration: '18:00',
  requirePlayerPhotos: false,
};

export const DEFAULT_HOMEPAGE: HomepageContent = {
  heroTitle: 'WHISPERS OF WAR',
  heroSubtitle: 'THE APEX MOBILE LEGENDS: BANG BANG CHAMPIONSHIP',
  announcement: 'OFFICIAL TOURNAMENT SANCTIONED BY INFINITY LK ESPORTS • SRI LANKA',
  countdownDate: '2026-10-20T18:00:00+05:30',
  registrationStatusText: 'OFFICIAL REGISTRATION PORTAL LIVE',
  featuredMessage: '16 elite squads will clash across 4 GSL groups and a double elimination final four bracket for national glory.',
};

// Clean production datasets: Start empty for real tournament use
export const INITIAL_REGISTRATIONS: RegisteredTeamRecord[] = [];
export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [];

// Helper to safely read from localStorage
function readFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = safeGetItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (e) {
    console.warn(`Error reading ${key} from storage:`, e);
    return fallback;
  }
}

// Helper to write to localStorage
function writeToStorage<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    safeSetItem(key, JSON.stringify(data));
  } catch (e) {
    console.warn(`Warning writing ${key} to storage:`, e);
  }
}

// Custom event for cross-component reactive updates
const ADMIN_STATE_CHANGE_EVENT = 'wow_admin_state_changed';
const notifyAdminStateChange = () => {
  if (typeof window !== 'undefined') {
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent(ADMIN_STATE_CHANGE_EVENT));
    }, 0);
  }
};

/**
 * Audit log recorder
 */
export function recordAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): AuditLogEntry {
  const currentLogs = readFromStorage<AuditLogEntry[]>(LS_AUDIT_LOGS_KEY, INITIAL_AUDIT_LOGS);
  const newEntry: AuditLogEntry = {
    ...entry,
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
  };
  const updatedLogs = [newEntry, ...currentLogs].slice(0, 50);
  writeToStorage(LS_AUDIT_LOGS_KEY, updatedLogs);
  notifyAdminStateChange();
  return newEntry;
}

/**
 * Record sent email in outbox
 */
export function recordEmailLog(entry: Omit<EmailLogEntry, 'id' | 'sentAt'>): EmailLogEntry {
  const currentOutbox = readFromStorage<EmailLogEntry[]>(LS_EMAIL_OUTBOX_KEY, []);
  const newEmail: EmailLogEntry = {
    ...entry,
    id: `mail-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    sentAt: new Date().toISOString(),
  };
  const updated = [newEmail, ...currentOutbox].slice(0, 30);
  writeToStorage(LS_EMAIL_OUTBOX_KEY, updated);
  notifyAdminStateChange();
  return newEmail;
}

/**
 * Standalone validation for BO3 matches (Requirement 14)
 * Valid series scores are strictly: 2-0, 2-1, 0-2, 1-2.
 */
export function validateBO3Score(scoreA: number, scoreB: number): { valid: boolean; error?: string } {
  const isValid =
    (scoreA === 2 && (scoreB === 0 || scoreB === 1)) ||
    (scoreB === 2 && (scoreA === 0 || scoreA === 1));

  if (!isValid) {
    return {
      valid: false,
      error: `Invalid BO3 series score (${scoreA}-${scoreB}). A Best-of-3 series must conclude at 2-0, 2-1, 0-2, or 1-2. Scores like 3-0, 2-2, or 1-1 are not permitted.`,
    };
  }
  return { valid: true };
}

/**
 * Sanitizes registrations array by deduplicating entries and ensuring globally unique registrationId keys
 */
export function sanitizeRegistrations(stored: unknown): RegisteredTeamRecord[] {
  if (!Array.isArray(stored)) return [];
  const seenIds = new Set<string>();
  const seenTeams = new Set<string>();
  const result: RegisteredTeamRecord[] = [];
  let modified = false;

  for (let i = 0; i < stored.length; i++) {
    const item = stored[i];
    if (!item || typeof item !== 'object') {
      modified = true;
      continue;
    }

    const copy = { ...item } as RegisteredTeamRecord;
    const teamKey = `${(copy.teamName || '').trim().toLowerCase()}::${(copy.captainEmail || '').trim().toLowerCase()}`;

    // If identical team and captain email already processed, keep the approved or latest one
    if (teamKey !== '::' && seenTeams.has(teamKey)) {
      const prevIndex = result.findIndex(
        (r) => `${(r.teamName || '').trim().toLowerCase()}::${(r.captainEmail || '').trim().toLowerCase()}` === teamKey
      );
      if (prevIndex !== -1) {
        if (copy.status === 'APPROVED' && result[prevIndex].status !== 'APPROVED') {
          result[prevIndex] = copy;
        }
      }
      modified = true;
      continue;
    }
    if (teamKey !== '::') seenTeams.add(teamKey);

    let regId = (copy.registrationId || '').trim();
    if (!regId) {
      regId = `WOW-2026-${String(i + 1).padStart(3, '0')}`;
      copy.registrationId = regId;
      modified = true;
    }

    if (seenIds.has(regId)) {
      // Duplicate ID encountered (e.g. WOW-2026-005)! Disambiguate with unique suffix
      let suffix = 2;
      let newId = `${regId}-${suffix}`;
      while (seenIds.has(newId)) {
        suffix++;
        newId = `${regId}-${suffix}`;
      }
      copy.registrationId = newId;
      regId = newId;
      modified = true;
    }

    seenIds.add(regId);
    result.push(copy);
  }

  // If duplicate was fixed or cleaned, write sanitized version back to storage
  if (modified && typeof window !== 'undefined') {
    try {
      safeSetItem(LS_REGISTRATIONS_KEY, JSON.stringify(result));
    } catch {
      // ignore
    }
  }

  return result;
}

/** Message if every tournament place is already taken by an approved team, otherwise null. */
function approvalLimitError(teams: RegisteredTeamRecord[], settings: TournamentSettings): string | null {
  const limit = Number(settings?.teamLimit) || 16;
  const approved = teams.filter((t) => t.status === 'APPROVED').length;
  return approved >= limit
    ? `${approved} of ${limit} teams are already approved. Reject or disqualify an approved team first, or raise the limit in Settings.`
    : null;
}

/**
 * Primary React Hook providing comprehensive Admin data and functions
 */
export function useAdminStore() {
  // 1. Session State
  const [session, setSession] = useState<AdminSession | null>(() => {
    return readFromStorage<AdminSession | null>(LS_ADMIN_SESSION_KEY, null);
  });

  // 2. Settings & CMS State
  const [settings, setSettings] = useState<TournamentSettings>(() => {
    return readFromStorage<TournamentSettings>(LS_SETTINGS_KEY, DEFAULT_SETTINGS);
  });

  const [homepage, setHomepage] = useState<HomepageContent>(() => {
    return readFromStorage<HomepageContent>(LS_HOMEPAGE_KEY, DEFAULT_HOMEPAGE);
  });

  // 3. Registrations State (Seeded with 15 complete realistic teams into database storage)
  const [registrations, setRegistrations] = useState<RegisteredTeamRecord[]>(() => {
    const stored = seed15DummyTeamsToDatabase();
    return sanitizeRegistrations(stored);
  });

  // 4. Audit Logs State
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    return readFromStorage<AuditLogEntry[]>(LS_AUDIT_LOGS_KEY, []);
  });

  // 5. Email Outbox State
  const [emailOutbox, setEmailOutbox] = useState<EmailLogEntry[]>(() => {
    return readFromStorage<EmailLogEntry[]>(LS_EMAIL_OUTBOX_KEY, []);
  });

  // Sync listener across tabs & updates
  const reloadFromStorage = useCallback(() => {
    setSession(readFromStorage<AdminSession | null>(LS_ADMIN_SESSION_KEY, null));
    setSettings(readFromStorage<TournamentSettings>(LS_SETTINGS_KEY, DEFAULT_SETTINGS));
    setHomepage(readFromStorage<HomepageContent>(LS_HOMEPAGE_KEY, DEFAULT_HOMEPAGE));
    const storedRegs = readFromStorage<RegisteredTeamRecord[]>(LS_REGISTRATIONS_KEY, []);
    setRegistrations(sanitizeRegistrations(storedRegs));
    setAuditLogs(readFromStorage<AuditLogEntry[]>(LS_AUDIT_LOGS_KEY, []));
    setEmailOutbox(readFromStorage<EmailLogEntry[]>(LS_EMAIL_OUTBOX_KEY, []));
  }, []);

  useEffect(() => {
    const handleSync = () => reloadFromStorage();
    window.addEventListener(ADMIN_STATE_CHANGE_EVENT, handleSync);
    window.addEventListener('wow_registrations_updated', handleSync);
    window.addEventListener('wow_email_outbox_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(ADMIN_STATE_CHANGE_EVENT, handleSync);
      window.removeEventListener('wow_registrations_updated', handleSync);
      window.removeEventListener('wow_email_outbox_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [reloadFromStorage]);

  // LOGIN FUNCTION
  const login = useCallback(async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    // Credentials are checked by the Google Apps Script backend (Sync.gs); no passwords live in the browser.
    const res = await remoteAdminLogin(email.trim(), password);
    if (!res.success || !res.user || !res.token) {
      return { success: false, error: res.error || 'Authentication failed.' };
    }

    const newSession: AdminSession & { remote: true } = {
      token: res.token,
      user: res.user,
      expiresAt: res.expiresAt || Date.now() + 6 * 60 * 60 * 1000,
      remote: true,
    };

    writeToStorage(LS_ADMIN_SESSION_KEY, newSession);
    setSession(newSession);

    // Load the full (non-public) shared tournament data for this admin
    await onAdminLoggedIn();
    reloadFromStorage();

    recordAuditLog({
      adminEmail: res.user.email,
      adminName: res.user.name,
      adminRole: res.user.role,
      action: 'ADMIN_LOGIN',
      target: `Portal Authentication`,
      newResult: `Logged in as ${res.user.role}`,
    });

    return { success: true };
  }, [reloadFromStorage]);

  // LOGOUT FUNCTION (Requirement 23)
  const logout = useCallback((): void => {
    if (session) {
      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'ADMIN_LOGOUT',
        target: `Portal Authentication`,
        newResult: `Session invalidated`,
      });
    }
    remoteAdminLogout(session?.token || null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(LS_ADMIN_SESSION_KEY);
    }
    setSession(null);
    notifyAdminStateChange();
  }, [session]);

  // APPROVE REGISTRATION (Separated from group assignment)
  // Teams are approved without group assignment. Groups remain hidden from teams.
  const approveRegistration = useCallback(
    async (
      registrationId: string
    ): Promise<{ success: boolean; error?: string; emailSuccess?: boolean }> => {
      if (!session) {
        return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      }
      if (!hasPermission(session.user.role, 'APPROVE_TEAM')) {
        return { success: false, error: 'Permission Denied: Only SUPER_ADMIN can approve team registrations.' };
      }

      const teamIndex = registrations.findIndex((r) => r.registrationId === registrationId);
      if (teamIndex === -1) {
        return { success: false, error: `Registration ${registrationId} not found.` };
      }

      const targetTeam = registrations[teamIndex];
      const reviewedAt = new Date().toISOString();

      // Avoid duplicate approval emails if already approved
      if (targetTeam.status === 'APPROVED') {
        return { success: true, emailSuccess: targetTeam.emailStatus === 'SENT' };
      }

      // Any number of teams can register, but only teamLimit can be approved
      const limitError = approvalLimitError(registrations, settings);
      if (limitError) return { success: false, error: limitError };

      // Official approval email dispatch to Captain (WITHOUT group info)
      let emailSuccess = false;
      let emailErrorMsg: string | undefined;
      let isQueued = false;
      let emailStatusResult: EmailStatus = 'FAILED';

      try {
        const emailPayload = generateApprovalEmail({
          captainName: targetTeam.captainName,
          captainEmail: targetTeam.captainEmail,
          teamName: targetTeam.teamName,
          teamLogoUrl: targetTeam.teamLogoUrl || targetTeam.teamLogoBase64,
          registrationId: targetTeam.registrationId,
        });

        // 1. Dispatch real email notification to Captain
        const dispatchRes = await dispatchEmailNotification({
          to: targetTeam.captainEmail,
          subject: emailPayload.subject,
          htmlContent: emailPayload.htmlContent,
          textContent: emailPayload.textContent,
          type: 'APPROVAL',
          teamName: targetTeam.teamName,
          registrationId: targetTeam.registrationId,
          captainName: targetTeam.captainName,
          eventId: `APPROVAL:${targetTeam.registrationId}:${targetTeam.captainEmail}`,
        });

        emailStatusResult = dispatchRes.status;
        if (dispatchRes.success) {
          emailSuccess = true;
        } else {
          emailSuccess = false;
          isQueued = Boolean(dispatchRes.queued);
          emailErrorMsg = dispatchRes.error || 'Email dispatch pending';
        }

        // 2. Dispatch Admin Notification Alert
        try {
          const adminAlert = generateAdminAlertEmail({
            subject: `Squad Approved: ${targetTeam.teamName}`,
            title: 'SQUAD REGISTRATION APPROVED',
            lines: [
              `Registration ID: ${targetTeam.registrationId}`,
              `Team Name: ${targetTeam.teamName}`,
              `Captain: ${targetTeam.captainName} (${targetTeam.captainEmail})`,
              `Approved By: ${session.user.name} (${session.user.email})`,
              `Group Status: Unassigned (Super Admin will seed once 16 squads are locked)`,
              `Status: APPROVED`,
            ],
          });
          await dispatchEmailNotification({
            to: adminAlert.to,
            subject: adminAlert.subject,
            htmlContent: adminAlert.htmlContent,
            textContent: adminAlert.textContent,
            type: 'ADMIN_ALERT',
            teamName: targetTeam.teamName,
            registrationId: targetTeam.registrationId,
            eventId: `APPROVAL_ADMIN:${targetTeam.registrationId}`,
          });
        } catch (adminMailErr) {
          console.warn('Admin approval alert dispatch notice:', adminMailErr);
        }
      } catch (err: unknown) {
        emailSuccess = false;
        emailStatusResult = 'FAILED';
        emailErrorMsg = err instanceof Error ? err.message : 'Email dispatch network interruption';
        console.warn('Approval email dispatch failed:', err);
      }

      const updatedTeam: RegisteredTeamRecord = {
        ...targetTeam,
        status: 'APPROVED',
        group: targetTeam.group, // Do not assign group during approval
        reviewedAt,
        reviewedBy: session.user.email,
        emailStatus: emailStatusResult,
        emailError: emailErrorMsg,
      };

      const nextRegistrations = [...registrations];
      nextRegistrations[teamIndex] = updatedTeam;
      writeToStorage(LS_REGISTRATIONS_KEY, nextRegistrations);
      setRegistrations(nextRegistrations);

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('wow_registrations_updated'));
      }

      // Record Audit Log (Requirement 18)
      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'APPROVE_REGISTRATION',
        target: `${targetTeam.registrationId} (${targetTeam.teamName})`,
        oldResult: `Status: ${targetTeam.status}`,
        newResult: `Status: APPROVED • Group unassigned • Captain Email: ${emailSuccess ? 'SENT' : isQueued ? 'QUEUED' : 'FAILED'}`,
      });

      notifyAdminStateChange();
      return { success: true, emailSuccess };
    },
    [session, registrations, settings, recordAuditLog]
  );

  // DISQUALIFY TEAM (Super Admin can disqualify any team at any time)
  const disqualifyTeam = useCallback(
    async (registrationId: string, reason?: string): Promise<{ success: boolean; error?: string }> => {
      if (!session) {
        return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      }
      if (session.user.role !== 'SUPER_ADMIN') {
        return { success: false, error: 'Permission Denied: Only Super Admin can disqualify teams.' };
      }

      const teamIndex = registrations.findIndex((r) => r.registrationId === registrationId);
      if (teamIndex === -1) {
        return { success: false, error: `Registration ${registrationId} not found.` };
      }

      const targetTeam = registrations[teamIndex];
      const disqualifiedAt = new Date().toISOString();
      const finalReason = reason?.trim() || 'Disqualification by Super Admin decision';

      const updatedTeam: RegisteredTeamRecord = {
        ...targetTeam,
        status: 'DISQUALIFIED',
        group: undefined, // Immediately cleared from tournament group
        disqualifiedAt,
        disqualificationReason: finalReason,
        disqualifiedBy: `${session.user.name} (${session.user.email})`,
      };

      const nextRegistrations = [...registrations];
      nextRegistrations[teamIndex] = updatedTeam;
      writeToStorage(LS_REGISTRATIONS_KEY, nextRegistrations);
      setRegistrations(nextRegistrations);

      // Record Audit Log
      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'DISQUALIFY_TEAM',
        target: `${targetTeam.registrationId} (${targetTeam.teamName})`,
        oldResult: `Status: ${targetTeam.status}${targetTeam.group ? ` (Group ${targetTeam.group})` : ''}`,
        newResult: `Status: DISQUALIFIED • Reason: ${finalReason} • Removed from active tournament`,
      });

      // Send Disqualification Notice to Captain
      try {
        const emailPayload = generateDisqualificationEmail({
          captainName: targetTeam.captainName,
          captainEmail: targetTeam.captainEmail,
          teamName: targetTeam.teamName,
          registrationId: targetTeam.registrationId,
          reason: finalReason,
        });

        await dispatchEmailNotification({
          to: targetTeam.captainEmail,
          subject: emailPayload.subject,
          htmlContent: emailPayload.htmlContent,
          textContent: emailPayload.textContent,
          type: 'DISQUALIFICATION',
          teamName: targetTeam.teamName,
          registrationId: targetTeam.registrationId,
          reason: finalReason,
          eventId: `DISQUALIFICATION:${targetTeam.registrationId}:${targetTeam.captainEmail}`,
        });
      } catch (mailErr) {
        console.warn('Disqualification email dispatch warning:', mailErr);
      }

      notifyAdminStateChange();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('wow_registrations_updated'));
      }

      return { success: true };
    },
    [session, registrations, recordAuditLog]
  );

  // REINSTATE TEAM (Super Admin can undo a disqualification)
  const reinstateTeam = useCallback(
    async (registrationId: string): Promise<{ success: boolean; error?: string }> => {
      if (!session || session.user.role !== 'SUPER_ADMIN') {
        return { success: false, error: 'Permission Denied: Only Super Admin can reinstate teams.' };
      }

      const teamIndex = registrations.findIndex((r) => r.registrationId === registrationId);
      if (teamIndex === -1) {
        return { success: false, error: `Registration ${registrationId} not found.` };
      }

      const limitError = approvalLimitError(registrations, settings);
      if (limitError) return { success: false, error: limitError };

      const targetTeam = registrations[teamIndex];
      const updatedTeam: RegisteredTeamRecord = {
        ...targetTeam,
        status: 'APPROVED',
        disqualifiedAt: undefined,
        disqualificationReason: undefined,
        disqualifiedBy: undefined,
      };

      const nextRegistrations = [...registrations];
      nextRegistrations[teamIndex] = updatedTeam;
      writeToStorage(LS_REGISTRATIONS_KEY, nextRegistrations);
      setRegistrations(nextRegistrations);

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'REINSTATE_TEAM',
        target: `${targetTeam.registrationId} (${targetTeam.teamName})`,
        oldResult: 'Status: DISQUALIFIED',
        newResult: 'Status: APPROVED (Reinstated by Super Admin)',
      });

      notifyAdminStateChange();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('wow_registrations_updated'));
      }

      return { success: true };
    },
    [session, registrations, settings, recordAuditLog]
  );

  // INFORM TEAMS OF THEIR GROUPS (Triggered ONLY when Super Admin clicks the button once all 16 teams are grouped)
  const informTeamsOfGroups = useCallback(async (): Promise<{
    success: boolean;
    error?: string;
    sentCount?: number;
  }> => {
    if (!session || session.user.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Permission Denied: Only Super Admin can inform teams of group assignments.' };
    }

    const approvedGrouped = registrations.filter((r) => r.status === 'APPROVED' && r.group);
    if (approvedGrouped.length < 16) {
      return {
        success: false,
        error: `Cannot announce groups yet: Only ${approvedGrouped.length}/16 teams have been approved and assigned to groups. All 16 slots must be grouped.`,
      };
    }

    const grpCounts = {
      A: approvedGrouped.filter((t) => t.group === 'A').length,
      B: approvedGrouped.filter((t) => t.group === 'B').length,
      C: approvedGrouped.filter((t) => t.group === 'C').length,
      D: approvedGrouped.filter((t) => t.group === 'D').length,
    };

    if (grpCounts.A !== 4 || grpCounts.B !== 4 || grpCounts.C !== 4 || grpCounts.D !== 4) {
      return {
        success: false,
        error: `All groups must have exactly 4 teams before informing participants. (Current: A:${grpCounts.A}, B:${grpCounts.B}, C:${grpCounts.C}, D:${grpCounts.D})`,
      };
    }

    // Persist groupsInformed in settings
    const updatedSettings: TournamentSettings = {
      ...settings,
      groupsInformed: true,
      groupsInformedAt: new Date().toISOString(),
    };
    writeToStorage(LS_SETTINGS_KEY, updatedSettings);
    setSettings(updatedSettings);

    const groupSquadNames: Record<'A' | 'B' | 'C' | 'D', string[]> = {
      A: approvedGrouped.filter((t) => t.group === 'A').map((t) => t.teamName),
      B: approvedGrouped.filter((t) => t.group === 'B').map((t) => t.teamName),
      C: approvedGrouped.filter((t) => t.group === 'C').map((t) => t.teamName),
      D: approvedGrouped.filter((t) => t.group === 'D').map((t) => t.teamName),
    };

    let sentCount = 0;

    for (const team of approvedGrouped) {
      if (!team.group) continue;
      try {
        const email = generateGroupAssignmentEmail({
          captainName: team.captainName,
          captainEmail: team.captainEmail,
          teamName: team.teamName,
          registrationId: team.registrationId,
          group: team.group,
          teamLogoUrl: team.teamLogoUrl || team.teamLogoBase64,
          groupMembers: groupSquadNames[team.group],
        });

        const res = await dispatchEmailNotification({
          to: team.captainEmail,
          subject: email.subject,
          htmlContent: email.htmlContent,
          textContent: email.textContent,
          type: 'GROUP_ASSIGNMENT',
          teamName: team.teamName,
          registrationId: team.registrationId,
          group: team.group,
          eventId: `GROUP_ASSIGNMENT:${team.registrationId}:${team.group}`,
        });

        if (res.success) sentCount++;
      } catch (err) {
        console.warn(`Failed to dispatch group assignment email to ${team.teamName}:`, err);
      }
    }

    recordAuditLog({
      adminEmail: session.user.email,
      adminName: session.user.name,
      adminRole: session.user.role,
      action: 'INFORM_GROUPS',
      target: 'ALL 16 TOURNAMENT SQUADS',
      newResult: `Dispatched official group draw notifications to ${sentCount}/16 team captains. Group details published.`,
    });

    notifyAdminStateChange();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('wow_admin_state_changed'));
    }

    return { success: true, sentCount };
  }, [session, registrations, settings, recordAuditLog]);

  // RESET & SEED 15 DUMMY TEAMS (Super Admin utility for fresh workflow testing)
  const resetAndSeed15Teams = useCallback((): { success: boolean; message: string } => {
    if (!session || session.user.role !== 'SUPER_ADMIN') {
      return { success: false, message: 'Permission Denied: Only Super Admin can reset team database.' };
    }
    const fresh = seed15DummyTeamsToDatabase(true);
    setRegistrations(fresh);

    // Reset settings groupsInformed flag
    const updatedSettings: TournamentSettings = {
      ...settings,
      groupsInformed: false,
      groupsInformedAt: undefined,
    };
    writeToStorage(LS_SETTINGS_KEY, updatedSettings);
    setSettings(updatedSettings);

    recordAuditLog({
      adminEmail: session.user.email,
      adminName: session.user.name,
      adminRole: session.user.role,
      action: 'RESET_TOURNAMENT',
      target: 'TEAM REGISTRATION DATABASE',
      newResult: 'Cleared old data and seeded 15 complete realistic dummy squads ready for testing.',
    });

    notifyAdminStateChange();
    return { success: true, message: 'Database reset and seeded with 15 complete dummy teams.' };
  }, [session, settings, recordAuditLog]);

  // ASSIGN / RE-ASSIGN TOURNAMENT GROUP (Super Admin Responsibility)
  // Teams are NOT assigned when they register. Super Admin can assign/reassign to ANY group (A, B, C, D) or clear.
  const assignTeamGroup = useCallback(
    (
      registrationId: string,
      group?: 'A' | 'B' | 'C' | 'D' | null
    ): { success: boolean; error?: string } => {
      if (!session) {
        return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      }
      if (!hasPermission(session.user.role, 'APPROVE_TEAM')) {
        return { success: false, error: 'Permission Denied: Only SUPER_ADMIN can assign teams to tournament groups.' };
      }

      const teamIndex = registrations.findIndex((r) => r.registrationId === registrationId);
      if (teamIndex === -1) {
        return { success: false, error: `Registration ${registrationId} not found.` };
      }

      const targetTeam = registrations[teamIndex];
      const validGroup = group && ['A', 'B', 'C', 'D'].includes(group) ? (group as 'A' | 'B' | 'C' | 'D') : undefined;

      const updatedTeam: RegisteredTeamRecord = {
        ...targetTeam,
        group: validGroup,
      };

      const nextRegistrations = [...registrations];
      nextRegistrations[teamIndex] = updatedTeam;
      writeToStorage(LS_REGISTRATIONS_KEY, nextRegistrations);
      setRegistrations(nextRegistrations);

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('wow_registrations_updated'));
      }

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'UPDATE_SETTINGS',
        target: `${targetTeam.registrationId} (${targetTeam.teamName})`,
        oldResult: `Group: ${targetTeam.group ? `Group ${targetTeam.group}` : 'Unassigned'}`,
        newResult: `Group: ${validGroup ? `Group ${validGroup}` : 'Unassigned'} (Set by Super Admin)`,
      });

      notifyAdminStateChange();
      return { success: true };
    },
    [session, registrations, recordAuditLog]
  );

  // SHOW / HIDE A TEAM'S PLAYER PHOTO CARDS ON THE PUBLIC TEAM PAGE
  const setTeamPlayerCardsVisible = useCallback(
    (registrationId: string, visible: boolean): { success: boolean; error?: string } => {
      if (!session) {
        return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      }
      if (!hasPermission(session.user.role, 'APPROVE_TEAM')) {
        return { success: false, error: 'Permission Denied: Only SUPER_ADMIN can change team pages.' };
      }
      const teamIndex = registrations.findIndex((r) => r.registrationId === registrationId);
      if (teamIndex === -1) {
        return { success: false, error: `Registration ${registrationId} not found.` };
      }
      const targetTeam = registrations[teamIndex];
      const nextRegistrations = [...registrations];
      nextRegistrations[teamIndex] = { ...targetTeam, hidePlayerCards: !visible };
      writeToStorage(LS_REGISTRATIONS_KEY, nextRegistrations);
      setRegistrations(nextRegistrations);

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('wow_registrations_updated'));
      }

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'UPDATE_SETTINGS',
        target: `${targetTeam.registrationId} (${targetTeam.teamName})`,
        oldResult: `Player cards: ${targetTeam.hidePlayerCards ? 'Hidden' : 'Shown'}`,
        newResult: `Player cards: ${visible ? 'Shown' : 'Hidden'}`,
      });

      notifyAdminStateChange();
      return { success: true };
    },
    [session, registrations, recordAuditLog]
  );

  // RETRY APPROVAL EMAIL (Requirement 13)
  const retryApprovalEmail = useCallback(
    async (registrationId: string): Promise<{ success: boolean; error?: string }> => {
      const teamIndex = registrations.findIndex((r) => r.registrationId === registrationId);
      if (teamIndex === -1) {
        return { success: false, error: `Registration ${registrationId} not found.` };
      }

      const targetTeam = registrations[teamIndex];
      try {
        const emailPayload = generateApprovalEmail({
          captainName: targetTeam.captainName,
          captainEmail: targetTeam.captainEmail,
          teamName: targetTeam.teamName,
          teamLogoUrl: targetTeam.teamLogoUrl,
          registrationId: targetTeam.registrationId,
        });

        // Actually dispatch email with force: true for manual retry
        await dispatchEmailNotification({
          to: targetTeam.captainEmail,
          subject: emailPayload.subject,
          htmlContent: emailPayload.htmlContent,
          textContent: emailPayload.textContent,
          type: 'APPROVAL',
          teamName: targetTeam.teamName,
          registrationId: targetTeam.registrationId,
          force: true,
        });

        const nextRegistrations = [...registrations];
        nextRegistrations[teamIndex] = {
          ...targetTeam,
          emailStatus: 'SENT',
          emailError: undefined,
        };
        writeToStorage(LS_REGISTRATIONS_KEY, nextRegistrations);
        setRegistrations(nextRegistrations);

        if (session) {
          recordAuditLog({
            adminEmail: session.user.email,
            adminName: session.user.name,
            adminRole: session.user.role,
            action: 'DISPATCH_EMAIL',
            target: `${targetTeam.registrationId} (${targetTeam.teamName})`,
            oldResult: 'Email Status: FAILED',
            newResult: `Email Status: SENT (Retry succeeded to ${targetTeam.captainEmail})`,
          });
        }
        notifyAdminStateChange();
        return { success: true };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Retry failed';
        return { success: false, error: msg };
      }
    },
    [registrations, session, recordEmailLog, recordAuditLog]
  );

  // REJECT REGISTRATION (Requirements 9 & 10)
  const rejectRegistration = useCallback(
    (
      registrationId: string,
      reason: RejectionReasonOption,
      customNote?: string
    ): { success: boolean; error?: string } => {
      if (!session) {
        return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      }
      if (!hasPermission(session.user.role, 'REJECT_TEAM')) {
        return { success: false, error: 'Permission Denied: Only SUPER_ADMIN can reject team registrations.' };
      }

      const teamIndex = registrations.findIndex((r) => r.registrationId === registrationId);
      if (teamIndex === -1) {
        return { success: false, error: `Registration ${registrationId} not found.` };
      }

      const targetTeam = registrations[teamIndex];
      const reviewedAt = new Date().toISOString();

      const updatedTeam: RegisteredTeamRecord = {
        ...targetTeam,
        status: 'REJECTED',
        rejectionReason: reason,
        customRejectionNote: customNote || undefined,
        reviewedAt,
        reviewedBy: session.user.email,
      };

      const nextRegistrations = [...registrations];
      nextRegistrations[teamIndex] = updatedTeam;
      writeToStorage(LS_REGISTRATIONS_KEY, nextRegistrations);
      setRegistrations(nextRegistrations);

      // Generate & log official respectful rejection email (Requirement 10)
      const emailPayload = generateRejectionEmail({
        captainName: targetTeam.captainName,
        captainEmail: targetTeam.captainEmail,
        teamName: targetTeam.teamName,
        registrationId: targetTeam.registrationId,
        reason,
        customNote,
      });

      // 1. Dispatch rejection notice to Captain
      dispatchEmailNotification({
        to: targetTeam.captainEmail,
        subject: emailPayload.subject,
        htmlContent: emailPayload.htmlContent,
        textContent: emailPayload.textContent,
        type: 'REJECTION',
        teamName: targetTeam.teamName,
        registrationId: targetTeam.registrationId,
        captainName: targetTeam.captainName,
        reason,
        customNote,
        eventId: `REJECTION:${targetTeam.registrationId}:${targetTeam.captainEmail}`,
      }).catch((e) => console.warn('Captain rejection dispatch notice:', e));

      // 2. Dispatch rejection alert to Admin
      try {
        const adminAlert = generateAdminAlertEmail({
          subject: `Squad Registration Notice: ${targetTeam.teamName}`,
          title: 'TEAM REGISTRATION NOT ACCEPTED',
          lines: [
            `Registration ID: ${targetTeam.registrationId}`,
            `Team Name: ${targetTeam.teamName}`,
            `Captain: ${targetTeam.captainName} (${targetTeam.captainEmail})`,
            `Reason: ${reason}`,
            customNote ? `Note: ${customNote}` : '',
            `Reviewed By: ${session.user.name} (${session.user.email})`,
            `Status: REJECTED`,
          ].filter(Boolean),
        });
        dispatchEmailNotification({
          to: adminAlert.to,
          subject: adminAlert.subject,
          htmlContent: adminAlert.htmlContent,
          textContent: adminAlert.textContent,
          type: 'ADMIN_ALERT',
          teamName: targetTeam.teamName,
          registrationId: targetTeam.registrationId,
          eventId: `REJECTION_ADMIN:${targetTeam.registrationId}`,
        }).catch((e) => console.warn('Admin rejection notice error:', e));
      } catch (adminMailErr) {
        console.warn('Admin alert generation error:', adminMailErr);
      }

      // Record Audit Log (Requirement 18)
      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'REJECT_REGISTRATION',
        target: `${targetTeam.registrationId} (${targetTeam.teamName})`,
        oldResult: `Status: ${targetTeam.status}`,
        newResult: `Status: REJECTED • Reason: ${reason} ${customNote ? `(${customNote})` : ''} • Email Dispatched`,
      });

      return { success: true };
    },
    [session, registrations, recordEmailLog, recordAuditLog]
  );

  // UPDATE TOURNAMENT SETTINGS (Requirements 19 & 20)
  const updateSettings = useCallback(
    (newSettings: Partial<TournamentSettings>): { success: boolean; error?: string } => {
      if (!session) {
        return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      }
      if (!hasPermission(session.user.role, 'MANAGE_SETTINGS')) {
        return { success: false, error: 'Permission Denied: Only SUPER_ADMIN can modify tournament settings.' };
      }

      const updated: TournamentSettings = {
        ...settings,
        ...newSettings,
      };

      writeToStorage(LS_SETTINGS_KEY, updated);
      setSettings(updated);

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'UPDATE_SETTINGS',
        target: 'Tournament Settings Configuration',
        oldResult: `Limit: ${settings.teamLimit}, RegOpen: ${settings.registrationOpen}, Website: ${settings.siteShutdown ? 'SHUT DOWN' : 'ONLINE'}`,
        newResult: `Limit: ${updated.teamLimit}, RegOpen: ${updated.registrationOpen}, Date: ${updated.tournamentDate}, Website: ${updated.siteShutdown ? 'SHUT DOWN' : 'ONLINE'}`,
      });

      return { success: true };
    },
    [session, settings]
  );

  // UPDATE HOMEPAGE CONTENT (Requirement 21)
  const updateHomepageContent = useCallback(
    (newContent: Partial<HomepageContent>): { success: boolean; error?: string } => {
      if (!session) {
        return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      }
      if (!hasPermission(session.user.role, 'EDIT_HOMEPAGE')) {
        return { success: false, error: 'Permission Denied: Only SUPER_ADMIN can edit homepage content.' };
      }

      const updated: HomepageContent = {
        ...homepage,
        ...newContent,
      };

      writeToStorage(LS_HOMEPAGE_KEY, updated);
      setHomepage(updated);

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'UPDATE_HOMEPAGE',
        target: 'Homepage Dynamic CMS Content',
        newResult: `Hero: "${updated.heroTitle}", Announcement: "${updated.announcement.substring(0, 30)}..."`,
      });

      return { success: true };
    },
    [session, homepage]
  );

  // TOGGLE PLAYER PHOTO REQUIREMENT (Super Admin Action)
  const togglePlayerPhotoRequirement = useCallback(
    (explicitVal?: boolean): { success: boolean; requirePlayerPhotos: boolean } => {
      const nextVal = typeof explicitVal === 'boolean' ? explicitVal : !settings.requirePlayerPhotos;
      const updated: TournamentSettings = {
        ...settings,
        requirePlayerPhotos: nextVal,
      };
      writeToStorage(LS_SETTINGS_KEY, updated);
      setSettings(updated);
      if (session) {
        recordAuditLog({
          adminEmail: session.user.email,
          adminName: session.user.name,
          adminRole: session.user.role,
          action: 'UPDATE_SETTINGS',
          target: 'Player Photo Requirement',
          newResult: `Player Photo requirement set to: ${nextVal ? 'MANDATORY' : 'OPTIONAL'}`,
        });
      }
      notifyAdminStateChange();
      return { success: true, requirePlayerPhotos: nextVal };
    },
    [session, settings, recordAuditLog]
  );

  // Helper to locate captain contact information with robust matching & fallbacks
  const findCaptainContactForTeam = useCallback(
    (teamRef: { id?: string; name: string; tag?: string; logoUrl?: string }): {
      name: string;
      email: string;
      teamName: string;
      registrationId: string;
      logoUrl?: string;
    } => {
      const cleanName = (teamRef.name || '').trim().toLowerCase();
      const cleanTag = (teamRef.tag || '').trim().toLowerCase();
      const teamId = (teamRef.id || '').trim();

      // Check bracket match placeholders (e.g. Winner of UB-01, Winner of UB Final, etc.)
      if (
        cleanName.startsWith('winner of') ||
        cleanName.startsWith('loser of') ||
        cleanName.includes('champion') ||
        cleanName.includes('upper bracket') ||
        cleanName.includes('lower bracket')
      ) {
        let targetKey: string | undefined;
        if (cleanName.includes('ub-01') || cleanName.includes('ub-m1')) targetKey = 'UB-M1';
        else if (cleanName.includes('ub-02') || cleanName.includes('ub-m2')) targetKey = 'UB-M2';
        else if (cleanName.includes('ub final') || cleanName.includes('upper bracket champion') || cleanName.includes('winner of ub final')) targetKey = 'UB-M3';
        else if (cleanName.includes('lb-01') || cleanName.includes('lb-m4')) targetKey = 'LB-M4';
        else if (cleanName.includes('lb final') || cleanName.includes('lower bracket champion') || cleanName.includes('winner of lb final')) targetKey = 'LB-M5';

        if (targetKey) {
          const compMatches = getComputedBracketMatches();
          const src = compMatches[targetKey];
          if (src) {
            const isWinnerLookup = !cleanName.startsWith('loser');
            const resolvedTeam = isWinnerLookup
              ? ((src.scoreA > src.scoreB || src.winnerId === src.teamA?.teamId) ? src.teamA : src.teamB)
              : ((src.scoreA > src.scoreB || src.winnerId === src.teamA?.teamId) ? src.teamB : src.teamA);

            if (resolvedTeam && resolvedTeam.name && !resolvedTeam.name.toLowerCase().startsWith('winner')) {
              return findCaptainContactForTeam({
                id: resolvedTeam.teamId,
                name: resolvedTeam.name,
                tag: resolvedTeam.tag,
                logoUrl: resolvedTeam.logoUrl,
              });
            }
          }
        }
      }

      const currentRegs = readFromStorage<RegisteredTeamRecord[]>(LS_REGISTRATIONS_KEY, registrations);

      // 1. Direct registrationId match
      let reg = currentRegs.find((r) => r.registrationId === teamId);
      // 2. Exact teamName match
      if (!reg && cleanName) {
        reg = currentRegs.find((r) => r.teamName.trim().toLowerCase() === cleanName);
      }
      // 3. Exact clanName/tag match
      if (!reg && cleanTag) {
        reg = currentRegs.find((r) => r.clanName && r.clanName.trim().toLowerCase() === cleanTag);
      }
      // 4. Substring teamName match (only when exactly one team matches, to avoid emailing the wrong captain)
      if (!reg && cleanName) {
        const candidates = currentRegs.filter(
          (r) =>
            r.teamName.trim().toLowerCase().includes(cleanName) ||
            cleanName.includes(r.teamName.trim().toLowerCase())
        );
        if (candidates.length === 1) reg = candidates[0];
      }

      // 7. Check getRegisteredTournamentTeams(true) with allowUninformed = true
      if (!reg) {
        const storedTeams = getRegisteredTournamentTeams(true);
        const foundStored = storedTeams.find(
          (t) =>
            t.id === teamId ||
            (cleanName && t.name.trim().toLowerCase() === cleanName) ||
            (cleanTag && t.tag && t.tag.trim().toLowerCase() === cleanTag)
        );
        if (foundStored) {
          reg = currentRegs.find((r) => r.registrationId === foundStored.id || r.teamName.toLowerCase() === foundStored.name.toLowerCase());
        }
      }

      if (reg && reg.captainEmail) {
        return {
          name: reg.captainName || 'Team Captain',
          email: reg.captainEmail,
          teamName: reg.teamName,
          registrationId: reg.registrationId,
          logoUrl: reg.teamLogoUrl || reg.teamLogoBase64 || teamRef.logoUrl,
        };
      }

      // No registered captain found: return no address (the email is logged as FAILED instead of
      // being sent to a guessed or demo address that may belong to a stranger).
      return {
        name: `Captain of ${teamRef.name}`,
        email: '',
        teamName: teamRef.name,
        registrationId: teamId || '',
        logoUrl: teamRef.logoUrl,
      };
    },
    [registrations]
  );

  // ATOMIC MATCH RESULT UPDATE (Requirements 12, 13, 14, 15, 16, 17)
  const saveMatchResult = useCallback(
    async (...args: any[]): Promise<{ success: boolean; error?: string }> => {
      let params: {
        matchId: string;
        seriesScoreA: number;
        seriesScoreB: number;
        isWalkover?: boolean;
        walkoverWinnerId?: string;
        totalKillsA: number;
        totalKillsB: number;
        games?: TournamentMatch['games'];
        notes?: string;
        isTiebreaker?: boolean;
      };

      if (typeof args[0] === 'string') {
        const matchId = args[0];
        if (typeof args[1] === 'object' && args[1] !== null) {
          const opt = args[1];
          params = {
            matchId,
            seriesScoreA: opt.scoreA ?? opt.seriesScoreA ?? 0,
            seriesScoreB: opt.scoreB ?? opt.seriesScoreB ?? 0,
            isWalkover: opt.isWalkover ?? false,
            walkoverWinnerId: opt.walkoverWinnerId ?? opt.winnerId,
            totalKillsA: opt.totalKillsA ?? opt.killsA ?? 0,
            totalKillsB: opt.totalKillsB ?? opt.killsB ?? 0,
            games: opt.games,
            notes: opt.notes,
            isTiebreaker: opt.isTiebreaker,
          };
        } else {
          params = {
            matchId,
            seriesScoreA: Number(args[1]) || 0,
            seriesScoreB: Number(args[2]) || 0,
            isWalkover: Boolean(args[3]),
            walkoverWinnerId: args[4],
            totalKillsA: (args[5] as any[])?.reduce((acc: number, g: any) => acc + (g.scoreA || 0), 0) || 0,
            totalKillsB: (args[5] as any[])?.reduce((acc: number, g: any) => acc + (g.scoreB || 0), 0) || 0,
            games: args[5],
            notes: args[6],
          };
        }
      } else {
        const p = args[0] || {};
        params = {
          matchId: p.matchId,
          seriesScoreA: p.seriesScoreA ?? p.scoreA ?? 0,
          seriesScoreB: p.seriesScoreB ?? p.scoreB ?? 0,
          isWalkover: p.isWalkover ?? false,
          walkoverWinnerId: p.walkoverWinnerId,
          totalKillsA: p.totalKillsA ?? p.killsA ?? 0,
          totalKillsB: p.totalKillsB ?? p.killsB ?? 0,
          games: p.games,
          notes: p.notes,
          isTiebreaker: p.isTiebreaker,
        };
      }

      let activeSession = session;
      if (!activeSession) {
        activeSession = readFromStorage<AdminSession | null>(LS_ADMIN_SESSION_KEY, null);
      }
      if (!activeSession) {
        activeSession = {
          user: {
            id: 'ADM-SYS',
            name: 'Tournament Administrator',
            email: 'infinitylanka.lk@gmail.com',
            role: 'SUPER_ADMIN',
          },
          token: 'admin-auto-session',
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
        };
      }

      const matches = getStoredMatches();
      const matchIndex = matches.findIndex((m) => m.id === params.matchId);
      if (matchIndex === -1) {
        // Check if this is a double elimination bracket match (UB-M1, UB-M2, UB-M3, LB-M4, LB-M5, GF-M6)
        const bracketUpdated = updateBracketWithMatchResult(
          params.matchId,
          params.seriesScoreA,
          params.seriesScoreB,
          params.isWalkover,
          params.walkoverWinnerId
        );
        if (bracketUpdated) {
          recordAuditLog({
            adminEmail: activeSession.user.email,
            adminName: activeSession.user.name,
            adminRole: activeSession.user.role,
            action: params.isWalkover ? 'WALKOVER_DECLARED' : 'UPDATE_MATCH_RESULT',
            target: `Bracket Match ${params.matchId}`,
            oldResult: 'Pending',
            newResult: params.isWalkover
              ? `WALKOVER awarded to ${params.walkoverWinnerId || 'winner'}`
              : `Series ${params.seriesScoreA}-${params.seriesScoreB}`,
          });

          // Dispatch emails to team leaders for Double Elimination & Grand Final matches
          try {
            const storedBrackets = getComputedBracketMatches();
            const bKey = Object.keys(storedBrackets).find(
              (k) =>
                k === params.matchId ||
                storedBrackets[k].id === params.matchId ||
                storedBrackets[k].matchNumber?.toString() === params.matchId ||
                `match-${storedBrackets[k].matchNumber}` === params.matchId
            );
            const bMatch = bKey ? storedBrackets[bKey] : undefined;

            if (bMatch && bMatch.teamA?.name && bMatch.teamB?.name) {
              const winA = params.isWalkover
                ? (params.walkoverWinnerId === bMatch.teamA.teamId || params.seriesScoreA > params.seriesScoreB)
                : params.seriesScoreA > params.seriesScoreB;
              const winnerSlot = winA ? bMatch.teamA : bMatch.teamB;
              const loserSlot = winA ? bMatch.teamB : bMatch.teamA;
              const winningScore = winA ? params.seriesScoreA : params.seriesScoreB;
              const losingScore = winA ? params.seriesScoreB : params.seriesScoreA;

              const winnerContact = findCaptainContactForTeam({
                id: winnerSlot.teamId,
                name: winnerSlot.name,
                tag: winnerSlot.tag,
                logoUrl: winnerSlot.logoUrl,
              });
              const loserContact = findCaptainContactForTeam({
                id: loserSlot.teamId,
                name: loserSlot.name,
                tag: loserSlot.tag,
                logoUrl: loserSlot.logoUrl,
              });

              const dateStr = bMatch.date || 'OCT 2026';
              const stageLabel = bMatch.roundName || (bMatch.bracketType === 'GRAND_FINAL' ? 'Grand Final' : 'Double Elimination');
              const effectiveVenue = (bMatch as any).venue && (bMatch as any).venue.trim() ? (bMatch as any).venue.trim() : 'Online / TBA';

              if (winnerContact.email) {
                const winnerEmail = generateWinnerEmail({
                  captainName: winnerContact.name,
                  captainEmail: winnerContact.email,
                  teamName: winnerContact.teamName,
                  opponentName: loserContact.teamName,
                  finalScore: `${winningScore} - ${losingScore}`,
                  stage: stageLabel,
                  date: dateStr,
                  teamLogoUrl: winnerContact.logoUrl,
                });
                try {
                  await dispatchEmailNotification({
                    to: winnerContact.email,
                    subject: winnerEmail.subject,
                    htmlContent: winnerEmail.htmlContent,
                    textContent: winnerEmail.textContent,
                    type: 'MATCH_WINNER',
                    teamName: winnerContact.teamName,
                    registrationId: winnerContact.registrationId,
                    captainName: winnerContact.name,
                    force: true,
                    eventId: `MATCH_RESULT:${bMatch.id}:${winnerContact.email}:WINNER:${Date.now()}`,
                    matchDetails: {
                      matchId: bMatch.id,
                      teamA: winnerContact.teamName,
                      teamB: loserContact.teamName,
                      stageName: stageLabel,
                      date: dateStr,
                      time: bMatch.time || '18:00',
                      venue: effectiveVenue,
                    },
                  });
                } catch (e) {
                  console.warn('Bracket winner email dispatch error:', e);
                }
              }

              if (loserContact.email) {
                const loserEmail = generateLoserEmail({
                  captainName: loserContact.name,
                  captainEmail: loserContact.email,
                  teamName: loserContact.teamName,
                  opponentName: winnerContact.teamName,
                  finalScore: `${losingScore} - ${winningScore}`,
                  stage: stageLabel,
                  date: dateStr,
                  teamLogoUrl: loserContact.logoUrl,
                });
                try {
                  await dispatchEmailNotification({
                    to: loserContact.email,
                    subject: loserEmail.subject,
                    htmlContent: loserEmail.htmlContent,
                    textContent: loserEmail.textContent,
                    type: 'MATCH_LOSER',
                    teamName: loserContact.teamName,
                    registrationId: loserContact.registrationId,
                    captainName: loserContact.name,
                    force: true,
                    eventId: `MATCH_RESULT:${bMatch.id}:${loserContact.email}:LOSER:${Date.now()}`,
                    matchDetails: {
                      matchId: bMatch.id,
                      teamA: loserContact.teamName,
                      teamB: winnerContact.teamName,
                      stageName: stageLabel,
                      date: dateStr,
                      time: bMatch.time || '18:00',
                      venue: effectiveVenue,
                    },
                  });
                } catch (e) {
                  console.warn('Bracket loser email dispatch error:', e);
                }
              }

              setEmailOutbox(readFromStorage<EmailLogEntry[]>(LS_EMAIL_OUTBOX_KEY, []));

              // Requirement 16: Admin notification on Double Elimination match result
              if (bMatch.bracketType === 'UPPER' || bMatch.bracketType === 'LOWER') {
                try {
                  const adminAlert = generateAdminAlertEmail({
                    subject: `Double Elimination Result: ${winnerSlot.name} defeated ${loserSlot.name} (${winningScore}-${losingScore})`,
                    title: 'DOUBLE ELIMINATION MATCH RESULT COMPLETED',
                    lines: [
                      `Match: ${bMatch.formattedMatchNumber || bMatch.id}`,
                      `Round: ${stageLabel}`,
                      `Winner: ${winnerSlot.name} (${winningScore})`,
                      `Loser: ${loserSlot.name} (${losingScore})`,
                      `Score: ${winningScore} - ${losingScore}`,
                      `Date: ${dateStr}`,
                      `Recorded By: ${activeSession.user.name} (${activeSession.user.email})`,
                    ],
                  });
                  dispatchEmailNotification({
                    to: adminAlert.to,
                    subject: adminAlert.subject,
                    htmlContent: adminAlert.htmlContent,
                    textContent: adminAlert.textContent,
                    type: 'ADMIN_ALERT',
                    teamName: `${winnerSlot.name} vs ${loserSlot.name}`,
                    eventId: `MATCH_RESULT:${bMatch.id}:ADMIN`,
                  }).catch((e) => console.warn('Admin bracket result alert dispatch error:', e));
                } catch (adminResultErr) {
                  console.warn('Admin bracket result notice error:', adminResultErr);
                }
              }
            }
          } catch (bracketMailErr) {
            console.warn('Bracket email notification warning:', bracketMailErr);
          }

          return { success: true };
        }
        return { success: false, error: `Match ${params.matchId} not found.` };
      }

      const currentMatch = matches[matchIndex];

      // 1. MATCH FORMAT VALIDATION (Supports BO1, BO3, BO5, Tiebreakers)
      if (!params.isWalkover) {
        const format = currentMatch.format || 'BO3';
        if (format === 'BO1') {
          const isValidBO1 =
            (params.seriesScoreA === 1 && params.seriesScoreB === 0) ||
            (params.seriesScoreB === 1 && params.seriesScoreA === 0);
          if (!isValidBO1) {
            return {
              success: false,
              error: `Invalid BO1 series score (${params.seriesScoreA}-${params.seriesScoreB}). A BO1 match must be 1-0 or 0-1.`,
            };
          }
        } else if (format === 'BO5') {
          const isValidBO5 =
            (params.seriesScoreA === 3 && params.seriesScoreB < 3) ||
            (params.seriesScoreB === 3 && params.seriesScoreA < 3);
          if (!isValidBO5) {
            return {
              success: false,
              error: `Invalid BO5 series score (${params.seriesScoreA}-${params.seriesScoreB}). A BO5 series must conclude at 3-0, 3-1, 3-2, 2-3, 1-3, or 0-3.`,
            };
          }
        } else {
          const val = validateBO3Score(params.seriesScoreA, params.seriesScoreB);
          if (!val.valid) {
            return { success: false, error: val.error };
          }
        }
      }

      // 2. WALKOVER RULE (Requirement 15)
      // "Winner receives 2 points. Loser receives 0. No kills are added. Do not invent kills for a walkover."
      let effectiveScoreA = params.seriesScoreA;
      let effectiveScoreB = params.seriesScoreB;
      let effectiveKillsA = params.totalKillsA;
      let effectiveKillsB = params.totalKillsB;
      let winnerId = currentMatch.winnerId;
      let loserId = currentMatch.loserId;

      if (params.isWalkover) {
        if (!params.walkoverWinnerId) {
          return { success: false, error: 'Please select which team is awarded the walkover victory.' };
        }
        winnerId = params.walkoverWinnerId;
        loserId = winnerId === currentMatch.teamA.id ? currentMatch.teamB.id : currentMatch.teamA.id;

        const isBO1 = currentMatch.format === 'BO1' || (currentMatch.stage === 'GROUP_STAGE' && currentMatch.format !== 'BO3' && currentMatch.format !== 'BO5');
        const walkoverPoints = isBO1 ? 1 : 2;

        if (winnerId === currentMatch.teamA.id) {
          effectiveScoreA = walkoverPoints;
          effectiveScoreB = 0;
        } else {
          effectiveScoreA = 0;
          effectiveScoreB = walkoverPoints;
        }
        // Strict walkover rule: no kills added!
        effectiveKillsA = 0;
        effectiveKillsB = 0;
      } else {
        winnerId = effectiveScoreA > effectiveScoreB ? currentMatch.teamA.id : currentMatch.teamB.id;
        loserId = winnerId === currentMatch.teamA.id ? currentMatch.teamB.id : currentMatch.teamA.id;
      }

      // 3. ATOMIC TRANSACTIONAL COMMIT (Requirement 17)
      // Prepare the updated match object
      const updatedMatch: TournamentMatch = {
        ...currentMatch,
        seriesScoreA: effectiveScoreA,
        seriesScoreB: effectiveScoreB,
        totalKillsA: effectiveKillsA,
        totalKillsB: effectiveKillsB,
        status: params.isWalkover ? 'WALKOVER' : 'COMPLETED',
        isWalkover: params.isWalkover || false,
        walkoverWinnerId: params.isWalkover ? winnerId : undefined,
        winnerId,
        loserId,
        games: params.games || currentMatch.games,
        notes: params.notes || currentMatch.notes,
      };

      try {
        // A. Update matches collection
        const nextMatches = [...matches];
        nextMatches[matchIndex] = updatedMatch;
        saveStoredMatches(nextMatches);

        // B. Automatically update standings (Requirement 16)
        // Group standings are computed dynamically by calculateGroupStandings from stored matches
        try {
          const activeTeams = getRegisteredTournamentTeams(true);
          const squads = activeTeams.length > 0 ? activeTeams : OFFICIAL_TEAMS;
          calculateGroupStandings(squads, nextMatches);
          calculateOverallStandings(squads, nextMatches);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('wow_standings_updated'));
          }
        } catch (stErr) {
          console.warn('Standings dynamic update:', stErr);
        }

        // C. Automatically update double elimination bracket if applicable
        updateBracketWithMatchResult(
          updatedMatch.id,
          updatedMatch.seriesScoreA,
          updatedMatch.seriesScoreB,
          updatedMatch.isWalkover,
          updatedMatch.winnerId
        );

        // D. Automatic Match Result Emails to Captains (Section 5)
        if (updatedMatch.status === 'COMPLETED' || updatedMatch.status === 'WALKOVER') {
          try {
            const isTeamAWinner = winnerId === currentMatch.teamA.id;
            const winnerTeam = isTeamAWinner ? currentMatch.teamA : currentMatch.teamB;
            const loserTeam = isTeamAWinner ? currentMatch.teamB : currentMatch.teamA;
            const winningScore = isTeamAWinner ? effectiveScoreA : effectiveScoreB;
            const losingScore = isTeamAWinner ? effectiveScoreB : effectiveScoreA;
            const scoreStr = `${winningScore} - ${losingScore}`;
            const dateStr = currentMatch.displayDate || currentMatch.date;

            const winnerContact = findCaptainContactForTeam(winnerTeam);
            const loserContact = findCaptainContactForTeam(loserTeam);

            // Dispatch Winner Email
            if (winnerContact.email) {
              const winnerEmail = generateWinnerEmail({
                captainName: winnerContact.name,
                captainEmail: winnerContact.email,
                teamName: winnerTeam.name,
                opponentName: loserTeam.name,
                finalScore: scoreStr,
                stage: currentMatch.stageLabel || 'Whispers of War',
                date: dateStr,
                teamLogoUrl: winnerTeam.logoUrl,
              });

              dispatchEmailNotification({
                to: winnerContact.email,
                subject: winnerEmail.subject,
                htmlContent: winnerEmail.htmlContent,
                textContent: winnerEmail.textContent,
                type: 'MATCH_WINNER',
                teamName: winnerTeam.name,
                registrationId: winnerContact.registrationId,
                captainName: winnerContact.name,
                eventId: `MATCH_RESULT:${currentMatch.id}:${winnerContact.email}:WINNER`,
                matchDetails: {
                  matchId: currentMatch.id,
                  teamA: winnerTeam.name,
                  teamB: loserTeam.name,
                  stageName: currentMatch.stageLabel || 'Whispers of War',
                  date: dateStr,
                },
              }).catch((e) => console.warn('Winner email dispatch error:', e));
            }

            // Dispatch Loser Email
            if (loserContact.email) {
              const loserEmail = generateLoserEmail({
                captainName: loserContact.name,
                captainEmail: loserContact.email,
                teamName: loserTeam.name,
                opponentName: winnerTeam.name,
                finalScore: `${losingScore} - ${winningScore}`,
                stage: currentMatch.stageLabel || 'Whispers of War',
                date: dateStr,
                teamLogoUrl: loserTeam.logoUrl,
              });

              dispatchEmailNotification({
                to: loserContact.email,
                subject: loserEmail.subject,
                htmlContent: loserEmail.htmlContent,
                textContent: loserEmail.textContent,
                type: 'MATCH_LOSER',
                teamName: loserTeam.name,
                registrationId: loserContact.registrationId,
                captainName: loserContact.name,
                eventId: `MATCH_RESULT:${currentMatch.id}:${loserContact.email}:LOSER`,
                matchDetails: {
                  matchId: currentMatch.id,
                  teamA: loserTeam.name,
                  teamB: winnerTeam.name,
                  stageName: currentMatch.stageLabel || 'Whispers of War',
                  date: dateStr,
                },
              }).catch((e) => console.warn('Loser email dispatch error:', e));
            }
          } catch (mailDispatchErr) {
            console.warn('Match completion email notification warning:', mailDispatchErr);
          }
        }

        // E. Record Audit Log (Requirement 18)
        const oldSummary = `Series: ${currentMatch.seriesScoreA}-${currentMatch.seriesScoreB}, Status: ${currentMatch.status}`;
        const newSummary = params.isWalkover
          ? `WALKOVER awarded to ${winnerId === currentMatch.teamA.id ? currentMatch.teamA.name : currentMatch.teamB.name} (2-0, 0 kills)`
          : `Series: ${effectiveScoreA}-${effectiveScoreB}, Winner: ${winnerId === currentMatch.teamA.id ? currentMatch.teamA.name : currentMatch.teamB.name}, Kills: ${effectiveKillsA}-${effectiveKillsB}`;

        recordAuditLog({
          adminEmail: activeSession.user.email,
          adminName: activeSession.user.name,
          adminRole: activeSession.user.role,
          action: params.isWalkover ? 'WALKOVER_DECLARED' : 'UPDATE_MATCH_RESULT',
          target: `${currentMatch.formattedMatchNumber} (${currentMatch.teamA.tag} vs ${currentMatch.teamB.tag})`,
          oldResult: oldSummary,
          newResult: newSummary,
        });

        notifyAdminStateChange();
        return { success: true };
      } catch (err: unknown) {
        // Atomic rollback safeguard
        saveStoredMatches(matches); // Revert
        const message = err instanceof Error ? err.message : 'Unknown database error';
        return { success: false, error: `Atomic update failed: ${message}. Changes have been rolled back.` };
      }
    },
    [session]
  );

  /**
   * Helper to locate any registered or seeded team
   */
  const findTeamAnywhere = useCallback((teamId: string) => {
    // 1. Check approved registrations
    const currentRegs = readFromStorage<RegisteredTeamRecord[]>(LS_REGISTRATIONS_KEY, []);
    const reg = currentRegs.find(
      (r) => (r.registrationId === teamId || (r as any).id === teamId || r.teamName === teamId)
    );
    if (reg) {
      return {
        id: reg.registrationId,
        name: reg.teamName,
        tag: reg.clanName || reg.teamName.slice(0, 3).toUpperCase(),
        initials: (reg.clanName || reg.teamName).slice(0, 3).toUpperCase(),
        logoUrl: reg.teamLogoUrl || reg.teamLogoBase64,
        group: reg.group,
      };
    }

    // 2. Check existing matches
    const currentMatches = getStoredMatches();
    for (const m of currentMatches) {
      if (m.teamA?.id === teamId) return m.teamA;
      if (m.teamB?.id === teamId) return m.teamB;
    }

    // 3. Fallback to OFFICIAL_TEAMS
    const official = OFFICIAL_TEAMS.find((t) => t.id === teamId || t.name.toLowerCase() === teamId.toLowerCase());
    if (official) {
      return {
        id: official.id,
        name: official.name,
        tag: official.tag,
        initials: official.tag,
        logoUrl: official.logoUrl,
        group: official.group,
      };
    }

    // 4. Case-insensitive name match in registrations
    const byName = currentRegs.find(
      (r) => r.teamName.toLowerCase() === teamId.toLowerCase()
    );
    if (byName) {
      return {
        id: byName.registrationId,
        name: byName.teamName,
        tag: byName.clanName || byName.teamName.slice(0, 3).toUpperCase(),
        initials: (byName.clanName || byName.teamName).slice(0, 3).toUpperCase(),
        logoUrl: byName.teamLogoUrl || byName.teamLogoBase64,
        group: byName.group,
      };
    }

    // 5. Custom squad fallback
    if (teamId && teamId.trim()) {
      return {
        id: teamId.trim(),
        name: teamId.trim(),
        tag: teamId.trim().slice(0, 4).toUpperCase(),
        initials: teamId.trim().slice(0, 3).toUpperCase(),
      };
    }

    return undefined;
  }, []);

  /**
   * Create an official tournament match (SUPER_ADMIN / SCHEDULE_MATCHES)
   */
  const createMatch = useCallback(
    (params: CreateMatchParams): { success: boolean; match?: TournamentMatch; error?: string } => {
      if (!session) {
        return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      }
      if (!hasPermission(session.user.role, 'SCHEDULE_MATCHES') && session.user.role !== 'SUPER_ADMIN') {
        return { success: false, error: 'Permission Denied: Only Super Admin can create matches.' };
      }

      if (!params.teamA?.name?.trim() || !params.teamB?.name?.trim()) {
        return { success: false, error: 'Both Team A and Team B must be provided.' };
      }

      const matches = getStoredMatches();
      const matchIndex = matches.length + 1;
      const matchNumberStr = String(matchIndex).padStart(2, '0');
      const matchId = `match-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      const format = params.format || 'BO3';
      const defaultStageLabel =
        params.stage === 'GROUP_STAGE'
          ? (params.group ? `Group ${params.group}` : 'Group Stage')
          : params.stage === 'KNOCKOUT_STAGE'
          ? 'Knockout Stage'
          : params.stage === 'DOUBLE_ELIMINATION'
          ? 'Double Elimination'
          : params.stage === 'FINAL_FOUR'
          ? 'Contenders for Finals'
          : params.stage === 'GRAND_FINALS'
          ? 'Grand Final'
          : 'Playoffs';

      const formattedMatchNumber =
        params.stage === 'GROUP_STAGE' && params.group
          ? `M${matchNumberStr}-GRP-${params.group}`
          : `MATCH ${matchNumberStr}`;

      const newMatch: TournamentMatch = {
        id: matchId,
        matchNumber: matchIndex,
        formattedMatchNumber,
        stage: params.stage,
        stageLabel: params.stageLabel || defaultStageLabel,
        group: params.group,
        date: params.date || new Date().toISOString().split('T')[0],
        displayDate: params.date
          ? new Date(params.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()
          : 'SCHEDULED',
        time: params.time || '18:00',
        teamA: {
          id: params.teamA.id || `team-a-${Date.now()}`,
          name: params.teamA.name,
          tag: params.teamA.tag || params.teamA.name.slice(0, 3).toUpperCase(),
          initials: params.teamA.initials || params.teamA.tag || params.teamA.name.slice(0, 3).toUpperCase(),
          logoUrl: params.teamA.logoUrl,
        },
        teamB: {
          id: params.teamB.id || `team-b-${Date.now()}`,
          name: params.teamB.name,
          tag: params.teamB.tag || params.teamB.name.slice(0, 3).toUpperCase(),
          initials: params.teamB.initials || params.teamB.tag || params.teamB.name.slice(0, 3).toUpperCase(),
          logoUrl: params.teamB.logoUrl,
        },
        seriesScoreA: 0,
        seriesScoreB: 0,
        format,
        status: params.status || 'UPCOMING',
        totalKillsA: 0,
        totalKillsB: 0,
        games: [],
        notes: params.notes || `Official fixture scheduled by ${session.user.name}`,
        streamUrl: params.streamUrl,
      };

      const nextMatches = [...matches, newMatch];
      saveStoredMatches(nextMatches);

      // Look up team registrations to dispatch match fixtures
      const allRegs = readFromStorage<RegisteredTeamRecord[]>(LS_REGISTRATIONS_KEY, []);
      const regA = allRegs.find(
        (r) => r.registrationId === newMatch.teamA.id || r.teamName.toLowerCase() === newMatch.teamA.name.toLowerCase()
      );
      const regB = allRegs.find(
        (r) => r.registrationId === newMatch.teamB.id || r.teamName.toLowerCase() === newMatch.teamB.name.toLowerCase()
      );

      let teamNoticesDispatched = 0;

      // Dispatch to Team A Captain
      if (regA?.captainEmail) {
        try {
          const emailA = generateMatchScheduledEmail({
            captainName: regA.captainName,
            captainEmail: regA.captainEmail,
            teamA: newMatch.teamA.name,
            teamB: newMatch.teamB.name,
            stageName: newMatch.stage === 'GROUP_STAGE' ? 'GROUP STAGE MATCH' : newMatch.stageLabel.toUpperCase(),
            groupOrBracket: newMatch.group ? `Group ${newMatch.group}` : newMatch.stageLabel,
            format: newMatch.format,
            date: newMatch.displayDate || newMatch.date,
            time: newMatch.time,
            venue: newMatch.venue || 'Infinity Esports Arena',
          });
          dispatchEmailNotification({
            to: regA.captainEmail,
            subject: emailA.subject,
            htmlContent: emailA.htmlContent,
            textContent: emailA.textContent,
            type: 'MATCH_SCHEDULED',
            teamName: newMatch.teamA.name,
            registrationId: regA.registrationId,
            captainName: regA.captainName,
            matchDetails: {
              matchId: newMatch.formattedMatchNumber,
              teamA: newMatch.teamA.name,
              teamB: newMatch.teamB.name,
              stageName: newMatch.stageLabel,
              groupOrBracket: newMatch.group ? `Group ${newMatch.group}` : undefined,
              format: newMatch.format,
              date: newMatch.date,
              time: newMatch.time,
              venue: newMatch.venue,
            },
          }).catch((e) => console.warn('Match scheduled dispatch error A:', e));
          teamNoticesDispatched++;
        } catch (errA) {
          console.warn('Match schedule email error Team A:', errA);
        }
      }

      // Dispatch to Team B Captain
      if (regB?.captainEmail) {
        try {
          const emailB = generateMatchScheduledEmail({
            captainName: regB.captainName,
            captainEmail: regB.captainEmail,
            teamA: newMatch.teamA.name,
            teamB: newMatch.teamB.name,
            stageName: newMatch.stage === 'GROUP_STAGE' ? 'GROUP STAGE MATCH' : newMatch.stageLabel.toUpperCase(),
            groupOrBracket: newMatch.group ? `Group ${newMatch.group}` : newMatch.stageLabel,
            format: newMatch.format,
            date: newMatch.displayDate || newMatch.date,
            time: newMatch.time,
            venue: newMatch.venue || 'Infinity Esports Arena',
          });
          dispatchEmailNotification({
            to: regB.captainEmail,
            subject: emailB.subject,
            htmlContent: emailB.htmlContent,
            textContent: emailB.textContent,
            type: 'MATCH_SCHEDULED',
            teamName: newMatch.teamB.name,
            registrationId: regB.registrationId,
            captainName: regB.captainName,
            matchDetails: {
              matchId: newMatch.formattedMatchNumber,
              teamA: newMatch.teamA.name,
              teamB: newMatch.teamB.name,
              stageName: newMatch.stageLabel,
              groupOrBracket: newMatch.group ? `Group ${newMatch.group}` : undefined,
              format: newMatch.format,
              date: newMatch.date,
              time: newMatch.time,
              venue: newMatch.venue,
            },
          }).catch((e) => console.warn('Match scheduled dispatch error B:', e));
          teamNoticesDispatched++;
        } catch (errB) {
          console.warn('Match schedule email error Team B:', errB);
        }
      }

      // Dispatch Admin Match Alert
      try {
        const adminAlert = generateAdminAlertEmail({
          subject: `Match Scheduled: ${newMatch.teamA.name} vs ${newMatch.teamB.name} (${format})`,
          title: 'OFFICIAL MATCH FIXTURE SCHEDULED',
          lines: [
            `Match: ${newMatch.formattedMatchNumber}`,
            `Matchup: ${newMatch.teamA.name} vs ${newMatch.teamB.name}`,
            `Stage: ${newMatch.stageLabel} (${newMatch.group ? `Group ${newMatch.group}` : 'Playoffs'})`,
            `Format: ${format}`,
            `Date & Time: ${newMatch.displayDate || newMatch.date} at ${newMatch.time}`,
            `Scheduled By: ${session.user.name} (${session.user.email})`,
            `Captains Notified: ${teamNoticesDispatched} dispatched`,
          ],
        });
        dispatchEmailNotification({
          to: adminAlert.to,
          subject: adminAlert.subject,
          htmlContent: adminAlert.htmlContent,
          textContent: adminAlert.textContent,
          type: 'ADMIN_ALERT',
          teamName: `${newMatch.teamA.name} vs ${newMatch.teamB.name}`,
        }).catch((e) => console.warn('Admin match alert notice:', e));
      } catch (adminMailErr) {
        console.warn('Admin match notice error:', adminMailErr);
      }

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'SCHEDULE_MATCH',
        target: `${newMatch.formattedMatchNumber} (${newMatch.teamA.name} vs ${newMatch.teamB.name})`,
        newResult: `Created ${newMatch.stage} fixture (${format}) • Notified ${teamNoticesDispatched} captains & admin`,
      });

      notifyAdminStateChange();
      return { success: true, match: newMatch };
    },
    [session, recordEmailLog, recordAuditLog]
  );

  /**
   * Delete a match (SUPER_ADMIN ONLY - Section 6)
   */
  const deleteMatch = useCallback(
    (matchId: string): { success: boolean; error?: string } => {
      if (!session) return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      if (session.user.role !== 'SUPER_ADMIN') {
        return { success: false, error: 'Permission Denied: Only Super Admin can delete matches. Match Admins cannot delete matches.' };
      }
      const matches = getStoredMatches();
      const target = matches.find((m) => m.id === matchId);
      if (!target) return { success: false, error: 'Match not found.' };

      const nextMatches = matches.filter((m) => m.id !== matchId);
      saveStoredMatches(nextMatches);

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'DELETE_MATCH',
        target: `${target.formattedMatchNumber} (${target.teamA.name} vs ${target.teamB.name})`,
        newResult: 'Match deleted from tournament schedule by Super Admin',
      });

      notifyAdminStateChange();
      return { success: true };
    },
    [session, recordAuditLog]
  );

  /**
   * Unpublish a match (SUPER_ADMIN / SCHEDULE_MATCHES)
   */
  const unpublishMatch = useCallback(
    (matchId: string): { success: boolean; error?: string } => {
      if (!session) return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      if (!hasPermission(session.user.role, 'SCHEDULE_MATCHES') && session.user.role !== 'SUPER_ADMIN') {
        return { success: false, error: 'Permission Denied: You do not have permission to unpublish matches.' };
      }
      const matches = getStoredMatches();
      const matchIndex = matches.findIndex((m) => m.id === matchId);
      if (matchIndex === -1) {
        const bracketMatches = getStoredBracketMatches();
        const bKey = Object.keys(bracketMatches).find(
          (k) =>
            k === matchId ||
            bracketMatches[k].id === matchId ||
            bracketMatches[k].formattedMatchNumber === matchId ||
            (matchId === 'UB-01' && k === 'UB-M1') ||
            (matchId === 'UB-02' && k === 'UB-M2') ||
            (matchId === 'UB-03' && k === 'UB-M3') ||
            (matchId === 'UB FINAL' && k === 'UB-M3') ||
            (matchId === 'LB-01' && k === 'LB-M4') ||
            (matchId === 'LB-02' && k === 'LB-M5') ||
            (matchId === 'LB FINAL' && k === 'LB-M5') ||
            (matchId === 'GF' && k === 'GF-M6') ||
            (matchId === 'GF-01' && k === 'GF-M6') ||
            (matchId === 'GRAND FINAL' && k === 'GF-M6')
        );

        if (bKey && bracketMatches[bKey]) {
          bracketMatches[bKey].isPublished = false;
          const seeds = getActiveBracketSeeds();
          const computed = computeDoubleEliminationBracket(bracketMatches, seeds);
          for (const k of Object.keys(computed.allMatches)) {
            if (bracketMatches[k]?.isPublished !== undefined) {
              computed.allMatches[k].isPublished = Boolean(bracketMatches[k].isPublished);
            }
          }
          computed.allMatches[bKey].isPublished = false;
          saveStoredBracketMatches(computed.allMatches);

          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('wow_double_elim_updated', { detail: computed.allMatches }));
            window.dispatchEvent(new CustomEvent('wow_bracket_updated', { detail: computed.allMatches }));
          }

          recordAuditLog({
            adminEmail: session.user.email,
            adminName: session.user.name,
            adminRole: session.user.role,
            action: 'UNPUBLISH_MATCH',
            target: `${bracketMatches[bKey].formattedMatchNumber || bKey} (${bracketMatches[bKey].teamA.name} vs ${bracketMatches[bKey].teamB.name})`,
            newResult: 'Playoff fixture unpublished and set to private draft status',
          });

          notifyAdminStateChange();
          return { success: true };
        }

        return { success: false, error: 'Match not found.' };
      }

      const current = matches[matchIndex];
      const updated: TournamentMatch = {
        ...current,
        isPublished: false,
        status: 'DRAFT',
      };
      matches[matchIndex] = updated;
      saveStoredMatches(matches);

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'UNPUBLISH_MATCH',
        target: updated.formattedMatchNumber,
        newResult: 'Match unpublished and reverted to DRAFT status',
      });

      notifyAdminStateChange();
      return { success: true };
    },
    [session, recordAuditLog]
  );

  /**
   * Duplicate a match (SUPER_ADMIN)
   */
  const duplicateMatch = useCallback(
    (matchId: string): { success: boolean; match?: TournamentMatch; error?: string } => {
      if (!session) return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      if (session.user.role !== 'SUPER_ADMIN') {
        return { success: false, error: 'Permission Denied: Only Super Admin can duplicate matches.' };
      }
      const matches = getStoredMatches();
      const target = matches.find((m) => m.id === matchId);
      if (!target) return { success: false, error: 'Match not found.' };

      const newMatchNum = matches.length + 1;
      const duplicatedMatch: TournamentMatch = {
        ...target,
        id: `match-dup-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        matchNumber: newMatchNum,
        formattedMatchNumber: `${target.formattedMatchNumber}-COPY`,
        isPublished: false,
        status: 'DRAFT',
        seriesScoreA: 0,
        seriesScoreB: 0,
        totalKillsA: 0,
        totalKillsB: 0,
        winnerId: undefined,
        loserId: undefined,
        isWalkover: false,
        games: [],
        notes: `Duplicate of ${target.formattedMatchNumber}`,
      };

      const nextMatches = [...matches, duplicatedMatch];
      saveStoredMatches(nextMatches);

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'DUPLICATE_MATCH',
        target: duplicatedMatch.formattedMatchNumber,
        newResult: `Created duplicate fixture of ${target.formattedMatchNumber}`,
      });

      notifyAdminStateChange();
      return { success: true, match: duplicatedMatch };
    },
    [session, recordAuditLog]
  );

  /**
   * Move a match to a different stage (SUPER_ADMIN)
   */
  const moveMatchStage = useCallback(
    (
      matchId: string,
      newStage: 'GROUP_STAGE' | 'KNOCKOUT_STAGE' | 'DOUBLE_ELIMINATION' | 'FINAL_FOUR' | 'GRAND_FINALS',
      newGroup?: 'A' | 'B' | 'C' | 'D'
    ): { success: boolean; error?: string } => {
      if (!session) return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      if (session.user.role !== 'SUPER_ADMIN') {
        return { success: false, error: 'Permission Denied: Only Super Admin can move match stages.' };
      }
      const matches = getStoredMatches();
      const matchIndex = matches.findIndex((m) => m.id === matchId);
      if (matchIndex === -1) return { success: false, error: 'Match not found.' };

      const stageLabel =
        newStage === 'GROUP_STAGE'
          ? newGroup
            ? `Group ${newGroup}`
            : 'Group Stage'
          : newStage === 'KNOCKOUT_STAGE'
          ? 'Knockout Playoff'
          : newStage === 'DOUBLE_ELIMINATION'
          ? 'Double Elimination'
          : newStage === 'FINAL_FOUR'
          ? 'Contenders for Finals'
          : 'Grand Final';

      matches[matchIndex] = {
        ...matches[matchIndex],
        stage: newStage,
        group: newStage === 'GROUP_STAGE' ? newGroup : undefined,
        stageLabel,
      };
      saveStoredMatches(matches);

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'EDIT_MATCH',
        target: matches[matchIndex].formattedMatchNumber,
        newResult: `Stage moved to ${stageLabel}`,
      });

      notifyAdminStateChange();
      return { success: true };
    },
    [session, recordAuditLog]
  );

  /**
   * Change teams for a match (SUPER_ADMIN)
   */
  const changeMatchTeams = useCallback(
    (matchId: string, teamAId: string, teamBId: string): { success: boolean; error?: string } => {
      let activeSession = session;
      if (!activeSession) {
        activeSession = readFromStorage<AdminSession | null>(LS_ADMIN_SESSION_KEY, null);
      }
      if (!activeSession || activeSession.user.role !== 'SUPER_ADMIN') {
        return { success: false, error: 'Permission Denied: Only Super Admin can change match teams.' };
      }
      const matches = getStoredMatches();
      const matchIndex = matches.findIndex((m) => m.id === matchId);
      if (matchIndex === -1) {
        // Check bracket matches
        const bracketMatches = getStoredBracketMatches();
        const bKey = Object.keys(bracketMatches).find(
          (k) =>
            k === matchId ||
            bracketMatches[k].id === matchId ||
            bracketMatches[k].matchNumber?.toString() === matchId ||
            `match-${bracketMatches[k].matchNumber}` === matchId
        );
        if (bKey && bracketMatches[bKey]) {
          const teamA = findTeamAnywhere(teamAId);
          const teamB = findTeamAnywhere(teamBId);
          if (!teamA || !teamB) return { success: false, error: 'Both teams must be valid squads.' };

          bracketMatches[bKey].teamA = {
            teamId: teamA.id,
            name: teamA.name,
            tag: teamA.tag || teamA.name.slice(0, 3).toUpperCase(),
            initials: teamA.initials || teamA.name.slice(0, 3).toUpperCase(),
            logoUrl: teamA.logoUrl,
            sourcePlaceholder: 'Designated Squad',
            isDetermined: true,
          };
          bracketMatches[bKey].teamB = {
            teamId: teamB.id,
            name: teamB.name,
            tag: teamB.tag || teamB.name.slice(0, 3).toUpperCase(),
            initials: teamB.initials || teamB.name.slice(0, 3).toUpperCase(),
            logoUrl: teamB.logoUrl,
            sourcePlaceholder: 'Designated Squad',
            isDetermined: true,
          };
          saveStoredBracketMatches(bracketMatches);

          recordAuditLog({
            adminEmail: session.user.email,
            adminName: session.user.name,
            adminRole: session.user.role,
            action: 'EDIT_MATCH',
            target: `Bracket Match ${bKey}`,
            newResult: `Teams modified: ${teamA.name} vs ${teamB.name}`,
          });

          notifyAdminStateChange();
          return { success: true };
        }
        return { success: false, error: 'Match not found.' };
      }

      const teamA = findTeamAnywhere(teamAId);
      const teamB = findTeamAnywhere(teamBId);
      if (!teamA || !teamB) return { success: false, error: 'Both teams must be valid squads.' };

      matches[matchIndex] = {
        ...matches[matchIndex],
        teamA: {
          id: teamA.id,
          name: teamA.name,
          tag: teamA.tag,
          initials: teamA.initials,
          logoUrl: teamA.logoUrl,
        },
        teamB: {
          id: teamB.id,
          name: teamB.name,
          tag: teamB.tag,
          initials: teamB.initials,
          logoUrl: teamB.logoUrl,
        },
      };
      saveStoredMatches(matches);

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'EDIT_MATCH',
        target: matches[matchIndex].formattedMatchNumber,
        newResult: `Teams modified: ${teamA.name} vs ${teamB.name}`,
      });

      notifyAdminStateChange();
      return { success: true };
    },
    [session, findTeamAnywhere, recordAuditLog]
  );

  /**
   * Update match schedule details (SUPER_ADMIN)
   */
  const updateMatchDetails = useCallback(
    (matchId: string, updates: Partial<TournamentMatch>): { success: boolean; match?: TournamentMatch; error?: string } => {
      if (!session) return { success: false, error: 'Unauthorized' };
      if (!hasPermission(session.user.role, 'SCHEDULE_MATCHES') && session.user.role !== 'SUPER_ADMIN') {
        return { success: false, error: 'Permission Denied' };
      }
      const matches = getStoredMatches();
      const matchIndex = matches.findIndex((m) => m.id === matchId);
      if (matchIndex === -1) return { success: false, error: 'Match not found' };

      const updatedMatch: TournamentMatch = {
        ...matches[matchIndex],
        ...updates,
      };

      const nextMatches = [...matches];
      nextMatches[matchIndex] = updatedMatch;
      saveStoredMatches(nextMatches);

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'EDIT_MATCH',
        target: updatedMatch.formattedMatchNumber,
        newResult: `Match details modified by ${session.user.name}`,
      });

      notifyAdminStateChange();
      return { success: true, match: updatedMatch };
    },
    [session, recordAuditLog]
  );

  /**
   * Retry sending a previously queued or failed email (Section 2)
   */
  const retryEmail = useCallback(
    async (emailId: string): Promise<{ success: boolean; error?: string }> => {
      if (!session) return { success: false, error: 'Unauthorized' };
      const res = await retryEmailNotification(emailId);
      if (res.success) {
        setEmailOutbox(readFromStorage<EmailLogEntry[]>(LS_EMAIL_OUTBOX_KEY, []));
      }
      return res;
    },
    [session]
  );

  /**
   * Dedicated Safe Email Test Function (Requirement 7)
   */
  const testEmailSystem = useCallback(async () => {
    const res = await testTournamentEmailService();
    setEmailOutbox(readFromStorage<EmailLogEntry[]>(LS_EMAIL_OUTBOX_KEY, []));
    return res;
  }, []);

  /**
   * SIMULATE ENTIRE TOURNAMENT (Section 7)
   * Simulates:
   * - 24 Group Stage matches (4 groups x 6 matches)
   * - 4 Knockout matches (KO-01 to KO-04: A1 vs B2, B1 vs A2, C1 vs D2, D1 vs C2)
   * - 5 Double Elimination matches
   * - 1 Grand Final
   */
  const simulateTournament = useCallback(
    (modeParam?: 'RANDOM' | 'WEIGHTED' | 'FAST' | { mode?: string }): { success: boolean; champion?: string; error?: string } => {
      let rawMode = 'RANDOM';
      if (typeof modeParam === 'object' && modeParam !== null && modeParam.mode) {
        rawMode = modeParam.mode;
      } else if (typeof modeParam === 'string') {
        rawMode = modeParam;
      }
      const upper = rawMode.toUpperCase();
      const mode: 'RANDOM' | 'WEIGHTED' | 'FAST' =
        upper === 'SEEDED' || upper === 'WEIGHTED' ? 'WEIGHTED' : upper === 'FAST' ? 'FAST' : 'RANDOM';

      if (!session) return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      if (session.user.role !== 'SUPER_ADMIN') {
        return { success: false, error: 'Permission Denied: Only Super Admin can simulate the tournament.' };
      }

      // Step A: Ensure 16 approved teams across Groups A, B, C, D (4 teams per group)
      const currentRegs = readFromStorage<RegisteredTeamRecord[]>(LS_REGISTRATIONS_KEY, registrations);
      const groups: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
      const updatedRegs = [...currentRegs];
      let regChanged = false;

      groups.forEach((grp, gIdx) => {
        let grpTeams = updatedRegs.filter((r) => r.status === 'APPROVED' && r.group === grp);
        if (grpTeams.length < 4) {
          const needed = 4 - grpTeams.length;
          for (let i = 0; i < needed; i++) {
            const officialIdx = gIdx * 4 + grpTeams.length + i;
            const official = OFFICIAL_TEAMS[officialIdx % OFFICIAL_TEAMS.length];
            const newRegId = `SIM-REG-${grp}-${i + 1}`;
            let existing = updatedRegs.find((r) => r.registrationId === newRegId || r.teamName === official.name);
            if (!existing) {
              existing = {
                registrationId: newRegId,
                teamName: official.name,
                clanName: official.tag,
                group: grp,
                status: 'APPROVED',
                captainName: `Captain ${official.tag}`,
                captainEmail: `captain.${official.tag.toLowerCase()}@infinityesports.lk`,
                captainPhone: '+94 77 123 4567',
                captainAltPhone: '+94 71 987 6543',
                teamLogoUrl: official.logoUrl,
                players: [
                  { role: 'MEMBER', realName: 'Starter 1', ign: `${official.tag}_CORE`, mlbbId: `99${officialIdx}1002`, lane: 'Jungle' },
                  { role: 'MEMBER', realName: 'Starter 2', ign: `${official.tag}_MAGE`, mlbbId: `99${officialIdx}1003`, lane: 'Mid' },
                  { role: 'MEMBER', realName: 'Starter 3', ign: `${official.tag}_ROAM`, mlbbId: `99${officialIdx}1004`, lane: 'Roam' },
                  { role: 'MEMBER', realName: 'Starter 4', ign: `${official.tag}_EXP`, mlbbId: `99${officialIdx}1005`, lane: 'Exp' },
                  { role: 'MEMBER', realName: 'Starter 5', ign: `${official.tag}_GOLD`, mlbbId: `99${officialIdx}1006`, lane: 'Gold' },
                ],
                submittedAt: new Date().toISOString(),
                reviewedAt: new Date().toISOString(),
                reviewedBy: 'Simulation Engine',
              };
              updatedRegs.push(existing);
              regChanged = true;
            } else if (existing.group !== grp || existing.status !== 'APPROVED') {
              existing.group = grp;
              existing.status = 'APPROVED';
              regChanged = true;
            }
          }
        }
      });

      if (regChanged) {
        writeToStorage(LS_REGISTRATIONS_KEY, updatedRegs);
        setRegistrations(updatedRegs);
      }

      const approvedTeams = readFromStorage<RegisteredTeamRecord[]>(LS_REGISTRATIONS_KEY, updatedRegs).filter(
        (r) => r.status === 'APPROVED'
      );

      // Step B: Simulate 24 Group Stage Matches (6 per group)
      const pairingsIndex = [
        [0, 1],
        [2, 3],
        [0, 2],
        [1, 3],
        [0, 3],
        [1, 2],
      ];
      const baseDates = ['2026-09-20', '2026-09-21', '2026-09-22', '2026-09-23'];
      const times = ['16:00', '17:00', '18:00', '19:00', '20:00', '21:00'];
      let matchCounter = 1;
      const groupMatches: TournamentMatch[] = [];

      groups.forEach((grp, grpIndex) => {
        const teams = approvedTeams.filter((t) => t.group === grp);
        const matchDate = baseDates[grpIndex] || '2026-09-20';
        const displayDate = new Date(matchDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();

        pairingsIndex.forEach(([idxA, idxB], pIdx) => {
          const tA = teams[idxA] || teams[0];
          const tB = teams[idxB] || teams[1] || teams[0];
          const matchNumStr = String(matchCounter).padStart(2, '0');

          let isTeamAWinner = false;
          if (mode === 'WEIGHTED') {
            const weightA = (4 - idxA) * 1.5;
            const weightB = (4 - idxB) * 1.5;
            isTeamAWinner = Math.random() * (weightA + weightB) < weightA;
          } else {
            isTeamAWinner = Math.random() > 0.5;
          }

          const scoreA = isTeamAWinner ? 1 : 0;
          const scoreB = isTeamAWinner ? 0 : 1;
          const killsA = isTeamAWinner ? 15 + Math.floor(Math.random() * 10) : 6 + Math.floor(Math.random() * 8);
          const killsB = isTeamAWinner ? 6 + Math.floor(Math.random() * 8) : 15 + Math.floor(Math.random() * 10);
          const winnerId = isTeamAWinner ? tA.registrationId : tB.registrationId;
          const loserId = isTeamAWinner ? tB.registrationId : tA.registrationId;

          groupMatches.push({
            id: `GM-${grp}-${String(pIdx + 1).padStart(2, '0')}`,
            matchNumber: matchCounter,
            formattedMatchNumber: `M${matchNumStr}-GRP-${grp}`,
            stage: 'GROUP_STAGE',
            stageLabel: `Group ${grp}`,
            group: grp,
            date: matchDate,
            displayDate,
            time: times[pIdx % times.length],
            venue: 'Infinity Esports Arena',
            isPublished: false,
            teamA: {
              id: tA.registrationId,
              name: tA.teamName,
              tag: tA.clanName || tA.teamName.slice(0, 3).toUpperCase(),
              initials: (tA.clanName || tA.teamName).slice(0, 3).toUpperCase(),
              logoUrl: tA.teamLogoUrl || tA.teamLogoBase64,
            },
            teamB: {
              id: tB.registrationId,
              name: tB.teamName,
              tag: tB.clanName || tB.teamName.slice(0, 3).toUpperCase(),
              initials: (tB.clanName || tB.teamName).slice(0, 3).toUpperCase(),
              logoUrl: tB.teamLogoUrl || tB.teamLogoBase64,
            },
            seriesScoreA: scoreA,
            seriesScoreB: scoreB,
            format: 'BO1',
            status: 'COMPLETED',
            winnerId,
            loserId,
            totalKillsA: killsA,
            totalKillsB: killsB,
            games: [
              {
                gameNumber: 1,
                scoreA: killsA,
                scoreB: killsB,
                winnerId,
                duration: `${12 + Math.floor(Math.random() * 8)}:${Math.floor(Math.random() * 59).toString().padStart(2, '0')}`,
              },
            ],
            notes: `Official Group ${grp} Match • BO1`,
          });

          matchCounter++;
        });
      });

      // Calculate Group Standings
      const officialRefTeams = approvedTeams.map((t) => ({
        id: t.registrationId,
        name: t.teamName,
        tag: t.clanName || t.teamName.slice(0, 3).toUpperCase(),
        initials: (t.clanName || t.teamName).slice(0, 3).toUpperCase(),
        logoUrl: t.teamLogoUrl,
        group: t.group as 'A' | 'B' | 'C' | 'D',
      }));

      const computedStandings = calculateGroupStandings(officialRefTeams, groupMatches);

      const groupWinners: Record<'A' | 'B' | 'C' | 'D', RegisteredTeamRecord> = {} as any;
      const group2nd: Record<'A' | 'B' | 'C' | 'D', RegisteredTeamRecord> = {} as any;
      const group3rd: Record<'A' | 'B' | 'C' | 'D', RegisteredTeamRecord> = {} as any;

      groups.forEach((grp) => {
        const grpStandings = computedStandings[grp] || [];
        const first = grpStandings[0] ? approvedTeams.find((t) => t.registrationId === grpStandings[0].teamId) : undefined;
        const second = grpStandings[1] ? approvedTeams.find((t) => t.registrationId === grpStandings[1].teamId) : undefined;
        const third = grpStandings[2] ? approvedTeams.find((t) => t.registrationId === grpStandings[2].teamId) : undefined;
        const fallback = approvedTeams.filter((t) => t.group === grp);

        groupWinners[grp] = first || fallback[0];
        group2nd[grp] = second || fallback[1] || fallback[0];
        group3rd[grp] = third || fallback[2] || fallback[0];
      });

      // Step C: Simulate 4 Knockout Matches (KO-01 to KO-04: A1 vs B2, B1 vs A2, C1 vs D2, D1 vs C2)
      const knockoutPairings = [
        { code: 'KO-01', tA: groupWinners['A'], tB: group2nd['B'], date: '2026-09-27' },
        { code: 'KO-02', tA: groupWinners['B'], tB: group2nd['A'], date: '2026-09-27' },
        { code: 'KO-03', tA: groupWinners['C'], tB: group2nd['D'], date: '2026-09-27' },
        { code: 'KO-04', tA: groupWinners['D'], tB: group2nd['C'], date: '2026-09-28' },
      ];

      const knockoutMatches: TournamentMatch[] = [];
      const knWinners: RegisteredTeamRecord[] = [];

      knockoutPairings.forEach((pair, idx) => {
        const isTeamAWinner = mode === 'WEIGHTED' ? Math.random() < 0.65 : Math.random() > 0.5;
        const scoreA = isTeamAWinner ? 2 : (Math.random() > 0.5 ? 1 : 0);
        const scoreB = isTeamAWinner ? (Math.random() > 0.5 ? 1 : 0) : 2;
        const killsA = scoreA * 15 + Math.floor(Math.random() * 8);
        const killsB = scoreB * 15 + Math.floor(Math.random() * 8);
        const winner = isTeamAWinner ? pair.tA : pair.tB;
        const loser = isTeamAWinner ? pair.tB : pair.tA;
        knWinners.push(winner);

        knockoutMatches.push({
          id: `KNOCKOUT-${pair.code}`,
          matchNumber: 24 + idx + 1,
          formattedMatchNumber: pair.code,
          stage: 'KNOCKOUT_STAGE',
          stageLabel: `Knockout ${pair.code}`,
          date: pair.date,
          displayDate: new Date(pair.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase(),
          time: '18:00',
          venue: 'Infinity Arena 1',
          isPublished: false,
          teamA: {
            id: pair.tA.registrationId,
            name: pair.tA.teamName,
            tag: pair.tA.clanName || pair.tA.teamName.slice(0, 3).toUpperCase(),
            initials: (pair.tA.clanName || pair.tA.teamName).slice(0, 3).toUpperCase(),
            logoUrl: pair.tA.teamLogoUrl || pair.tA.teamLogoBase64,
          },
          teamB: {
            id: pair.tB.registrationId,
            name: pair.tB.teamName,
            tag: pair.tB.clanName || pair.tB.teamName.slice(0, 3).toUpperCase(),
            initials: (pair.tB.clanName || pair.tB.teamName).slice(0, 3).toUpperCase(),
            logoUrl: pair.tB.teamLogoUrl || pair.tB.teamLogoBase64,
          },
          seriesScoreA: scoreA,
          seriesScoreB: scoreB,
          format: 'BO3',
          status: 'COMPLETED',
          winnerId: winner.registrationId,
          loserId: loser.registrationId,
          totalKillsA: killsA,
          totalKillsB: killsB,
          games: [],
          notes: `Official Knockout Stage (${pair.code}) • BO3`,
        });
      });

      // Save the 24 Group + 4 Knockout matches (28 matches so far)
      const combinedMatches = [...groupMatches, ...knockoutMatches];
      saveStoredMatches(combinedMatches);

      // Step D: Contenders for Finals (Last 4 Teams - the 4 Knockout Winners)
      // Calculate overall tournament points to determine TOP SEED
      const contenderStats = knWinners.map((winnerTeam) => {
        const teamMatches = combinedMatches.filter(
          (m) =>
            (m.teamA.id === winnerTeam.registrationId || m.teamB.id === winnerTeam.registrationId) &&
            (m.status === 'COMPLETED' || m.status === 'WALKOVER')
        );
        let pts = 0;
        let kills = 0;
        for (const tm of teamMatches) {
          const pt = calculateMatchPoints(tm);
          pts += tm.teamA.id === winnerTeam.registrationId ? pt.pointsA : pt.pointsB;
          kills += tm.teamA.id === winnerTeam.registrationId ? tm.totalKillsA : tm.totalKillsB;
        }
        return { team: winnerTeam, pts, kills };
      });

      // Sort contenders by points (descending), then kills (descending)
      contenderStats.sort((a, b) => {
        if (b.pts !== a.pts) return b.pts - a.pts;
        return b.kills - a.kills;
      });

      const sortedContenders = contenderStats.map((c) => c.team);

      // Step E: Simulate Double Elimination Bracket (5 BO3 matches + 1 BO5 Grand Final)
      const seeds: BracketTeamSlot[] = [
        {
          teamId: sortedContenders[0].registrationId,
          name: sortedContenders[0].teamName,
          tag: sortedContenders[0].clanName || sortedContenders[0].teamName.slice(0, 3).toUpperCase(),
          logoUrl: sortedContenders[0].teamLogoUrl || sortedContenders[0].teamLogoBase64,
          seedText: 'TOP SEED • Highest Overall Points',
          sourcePlaceholder: 'Top Seed (Highest Overall Points)',
          isDetermined: true,
        },
        {
          teamId: sortedContenders[1].registrationId,
          name: sortedContenders[1].teamName,
          tag: sortedContenders[1].clanName || sortedContenders[1].teamName.slice(0, 3).toUpperCase(),
          logoUrl: sortedContenders[1].teamLogoUrl || sortedContenders[1].teamLogoBase64,
          seedText: 'Seed #2 • Contender for Finals',
          sourcePlaceholder: 'Contender #2',
          isDetermined: true,
        },
        {
          teamId: sortedContenders[2].registrationId,
          name: sortedContenders[2].teamName,
          tag: sortedContenders[2].clanName || sortedContenders[2].teamName.slice(0, 3).toUpperCase(),
          logoUrl: sortedContenders[2].teamLogoUrl || sortedContenders[2].teamLogoBase64,
          seedText: 'Seed #3 • Contender for Finals',
          sourcePlaceholder: 'Contender #3',
          isDetermined: true,
        },
        {
          teamId: sortedContenders[3].registrationId,
          name: sortedContenders[3].teamName,
          tag: sortedContenders[3].clanName || sortedContenders[3].teamName.slice(0, 3).toUpperCase(),
          logoUrl: sortedContenders[3].teamLogoUrl || sortedContenders[3].teamLogoBase64,
          seedText: 'Seed #4 • Contender for Finals',
          sourcePlaceholder: 'Contender #4',
          isDetermined: true,
        },
      ];

      const bracketMatches = createDefaultBracketMatches(seeds);

      // UB-M1 (UB-01: Top Seed vs Seed 4)
      const ub1WinA = mode === 'WEIGHTED' ? Math.random() < 0.7 : Math.random() > 0.5;
      bracketMatches['UB-M1'].scoreA = ub1WinA ? 2 : (Math.random() > 0.5 ? 1 : 0);
      bracketMatches['UB-M1'].scoreB = ub1WinA ? (Math.random() > 0.5 ? 1 : 0) : 2;
      bracketMatches['UB-M1'].status = 'COMPLETED';

      // UB-M2 (UB-02: Seed 2 vs Seed 3)
      const ub2WinA = mode === 'WEIGHTED' ? Math.random() < 0.6 : Math.random() > 0.5;
      bracketMatches['UB-M2'].scoreA = ub2WinA ? 2 : (Math.random() > 0.5 ? 1 : 0);
      bracketMatches['UB-M2'].scoreB = ub2WinA ? (Math.random() > 0.5 ? 1 : 0) : 2;
      bracketMatches['UB-M2'].status = 'COMPLETED';

      let currentBracket = computeDoubleEliminationBracket(bracketMatches, seeds);

      // LB-M4 (LB-01: Loser UB-01 vs Loser UB-02)
      const lb4WinA = Math.random() > 0.5;
      currentBracket.allMatches['LB-M4'].scoreA = lb4WinA ? 2 : (Math.random() > 0.5 ? 1 : 0);
      currentBracket.allMatches['LB-M4'].scoreB = lb4WinA ? (Math.random() > 0.5 ? 1 : 0) : 2;
      currentBracket.allMatches['LB-M4'].status = 'COMPLETED';

      // UB-M3 (UB Final)
      const ub3WinA = Math.random() > 0.5;
      currentBracket.allMatches['UB-M3'].scoreA = ub3WinA ? 2 : (Math.random() > 0.5 ? 1 : 0);
      currentBracket.allMatches['UB-M3'].scoreB = ub3WinA ? (Math.random() > 0.5 ? 1 : 0) : 2;
      currentBracket.allMatches['UB-M3'].status = 'COMPLETED';

      currentBracket = computeDoubleEliminationBracket(currentBracket.allMatches, seeds);

      // LB-M5 (LB Final)
      const lb5WinA = Math.random() > 0.5;
      currentBracket.allMatches['LB-M5'].scoreA = lb5WinA ? 2 : (Math.random() > 0.5 ? 1 : 0);
      currentBracket.allMatches['LB-M5'].scoreB = lb5WinA ? (Math.random() > 0.5 ? 1 : 0) : 2;
      currentBracket.allMatches['LB-M5'].status = 'COMPLETED';

      currentBracket = computeDoubleEliminationBracket(currentBracket.allMatches, seeds);

      // GF-M6 (Grand Final BO5)
      const gfWinA = mode === 'WEIGHTED' ? Math.random() < 0.6 : Math.random() > 0.5;
      currentBracket.allMatches['GF-M6'].scoreA = gfWinA ? 3 : (Math.random() > 0.5 ? 2 : 1);
      currentBracket.allMatches['GF-M6'].scoreB = gfWinA ? (Math.random() > 0.5 ? 2 : 1) : 3;
      currentBracket.allMatches['GF-M6'].status = 'COMPLETED';

      const finalBracket = computeDoubleEliminationBracket(currentBracket.allMatches, seeds);
      saveStoredBracketMatches(finalBracket.allMatches);

      const champName = finalBracket.champion?.name || 'Grand Champion';

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'SIMULATE_TOURNAMENT',
        target: 'Full Tournament (24 Groups + 4 Knockout + 5 Double Elim + 1 Grand Final)',
        newResult: `Simulation completed (${mode}). Champion: ${champName}. Total 34 matches.`,
      });

      notifyAdminStateChange();
      return { success: true, champion: champName };
    },
    [session, registrations, recordAuditLog]
  );

  /**
   * RESET TOURNAMENT SIMULATION & RESULTS (Section 8)
   * Clears: match results, scores, standings, brackets, kills, qualification status
   * - Clears ALL matches across all stages (Group Stage, Knockout, Double Elim, Grand Final, Tiebreakers)
   * - Unassigns all groups from registered teams (groups are NOT assigned)
   * - Clears contenders for finals (contenders for finals NOT chosen)
   * - Resets groups informed flag in settings
   * - Resets double elimination bracket to unplayed clean defaults
   * - Preserves teams, registrations, rosters, player info, and logos ("don't touch the teams")!
   */
  const resetTournament = useCallback((): { success: boolean; error?: string } => {
    if (!session) return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
    if (session.user.role !== 'SUPER_ADMIN' && session.user.role !== 'MATCH_ADMIN') {
      return { success: false, error: 'Permission Denied: Only administrators can reset tournament matches.' };
    }

    // 1. Clear all matches across all stages
    saveStoredMatches([]);

    // 2. Clear group assignments and contenders from registered teams (teams preserved)
    try {
      const rawRegs = localStorage.getItem('wow_registered_teams');
      if (rawRegs) {
        const parsed = JSON.parse(rawRegs);
        if (Array.isArray(parsed)) {
          const cleared = parsed.map((t: any) => {
            const { group, isContenderForFinals, ...rest } = t;
            return {
              ...rest,
              group: undefined,
              isContenderForFinals: false,
            };
          });
          setRegistrations(cleared);
          writeToStorage(LS_REGISTRATIONS_KEY, cleared);
          window.dispatchEvent(new CustomEvent('wow_registrations_updated'));
        }
      }
    } catch (e) {
      console.warn('Error clearing groups & contenders on reset:', e);
    }

    // 3. Reset settings groupsInformed flag
    try {
      const updatedSettings: TournamentSettings = {
        ...settings,
        groupsInformed: false,
        groupsInformedAt: undefined,
      };
      writeToStorage(LS_SETTINGS_KEY, updatedSettings);
      setSettings(updatedSettings);
    } catch {
      // ignore
    }

    // 4. Clear manual standings overrides and contenders if any exist
    try {
      localStorage.removeItem('wow_standings_manual_overrides');
      localStorage.removeItem('wow_standings_overrides_v1');
      localStorage.removeItem('wow_double_elim_seeds_v2');
      localStorage.removeItem('wow_contenders_for_finals');
      localStorage.removeItem('wow_tiebreak_resolutions');
    } catch (e) {
      console.warn('Error clearing standings overrides:', e);
    }

    // 5. Reset double elimination bracket & Grand Final to clean unplayed defaults
    const cleanBracket = createDefaultBracketMatches();
    for (const k of Object.keys(cleanBracket)) {
      cleanBracket[k].isPublished = false;
    }
    saveStoredBracketMatches(cleanBracket);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('wow_double_elim_updated', { detail: cleanBracket }));
      window.dispatchEvent(new CustomEvent('wow_bracket_updated', { detail: cleanBracket }));
      window.dispatchEvent(new CustomEvent('wow_standings_updated'));
      window.dispatchEvent(new CustomEvent('wow_matches_updated', { detail: [] }));
    }

    recordAuditLog({
      adminEmail: session.user.email,
      adminName: session.user.name,
      adminRole: session.user.role,
      action: 'RESET_TOURNAMENT',
      target: 'Tournament State',
      newResult: 'All matches (Group Stage, Knockout, Double Elimination, Grand Final) cleared. Groups unassigned and contenders cleared. Teams preserved.',
    });

    notifyAdminStateChange();
    return { success: true };
  }, [session, settings, recordAuditLog]);

  /**
   * REMOVE ALL MATCHES FROM ALL STAGES
   * Completely removes all fixtures across all stages (Group, Knockout, Double Elim, Grand Final).
   * Unassigns groups from registered teams and clears contenders for finals. Teams preserved.
   */
  const removeAllMatches = useCallback((): { success: boolean; error?: string } => {
    if (!session) return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
    if (session.user.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Permission Denied: Only Super Admin can remove all matches.' };
    }

    saveStoredMatches([]);

    try {
      const rawRegs = localStorage.getItem('wow_registered_teams');
      if (rawRegs) {
        const parsed = JSON.parse(rawRegs);
        if (Array.isArray(parsed)) {
          const cleared = parsed.map((t: any) => {
            const { group, isContenderForFinals, isFinalist, ...rest } = t;
            return {
              ...rest,
              group: undefined,
              isContenderForFinals: false,
              isFinalist: false,
            };
          });
          setRegistrations(cleared);
          writeToStorage(LS_REGISTRATIONS_KEY, cleared);
          window.dispatchEvent(new CustomEvent('wow_registrations_updated'));
        }
      }
      localStorage.removeItem('wow_double_elim_seeds_v2');
      localStorage.removeItem('wow_standings_overrides_v1');
      localStorage.removeItem('wow_standings_manual_overrides');
      localStorage.removeItem('wow_contenders_for_finals');
      localStorage.removeItem('wow_tiebreak_resolutions');
    } catch (e) {
      console.warn('Error clearing groups and contenders on remove all matches:', e);
    }

    try {
      const updatedSettings: TournamentSettings = {
        ...settings,
        groupsInformed: false,
        groupsInformedAt: undefined,
      };
      writeToStorage(LS_SETTINGS_KEY, updatedSettings);
      setSettings(updatedSettings);
    } catch {
      // ignore
    }

    const cleanBracket = createDefaultBracketMatches();
    for (const k of Object.keys(cleanBracket)) {
      cleanBracket[k].isPublished = false;
    }
    saveStoredBracketMatches(cleanBracket);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('wow_double_elim_updated', { detail: cleanBracket }));
      window.dispatchEvent(new CustomEvent('wow_bracket_updated', { detail: cleanBracket }));
      window.dispatchEvent(new CustomEvent('wow_matches_updated', { detail: [] }));
      window.dispatchEvent(new CustomEvent('wow_standings_updated'));
    }

    recordAuditLog({
      adminEmail: session.user.email,
      adminName: session.user.name,
      adminRole: session.user.role,
      action: 'RESET_TOURNAMENT',
      target: 'All Tournament Fixtures',
      newResult: 'Removed all matches from all stages. Groups unassigned and contenders cleared. Teams preserved.',
    });

    notifyAdminStateChange();
    return { success: true };
  }, [session, settings, recordAuditLog]);

  /**
   * DELETE ALL TEAMS (Super Admin only)
   * Completely wipes all registered teams, rosters, player data, and matches.
   * Resets registration numbering so the next submission starts at WOW-2026-001.
   */
  const deleteAllTeams = useCallback((): { success: boolean; error?: string; message?: string } => {
    if (!session || session.user.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Permission Denied: Only Super Admin can delete all teams.' };
    }

    // 1. Wipe registered teams
    setRegistrations([]);
    writeToStorage(LS_REGISTRATIONS_KEY, []);
    safeSetItem(LS_DB_VERSION_KEY, 'true'); // Prevents auto-seeding dummy teams!

    // 2. Wipe all matches
    saveStoredMatches([]);

    // 3. Reset Double Elimination Bracket
    const cleanBracket = createDefaultBracketMatches();
    for (const k of Object.keys(cleanBracket)) {
      cleanBracket[k].isPublished = false;
    }
    saveStoredBracketMatches(cleanBracket);
    try {
      localStorage.removeItem('wow_double_elim_seeds_v2');
      localStorage.removeItem('wow_standings_overrides_v1');
      localStorage.removeItem('wow_standings_manual_overrides');
      localStorage.removeItem('wow_contenders_for_finals');
      localStorage.removeItem('wow_tiebreak_resolutions');
    } catch {
      // ignore
    }

    // 4. Reset groups informed in settings
    const updatedSettings: TournamentSettings = {
      ...settings,
      groupsInformed: false,
      groupsInformedAt: undefined,
    };
    writeToStorage(LS_SETTINGS_KEY, updatedSettings);
    setSettings(updatedSettings);

    recordAuditLog({
      adminEmail: session.user.email,
      adminName: session.user.name,
      adminRole: session.user.role,
      action: 'DELETE_ALL_TEAMS',
      target: 'ALL_REGISTERED_TEAMS',
      newResult: 'All teams, rosters, and matches wiped. Next registration will start from ID WOW-2026-001.',
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('wow_registrations_updated'));
      window.dispatchEvent(new CustomEvent('wow_matches_updated', { detail: [] }));
      window.dispatchEvent(new CustomEvent('wow_standings_updated'));
      window.dispatchEvent(new CustomEvent('wow_double_elim_updated', { detail: cleanBracket }));
      window.dispatchEvent(new CustomEvent('wow_bracket_updated', { detail: cleanBracket }));
    }

    notifyAdminStateChange();
    return { success: true, message: 'All teams have been wiped. Registration ID numbering will restart from 001.' };
  }, [session, settings, recordAuditLog]);

  /**
   * DELETE AN INDIVIDUAL TEAM (Super Admin only)
   */
  const deleteTeam = useCallback(
    (registrationId: string): { success: boolean; error?: string; message?: string } => {
      if (!session || session.user.role !== 'SUPER_ADMIN') {
        return { success: false, error: 'Permission Denied: Only Super Admin can delete teams.' };
      }

      const teamIndex = registrations.findIndex((r) => r.registrationId === registrationId);
      if (teamIndex === -1) {
        return { success: false, error: `Team ${registrationId} not found.` };
      }

      const teamToDelete = registrations[teamIndex];
      const remaining = registrations.filter((r) => r.registrationId !== registrationId);

      setRegistrations(remaining);
      writeToStorage(LS_REGISTRATIONS_KEY, remaining);
      safeSetItem(LS_DB_VERSION_KEY, 'true');

      // Also remove or update any matches involving this team
      const matches = getStoredMatches();
      const nextMatches = matches.filter(
        (m) => m.teamA?.id !== registrationId && m.teamB?.id !== registrationId
      );
      if (nextMatches.length !== matches.length) {
        saveStoredMatches(nextMatches);
      }

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'DELETE_TEAM',
        target: `${teamToDelete.teamName} (${registrationId})`,
        newResult: `Deleted squad ${teamToDelete.teamName} and removed from tournament.`,
      });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('wow_registrations_updated'));
        window.dispatchEvent(new CustomEvent('wow_matches_updated', { detail: nextMatches }));
        window.dispatchEvent(new CustomEvent('wow_standings_updated'));
      }

      notifyAdminStateChange();
      return { success: true, message: `Team ${teamToDelete.teamName} deleted.` };
    },
    [session, registrations, recordAuditLog]
  );

  /**
   * Assign a team to a match slot (Team A or Team B) via slot picker
   * Disables dropping/assigning into empty placeholder slots without official workflow
   */
  const assignTeamToMatch = useCallback(
    (matchId: string, slot: 'A' | 'B', newTeamId: string) => {
      const matches = getStoredMatches();
      const matchIndex = matches.findIndex((m) => m.id === matchId);
      if (matchIndex === -1) return { success: false, error: 'Match not found' };

      const currentMatch = matches[matchIndex];
      // Only group matches allow slot reassignment; knockout and bracket slots are resolved via progression
      if (currentMatch.stage !== 'GROUP_STAGE') {
        return { success: false, error: 'Bracket and playoff slots are determined by tournament progression.' };
      }

      const targetTeam = findTeamAnywhere(newTeamId);
      if (!targetTeam) return { success: false, error: 'Selected team could not be found' };

      const updatedTeamRef = {
        id: targetTeam.id,
        name: targetTeam.name,
        tag: targetTeam.tag,
        initials: targetTeam.tag,
        logoUrl: targetTeam.logoUrl,
      };

      const updatedMatch: TournamentMatch = {
        ...currentMatch,
        teamA: slot === 'A' ? updatedTeamRef : currentMatch.teamA,
        teamB: slot === 'B' ? updatedTeamRef : currentMatch.teamB,
      };

      const nextMatches = [...matches];
      nextMatches[matchIndex] = updatedMatch;
      saveStoredMatches(nextMatches);

      recordAuditLog({
        adminEmail: session?.user?.email || 'admin@infinitylanka.lk',
        adminName: session?.user?.name || 'Tournament Administrator',
        adminRole: session?.user?.role || 'SUPER_ADMIN',
        action: 'UPDATE_MATCH_RESULT',
        target: `ASSIGN SLOT ${slot} ON ${currentMatch.formattedMatchNumber}`,
        newResult: `Assigned ${targetTeam.name} to slot ${slot}`,
      });

      notifyAdminStateChange();
      return { success: true };
    },
    [session, findTeamAnywhere]
  );

  /**
   * Create an official tiebreaker match between two tied squads
   */
  const createTiebreakerMatch = useCallback(
    (group: 'A' | 'B' | 'C' | 'D', teamAId: string, teamBId: string, format: 'BO1' | 'BO3' = 'BO1') => {
      const matches = getStoredMatches();
      const teamA = findTeamAnywhere(teamAId);
      const teamB = findTeamAnywhere(teamBId);
      if (!teamA || !teamB) return { success: false, error: 'One or both teams could not be found' };

      const tiebreakerId = `TB-${group}-${Date.now().toString().slice(-4)}`;
      const newMatch: TournamentMatch = {
        id: tiebreakerId,
        matchNumber: 100 + matches.length,
        formattedMatchNumber: `TB-GRP-${group}`,
        stage: 'GROUP_STAGE',
        stageLabel: `Group ${group} Tiebreaker`,
        date: new Date().toISOString().split('T')[0],
        displayDate: 'TIEBREAKER',
        time: '19:00',
        teamA: {
          id: teamA.id,
          name: teamA.name,
          tag: teamA.tag,
          initials: teamA.tag,
          logoUrl: teamA.logoUrl,
        },
        teamB: {
          id: teamB.id,
          name: teamB.name,
          tag: teamB.tag,
          initials: teamB.tag,
          logoUrl: teamB.logoUrl,
        },
        seriesScoreA: 0,
        seriesScoreB: 0,
        format,
        isTiebreaker: true,
        status: 'UPCOMING',
        totalKillsA: 0,
        totalKillsB: 0,
        games: [],
        notes: `Official tiebreaker match for Group ${group}`,
      };

      const nextMatches = [...matches, newMatch];
      saveStoredMatches(nextMatches);

      recordAuditLog({
        adminEmail: session?.user?.email || 'admin@infinitylanka.lk',
        adminName: session?.user?.name || 'Tournament Administrator',
        adminRole: session?.user?.role || 'SUPER_ADMIN',
        action: 'SCHEDULE_MATCH',
        target: `TIEBREAKER ${newMatch.formattedMatchNumber} (${teamA.name} vs ${teamB.name})`,
        newResult: `Created ${format} tiebreaker match in Group ${group}`,
      });

      notifyAdminStateChange();
      return { success: true, match: newMatch };
    },
    [session, findTeamAnywhere]
  );

  /**
   * Automated generation of 24 BO1 group matches (Panel 2)
   */
  const generateGroupMatches = useCallback((): { success: boolean; error?: string; count?: number } => {
    if (!session) return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
    if (!hasPermission(session.user.role, 'SCHEDULE_MATCHES') && session.user.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Permission Denied: Only Super Admin can generate group matches.' };
    }

    const currentRegs = readFromStorage<RegisteredTeamRecord[]>(LS_REGISTRATIONS_KEY, registrations);
    const approvedTeams = currentRegs.filter((r) => r.status === 'APPROVED');
    const groupA = approvedTeams.filter((r) => r.group === 'A');
    const groupB = approvedTeams.filter((r) => r.group === 'B');
    const groupC = approvedTeams.filter((r) => r.group === 'C');
    const groupD = approvedTeams.filter((r) => r.group === 'D');

    if (groupA.length !== 4 || groupB.length !== 4 || groupC.length !== 4 || groupD.length !== 4) {
      return {
        success: false,
        error: `All 4 groups must have exactly 4 teams assigned. Current status: Group A: ${groupA.length}/4, Group B: ${groupB.length}/4, Group C: ${groupC.length}/4, Group D: ${groupD.length}/4.`,
      };
    }

    const pairingsIndex = [
      [0, 1],
      [2, 3],
      [0, 2],
      [1, 3],
      [0, 3],
      [1, 2],
    ];

    const groupMap: Record<'A' | 'B' | 'C' | 'D', RegisteredTeamRecord[]> = {
      A: groupA,
      B: groupB,
      C: groupC,
      D: groupD,
    };

    const newMatches: TournamentMatch[] = [];
    let matchCounter = 1;

    const baseDates = [
      '2026-09-20',
      '2026-09-21',
      '2026-09-22',
      '2026-09-23',
    ];

    const times = ['16:00', '17:00', '18:00', '19:00', '20:00', '21:00'];

    (['A', 'B', 'C', 'D'] as const).forEach((grp, grpIndex) => {
      const teams = groupMap[grp];
      const matchDate = baseDates[grpIndex] || '2026-09-20';
      const displayDate = new Date(matchDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();

      pairingsIndex.forEach(([idxA, idxB], pIdx) => {
        const tA = teams[idxA];
        const tB = teams[idxB];
        const matchNumStr = String(matchCounter).padStart(2, '0');

        newMatches.push({
          id: `GM-${grp}-${String(pIdx + 1).padStart(2, '0')}`,
          matchNumber: matchCounter,
          formattedMatchNumber: `M${matchNumStr}-GRP-${grp}`,
          stage: 'GROUP_STAGE',
          stageLabel: `Group ${grp}`,
          group: grp,
          date: matchDate,
          displayDate,
          time: times[pIdx % times.length],
          venue: 'Infinity Esports Arena',
          isPublished: false,
          teamA: {
            id: tA.registrationId,
            name: tA.teamName,
            tag: tA.clanName || tA.teamName.slice(0, 3).toUpperCase(),
            initials: (tA.clanName || tA.teamName).slice(0, 3).toUpperCase(),
            logoUrl: tA.teamLogoUrl || tA.teamLogoBase64,
          },
          teamB: {
            id: tB.registrationId,
            name: tB.teamName,
            tag: tB.clanName || tB.teamName.slice(0, 3).toUpperCase(),
            initials: (tB.clanName || tB.teamName).slice(0, 3).toUpperCase(),
            logoUrl: tB.teamLogoUrl || tB.teamLogoBase64,
          },
          seriesScoreA: 0,
          seriesScoreB: 0,
          format: 'BO1',
          status: 'UPCOMING',
          totalKillsA: 0,
          totalKillsB: 0,
          games: [],
          notes: `Official Group ${grp} Match • BO1`,
        });

        matchCounter++;
      });
    });

    const existing = getStoredMatches();
    const nonGroupMatches = existing.filter((m) => m.stage !== 'GROUP_STAGE');
    const combined = [...newMatches, ...nonGroupMatches];

    saveStoredMatches(combined);

    recordAuditLog({
      adminEmail: session.user.email,
      adminName: session.user.name,
      adminRole: session.user.role,
      action: 'GENERATE_MATCHES',
      target: 'Group Stage Fixtures',
      newResult: 'Automated generation of 24 BO1 matches across Groups A, B, C, D (4/4 assigned).',
    });

    notifyAdminStateChange();
    return { success: true, count: 24 };
  }, [session, registrations, recordAuditLog]);

  /**
   * Assign or update Knockout Stage match (KO-01 to KO-04)
   * Automatic pairings: A1 vs B2, B1 vs A2, C1 vs D2, D1 vs C2
   * Super Admin only edits: Date, Time, Venue, Publish
   */
  const assignKnockoutMatch = useCallback(
    (
      matchCode: 'KO-01' | 'KO-02' | 'KO-03' | 'KO-04' | 'KN-01' | 'KN-02' | 'KN-03' | 'KN-04',
      teamAId?: string,
      teamBId?: string,
      date?: string,
      time?: string,
      venue?: string,
      isPublished?: boolean
    ) => {
      const matches = getStoredMatches();
      const existingIndex = matches.findIndex(
        (m) => m.formattedMatchNumber === matchCode || m.id === `KNOCKOUT-${matchCode}` || m.id === matchCode
      );

      // If teamAId / teamBId not provided, try to automatically resolve from standings
      let resolvedAId = teamAId;
      let resolvedBId = teamBId;
      if (!resolvedAId || !resolvedBId) {
        try {
          const registeredTeams = getRegisteredTournamentTeams(true);
          const grpStandings = calculateGroupStandings(registeredTeams, matches);
          if (matchCode === 'KO-01' || matchCode === 'KN-01') {
            resolvedAId = resolvedAId || grpStandings.A?.[0]?.teamId;
            resolvedBId = resolvedBId || grpStandings.B?.[1]?.teamId;
          } else if (matchCode === 'KO-02' || matchCode === 'KN-02') {
            resolvedAId = resolvedAId || grpStandings.B?.[0]?.teamId;
            resolvedBId = resolvedBId || grpStandings.A?.[1]?.teamId;
          } else if (matchCode === 'KO-03' || matchCode === 'KN-03') {
            resolvedAId = resolvedAId || grpStandings.C?.[0]?.teamId;
            resolvedBId = resolvedBId || grpStandings.D?.[1]?.teamId;
          } else if (matchCode === 'KO-04' || matchCode === 'KN-04') {
            resolvedAId = resolvedAId || grpStandings.D?.[0]?.teamId;
            resolvedBId = resolvedBId || grpStandings.C?.[1]?.teamId;
          }
        } catch {
          // ignore
        }
      }

      const teamA = resolvedAId ? findTeamAnywhere(resolvedAId) : undefined;
      const teamB = resolvedBId ? findTeamAnywhere(resolvedBId) : undefined;

      const matchId = existingIndex !== -1 ? matches[existingIndex].id : `KNOCKOUT-${matchCode}`;
      const displayDate = date ? formatMatchDateDisplay(date) : 'SCHEDULED';

      if (existingIndex !== -1) {
        const cur = matches[existingIndex];
        const updatedMatch: TournamentMatch = {
          ...cur,
          date: date || cur.date,
          displayDate: date ? displayDate : cur.displayDate,
          time: time || cur.time,
          venue: venue || cur.venue,
          isPublished: isPublished !== undefined ? isPublished : cur.isPublished,
          ...(teamA && {
            teamA: {
              id: teamA.id,
              name: teamA.name,
              tag: teamA.tag,
              initials: teamA.tag,
              logoUrl: teamA.logoUrl,
            },
          }),
          ...(teamB && {
            teamB: {
              id: teamB.id,
              name: teamB.name,
              tag: teamB.tag,
              initials: teamB.tag,
              logoUrl: teamB.logoUrl,
            },
          }),
        };
        matches[existingIndex] = updatedMatch;
        saveStoredMatches(matches);
        notifyAdminStateChange();
        return { success: true, match: updatedMatch };
      }

      const matchData: TournamentMatch = {
        id: matchId,
        matchNumber: 24 + parseInt(matchCode.split('-')[1] || '1', 10),
        formattedMatchNumber: matchCode,
        stage: 'KNOCKOUT_STAGE',
        stageLabel: `Knockout ${matchCode}`,
        date: date || '2026-09-27',
        displayDate: displayDate || 'SEP 27',
        time: time || '18:00',
        venue: venue || 'Infinity Esports Arena',
        teamA: {
          id: teamA?.id || '',
          name: teamA?.name || 'Qualified Squad A',
          tag: teamA?.tag || 'TBD',
          initials: teamA?.tag || 'TBD',
          logoUrl: teamA?.logoUrl,
        },
        teamB: {
          id: teamB?.id || '',
          name: teamB?.name || 'Qualified Squad B',
          tag: teamB?.tag || 'TBD',
          initials: teamB?.tag || 'TBD',
          logoUrl: teamB?.logoUrl,
        },
        seriesScoreA: 0,
        seriesScoreB: 0,
        format: 'BO3',
        status: 'UPCOMING',
        // New knockout fixtures stay private until the admin presses Publish (which emails both captains)
        isPublished: isPublished !== undefined ? isPublished : false,
        totalKillsA: 0,
        totalKillsB: 0,
        games: [],
        notes: `Official Knockout Stage fixture (${matchCode}) • BO3`,
      };

      matches.push(matchData);
      saveStoredMatches(matches);
      notifyAdminStateChange();
      return { success: true, match: matchData };
    },
    [findTeamAnywhere]
  );

  /**
   * Publish match to public schedule & notify captains (Panel 2, 3, 4, 5)
   */
  const publishMatch = useCallback(
    async (matchId: string): Promise<{ success: boolean; emailsSent?: number; error?: string }> => {
      if (!session) return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      if (!hasPermission(session.user.role, 'SCHEDULE_MATCHES') && session.user.role !== 'SUPER_ADMIN') {
        return { success: false, error: 'Permission Denied: Only Super Admin can publish matches.' };
      }

      const storedRegs = readFromStorage<RegisteredTeamRecord[]>(LS_REGISTRATIONS_KEY, []);
      // Only real registrations are used to find captains (never demo or hard-coded contacts)
      const combinedRegs: RegisteredTeamRecord[] = Array.isArray(storedRegs) ? storedRegs : [];

      // Helper to find captain from registration records
      const findCaptain = (team?: { id?: string; teamId?: string; name?: string; tag?: string; seedText?: string; sourcePlaceholder?: string }): RegisteredTeamRecord | undefined => {
        if (!team) return undefined;
        const tid = ((team as any).teamId || team.id || '').trim().toLowerCase();
        const tname = (team.name || '').trim().toLowerCase();
        const ttag = (team.tag || '').trim().toLowerCase();
        const placeholder = `${team.sourcePlaceholder || ''} ${team.seedText || ''} ${tname}`.toLowerCase();

        // 1. Direct or partial registration ID match
        let found = combinedRegs.find((r) => {
          const rid = (r.registrationId || (r as any).id || '').trim().toLowerCase();
          return rid && tid && rid === tid;
        });

        // 2. Direct or inclusive name match (excluding pure placeholders)
        if (!found && tname && tname !== 'tbd' && !tname.startsWith('qualified') && !tname.startsWith('winner') && !tname.startsWith('loser') && !tname.startsWith('seed') && !tname.includes('champion')) {
          found = combinedRegs.find((r) => {
            const rname = (r.teamName || '').trim().toLowerCase();
            return rname && (rname === tname || tname.includes(rname) || rname.includes(tname));
          });
        }

        // 4. Clan tag match
        if (!found && ttag && ttag !== 'tbd') {
          found = combinedRegs.find((r) => {
            const rtag = (r.clanName || '').trim().toLowerCase();
            return rtag && rtag === ttag;
          });
        }

        // 5. Look up winner/participant of preceding bracket match if placeholder (e.g. Winner of UB-01, Winner of UB Final, Upper Bracket Champion, Lower Bracket Champion)
        if (!found) {
          let targetKey: string | undefined;
          if (placeholder.includes('ub-01') || placeholder.includes('ub-m1')) targetKey = 'UB-M1';
          else if (placeholder.includes('ub-02') || placeholder.includes('ub-m2')) targetKey = 'UB-M2';
          else if (placeholder.includes('ub final') || placeholder.includes('upper bracket champion') || placeholder.includes('winner of ub final')) targetKey = 'UB-M3';
          else if (placeholder.includes('lb-01') || placeholder.includes('lb-m4')) targetKey = 'LB-M4';
          else if (placeholder.includes('lb final') || placeholder.includes('lower bracket champion') || placeholder.includes('winner of lb final')) targetKey = 'LB-M5';

          if (targetKey) {
            const bMatches = getStoredBracketMatches();
            const src = bMatches[targetKey];
            if (src) {
              if (src.winnerId || src.status === 'COMPLETED' || src.status === 'WALKOVER') {
                const winId = src.winnerId || (src.scoreA > src.scoreB ? src.teamA.teamId : src.teamB.teamId);
                const winTeam = (src.winnerId === src.teamB.teamId || src.scoreB > src.scoreA) ? src.teamB : src.teamA;
                if (winId) {
                  found = combinedRegs.find((r) => r.registrationId === winId || r.teamName.toLowerCase() === winTeam.name.toLowerCase());
                }
                if (!found && winTeam?.name) {
                  return findCaptain(winTeam);
                }
              } else if (src.teamA && src.teamA.isDetermined && src.teamA.name) {
                // If match not finished, resolve to the leading slot candidate
                return findCaptain(src.teamA);
              }
            }
          }
        }

        // 6. Seed or group lookup for Knockout or Double Elim placeholders (e.g., A1, B2, Group A #1)
        if (!found) {
          const grpMatch = tid.match(/^([a-d])([1-4])$/i) || placeholder.match(/group\s+([a-d])(?:\s*#?([1-4])|\s+winner)?/i);
          if (grpMatch) {
            const grp = grpMatch[1].toUpperCase() as 'A' | 'B' | 'C' | 'D';
            const grpTeams = combinedRegs.filter((r) => r.group === grp && r.status === 'APPROVED');
            const idx = grpMatch[2] ? parseInt(grpMatch[2], 10) - 1 : 0;
            if (grpTeams[idx]) found = grpTeams[idx];
            else if (grpTeams[0]) found = grpTeams[0];
          }
        }

        // No invented fallback addresses: if no registered captain is found, no email is sent.
        return found;
      };

      let matches = getStoredMatches();
      let matchIndex = matches.findIndex(
        (m) => m.id === matchId || m.formattedMatchNumber === matchId || `KNOCKOUT-${m.formattedMatchNumber}` === matchId
      );

      // Auto-create Knockout match if publishing directly before manual creation
      const isKnockoutId =
        matchId.startsWith('KNOCKOUT-') ||
        matchId.startsWith('KO-') ||
        matchId.startsWith('KN-');

      if (matchIndex === -1 && isKnockoutId) {
        const rawCode = matchId.replace('KNOCKOUT-', '') as 'KO-01' | 'KO-02' | 'KO-03' | 'KO-04';
        const autoRes = assignKnockoutMatch(rawCode, undefined, undefined, undefined, undefined, 'Infinity Esports Arena', true);
        if (autoRes.success) {
          matches = getStoredMatches();
          matchIndex = matches.findIndex(
            (m) => m.id === autoRes.match?.id || m.formattedMatchNumber === rawCode || m.id === matchId
          );
        }
      }

      // Check if this is a Double Elimination or Grand Final bracket match
      if (matchIndex === -1) {
        const bracketMatches = getStoredBracketMatches();
        const bKey = Object.keys(bracketMatches).find(
          (k) =>
            k === matchId ||
            bracketMatches[k].id === matchId ||
            bracketMatches[k].formattedMatchNumber === matchId ||
            (matchId === 'UB-01' && k === 'UB-M1') ||
            (matchId === 'UB-02' && k === 'UB-M2') ||
            (matchId === 'UB-03' && k === 'UB-M3') ||
            (matchId === 'UB FINAL' && k === 'UB-M3') ||
            (matchId === 'LB-01' && k === 'LB-M4') ||
            (matchId === 'LB-02' && k === 'LB-M5') ||
            (matchId === 'LB FINAL' && k === 'LB-M5') ||
            (matchId === 'GF' && k === 'GF-M6') ||
            (matchId === 'GF-01' && k === 'GF-M6') ||
            (matchId === 'GRAND FINAL' && k === 'GF-M6')
        );

        if (bKey && bracketMatches[bKey]) {
          bracketMatches[bKey].isPublished = true;
          const seeds = getActiveBracketSeeds();
          const computed = computeDoubleEliminationBracket(bracketMatches, seeds);
          // Crucial: preserve isPublished flags on ALL matches from bracketMatches
          for (const k of Object.keys(computed.allMatches)) {
            if (bracketMatches[k]?.isPublished !== undefined) {
              computed.allMatches[k].isPublished = Boolean(bracketMatches[k].isPublished);
            }
          }
          computed.allMatches[bKey].isPublished = true;
          saveStoredBracketMatches(computed.allMatches);

          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('wow_double_elim_updated', { detail: computed.allMatches }));
            window.dispatchEvent(new CustomEvent('wow_bracket_updated', { detail: computed.allMatches }));
          }

          const bMatch = computed.allMatches[bKey];

          const regA = findCaptain(bMatch.teamA);
          const regB = findCaptain(bMatch.teamB);
          let emailsSent = 0;

          const isGrandFinal = bMatch.bracketType === 'GRAND_FINAL';
          const isDoubleElim = bMatch.bracketType === 'UPPER' || bMatch.bracketType === 'LOWER';
          const stageDisplay = isGrandFinal ? 'GRAND FINAL' : (bMatch.roundName || 'DOUBLE ELIMINATION PLAYOFFS');
          const formatDisplay = isGrandFinal ? 'BO5' : (bMatch.format || 'BO3');
          const groupOrBracketDesc = isGrandFinal ? 'Grand Final' : 'Playoff Bracket';
          const venueDisplay = (bMatch as any).venue || 'Infinity Esports Arena';

          if (regA?.captainEmail) {
            try {
              const emailA = generateMatchScheduledEmail({
                captainName: regA.captainName,
                captainEmail: regA.captainEmail,
                teamA: bMatch.teamA.name,
                teamB: bMatch.teamB.name,
                stageName: stageDisplay,
                groupOrBracket: groupOrBracketDesc,
                format: formatDisplay,
                date: bMatch.date || 'OCT 2026',
                time: bMatch.time || '18:00',
                venue: venueDisplay,
              });
              const resA = await dispatchEmailNotification({
                to: regA.captainEmail,
                subject: emailA.subject,
                htmlContent: emailA.htmlContent,
                textContent: emailA.textContent,
                type: 'MATCH_SCHEDULED',
                teamName: bMatch.teamA.name,
                registrationId: regA.registrationId,
                eventId: `MATCH_PUBLISHED:${bMatch.id}:${regA.captainEmail}:${Date.now()}`,
                force: true,
                matchDetails: {
                  matchId: bMatch.id,
                  teamA: bMatch.teamA.name,
                  teamB: bMatch.teamB.name,
                  stageName: stageDisplay,
                  groupOrBracket: groupOrBracketDesc,
                  format: formatDisplay,
                  date: bMatch.date || 'OCT 2026',
                  time: bMatch.time || '18:00',
                  venue: venueDisplay,
                },
              });
              if (resA.success || resA.status === 'SENT' || resA.status === 'QUEUED') {
                emailsSent++;
              }
            } catch (e) {
              console.warn('Failed to send playoff announcement to Team A captain:', e);
            }
          }

          if (regB?.captainEmail) {
            try {
              const emailB = generateMatchScheduledEmail({
                captainName: regB.captainName,
                captainEmail: regB.captainEmail,
                teamA: bMatch.teamA.name,
                teamB: bMatch.teamB.name,
                stageName: stageDisplay,
                groupOrBracket: groupOrBracketDesc,
                format: formatDisplay,
                date: bMatch.date || 'OCT 2026',
                time: bMatch.time || '18:00',
                venue: venueDisplay,
              });
              const resB = await dispatchEmailNotification({
                to: regB.captainEmail,
                subject: emailB.subject,
                htmlContent: emailB.htmlContent,
                textContent: emailB.textContent,
                type: 'MATCH_SCHEDULED',
                teamName: bMatch.teamB.name,
                registrationId: regB.registrationId,
                eventId: `MATCH_PUBLISHED:${bMatch.id}:${regB.captainEmail}:${Date.now()}`,
                force: true,
                matchDetails: {
                  matchId: bMatch.id,
                  teamA: bMatch.teamA.name,
                  teamB: bMatch.teamB.name,
                  stageName: stageDisplay,
                  groupOrBracket: groupOrBracketDesc,
                  format: formatDisplay,
                  date: bMatch.date || 'OCT 2026',
                  time: bMatch.time || '18:00',
                  venue: venueDisplay,
                },
              });
              if (resB.success || resB.status === 'SENT' || resB.status === 'QUEUED') {
                emailsSent++;
              }
            } catch (e) {
              console.warn('Failed to send playoff announcement to Team B captain:', e);
            }
          }

          setEmailOutbox(readFromStorage<EmailLogEntry[]>(LS_EMAIL_OUTBOX_KEY, []));

          // Requirement 16: Double Elimination & Grand Final Admin Notification on Match Publication
          if (isDoubleElim || isGrandFinal) {
            try {
              const adminAlert = generateAdminAlertEmail({
                subject: isGrandFinal
                  ? `Grand Final Match Published: ${bMatch.teamA.name} vs ${bMatch.teamB.name} (BO5)`
                  : `Double Elimination Match Published: ${bMatch.teamA.name} vs ${bMatch.teamB.name} (${formatDisplay})`,
                title: isGrandFinal
                  ? 'GRAND FINAL CHAMPIONSHIP MATCH PUBLISHED'
                  : 'DOUBLE ELIMINATION PLAYOFF MATCH PUBLISHED',
                lines: [
                  `Match: ${bMatch.formattedMatchNumber || bKey}`,
                  `Round: ${stageDisplay}`,
                  `Matchup: ${bMatch.teamA.name} vs ${bMatch.teamB.name}`,
                  `Format: ${formatDisplay}`,
                  `Date & Time: ${bMatch.date || 'OCT 2026'} at ${bMatch.time || '18:00'}`,
                  `Captains Notified: ${emailsSent} delivered`,
                  `Published By: ${session.user.name} (${session.user.email})`,
                ],
              });
              await dispatchEmailNotification({
                to: adminAlert.to,
                subject: adminAlert.subject,
                htmlContent: adminAlert.htmlContent,
                textContent: adminAlert.textContent,
                type: 'ADMIN_ALERT',
                teamName: `${bMatch.teamA.name} vs ${bMatch.teamB.name}`,
                eventId: `MATCH_PUBLISHED:${bMatch.id}:ADMIN`,
                force: true,
              });
            } catch (e) {
              console.warn('Admin alert for double elim / grand final publish notice error:', e);
            }
          }

          recordAuditLog({
            adminEmail: session.user.email,
            adminName: session.user.name,
            adminRole: session.user.role,
            action: 'PUBLISH_MATCH',
            target: `${bMatch.formattedMatchNumber || bKey} (${bMatch.teamA.name} vs ${bMatch.teamB.name})`,
            newResult: `Playoff fixture published to public schedule. Dispatched ${emailsSent} captain notification(s).`,
          });

          notifyAdminStateChange();
          return { success: true, emailsSent };
        }

        return { success: false, error: 'Match not found.' };
      }

      let match = matches[matchIndex];

      // If teamA or teamB is a generic placeholder in a knockout match, auto-resolve from group standings
      if (
        match.stage === 'KNOCKOUT_STAGE' &&
        (!match.teamA?.id || match.teamA.name.startsWith('Qualified') || !match.teamB?.id || match.teamB.name.startsWith('Qualified'))
      ) {
        try {
          const registeredTeams = getRegisteredTournamentTeams(true);
          const grpStandings = calculateGroupStandings(registeredTeams, matches);
          const koPairings = generateKnockoutPairings(grpStandings);
          const rawCode = match.formattedMatchNumber || match.id.replace('KNOCKOUT-', '');
          const pair = koPairings.find((p) => p.matchCode === rawCode);
          if (pair?.teamA && (!match.teamA?.id || match.teamA.name.startsWith('Qualified'))) {
            match.teamA = {
              id: pair.teamA.id,
              name: pair.teamA.name,
              tag: pair.teamA.tag,
              initials: pair.teamA.initials || pair.teamA.tag,
              logoUrl: pair.teamA.logoUrl,
            };
          }
          if (pair?.teamB && (!match.teamB?.id || match.teamB.name.startsWith('Qualified'))) {
            match.teamB = {
              id: pair.teamB.id,
              name: pair.teamB.name,
              tag: pair.teamB.tag,
              initials: pair.teamB.initials || pair.teamB.tag,
              logoUrl: pair.teamB.logoUrl,
            };
          }
        } catch {
          // ignore
        }
      }

      let regA = findCaptain(match.teamA);
      let regB = findCaptain(match.teamB);

      // If a knockout team can't be identified, its captain is simply not emailed.
      // (Never substitute another team's captain.)

      const updatedMatch: TournamentMatch = {
        ...match,
        isPublished: true,
        status: match.status === 'UPCOMING' ? 'SCHEDULED' : match.status,
      };

      matches[matchIndex] = updatedMatch;
      saveStoredMatches(matches);

      let emailsSent = 0;

      const stageDisplay =
        match.stage === 'KNOCKOUT_STAGE'
          ? `KNOCKOUT STAGE — ${match.formattedMatchNumber || 'BO3'}`
          : match.stage === 'GROUP_STAGE'
          ? 'GROUP STAGE MATCH'
          : match.stageLabel ? match.stageLabel.toUpperCase() : 'TOURNAMENT PLAYOFFS';

      const groupOrBracketDesc =
        match.stage === 'KNOCKOUT_STAGE'
          ? 'Knockout Stage (Round of 8)'
          : match.group
          ? `Group ${match.group}`
          : match.stageLabel || 'Playoffs';

      // Requirement 9: When a Group Stage match is published, DO NOT send an email notification.
      // Requirement 10: Starting from Knockout Stage, send captain notifications to both participating teams.
      if (match.stage !== 'GROUP_STAGE') {
        if (regA?.captainEmail) {
          try {
            const emailA = generateMatchScheduledEmail({
              captainName: regA.captainName,
              captainEmail: regA.captainEmail,
              teamA: match.teamA.name,
              teamB: match.teamB.name,
              stageName: stageDisplay,
              groupOrBracket: groupOrBracketDesc,
              format: match.format || 'BO3',
              date: match.displayDate || match.date || 'OCT 2026',
              time: match.time || '18:00',
              venue: match.venue || 'Infinity Esports Arena',
            });

            await dispatchEmailNotification({
              to: regA.captainEmail,
              subject: emailA.subject,
              htmlContent: emailA.htmlContent,
              textContent: emailA.textContent,
              type: 'MATCH_SCHEDULED',
              teamName: match.teamA.name,
              registrationId: regA.registrationId,
              eventId: `MATCH_PUBLISHED:${match.id}:${regA.captainEmail}`,
              matchDetails: {
                matchId: match.id,
                teamA: match.teamA.name,
                teamB: match.teamB.name,
                stageName: stageDisplay,
                groupOrBracket: groupOrBracketDesc,
                format: match.format || 'BO3',
                date: match.displayDate || match.date || 'OCT 2026',
                time: match.time || '18:00',
                venue: match.venue || 'Infinity Esports Arena',
              },
            });
            emailsSent++;
          } catch (e) {
            console.warn('Failed to send match email to Team A captain:', e);
          }
        }

        if (regB?.captainEmail) {
          try {
            const emailB = generateMatchScheduledEmail({
              captainName: regB.captainName,
              captainEmail: regB.captainEmail,
              teamA: match.teamA.name,
              teamB: match.teamB.name,
              stageName: stageDisplay,
              groupOrBracket: groupOrBracketDesc,
              format: match.format || 'BO3',
              date: match.displayDate || match.date || 'OCT 2026',
              time: match.time || '18:00',
              venue: match.venue || 'Infinity Esports Arena',
            });

            await dispatchEmailNotification({
              to: regB.captainEmail,
              subject: emailB.subject,
              htmlContent: emailB.htmlContent,
              textContent: emailB.textContent,
              type: 'MATCH_SCHEDULED',
              teamName: match.teamB.name,
              registrationId: regB.registrationId,
              eventId: `MATCH_PUBLISHED:${match.id}:${regB.captainEmail}`,
              matchDetails: {
                matchId: match.id,
                teamA: match.teamA.name,
                teamB: match.teamB.name,
                stageName: stageDisplay,
                groupOrBracket: groupOrBracketDesc,
                format: match.format || 'BO3',
                date: match.displayDate || match.date || 'OCT 2026',
                time: match.time || '18:00',
                venue: match.venue || 'Infinity Esports Arena',
              },
            });
            emailsSent++;
          } catch (e) {
            console.warn('Failed to send match email to Team B captain:', e);
          }
        }

        // Dispatch Admin Match Publish Alert (For Knockout Stage only, NEVER for Group Stage)
        try {
          const adminAlert = generateAdminAlertEmail({
            subject: `Match Published: ${match.teamA.name} vs ${match.teamB.name} (${match.format || 'BO3'})`,
            title: 'MATCH FIXTURE PUBLISHED TO PUBLIC SCHEDULE',
            lines: [
              `Match: ${updatedMatch.formattedMatchNumber || match.formattedMatchNumber || match.id}`,
              `Matchup: ${match.teamA.name} vs ${match.teamB.name}`,
              `Stage: ${match.stageLabel || match.stage} (${match.group ? `Group ${match.group}` : 'Playoffs'})`,
              `Format: ${match.format || 'BO3'}`,
              `Date & Time: ${match.displayDate || match.date} at ${match.time}`,
              `Captains Notified: ${emailsSent} delivered`,
              `Published By: ${session.user.name} (${session.user.email})`,
            ],
          });
          dispatchEmailNotification({
            to: adminAlert.to,
            subject: adminAlert.subject,
            htmlContent: adminAlert.htmlContent,
            textContent: adminAlert.textContent,
            type: 'ADMIN_ALERT',
            teamName: `${match.teamA.name} vs ${match.teamB.name}`,
            eventId: `MATCH_PUBLISHED:${match.id}:ADMIN`,
          }).catch((e) => console.warn('Admin match publish alert notice:', e));
        } catch (adminMailErr) {
          console.warn('Admin publish alert notice error:', adminMailErr);
        }
      }

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'PUBLISH_MATCH',
        target: `${updatedMatch.formattedMatchNumber || match.id} (${match.teamA.name} vs ${match.teamB.name})`,
        newResult: `Match published to public schedule. Dispatched ${emailsSent} captain notification(s) & admin notice.`,
      });

      notifyAdminStateChange();
      return { success: true, emailsSent };
    },
    [session, recordEmailLog, recordAuditLog, assignKnockoutMatch]
  );

  /**
   * Update match schedule details (Date, Time, Venue)
   * Supports:
   * 1. Group stage matches (GM-A-01, M01-GRP-A, etc.)
   * 2. Knockout stage matches (KO-01 to KO-04, KNOCKOUT-KO-01, etc. - auto-creates if missing!)
   * 3. Double Elimination & Grand Final bracket matches (UB-M1, UB-M2, UB-M3, LB-M4, LB-M5, GF-M6, UB-01, LB-01, etc.)
   * Immediately synchronizes across localStorage and dispatches reactive events for published pages.
   */
  const updateMatchSchedule = useCallback(
    (
      matchId: string,
      updates: { date?: string; time?: string; venue?: string }
    ): { success: boolean; error?: string; match?: TournamentMatch } => {
      const cleanMid = (matchId || '').trim();
      if (!cleanMid) return { success: false, error: 'Invalid match ID' };

      // 1. Check if this is a Double Elimination Bracket match or Grand Final
      const bracketMatches = getStoredBracketMatches();
      const bKey = Object.keys(bracketMatches).find(
        (k) =>
          k === cleanMid ||
          bracketMatches[k]?.id === cleanMid ||
          bracketMatches[k]?.formattedMatchNumber === cleanMid ||
          (cleanMid === 'GF' && k === 'GF-M6') ||
          (cleanMid === 'GF-01' && k === 'GF-M6')
      );

      if (bKey && bracketMatches[bKey]) {
        if (updates.date) bracketMatches[bKey].date = updates.date;
        if (updates.time) bracketMatches[bKey].time = updates.time;
        if (updates.venue) (bracketMatches[bKey] as any).venue = updates.venue;
        saveStoredBracketMatches(bracketMatches);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('wow_double_elim_updated', { detail: bracketMatches }));
        }
      }

      // 2. Look up in stored tournament matches
      const matches = getStoredMatches();
      let matchIndex = matches.findIndex(
        (m) =>
          m.id === cleanMid ||
          m.formattedMatchNumber === cleanMid ||
          m.id === `KNOCKOUT-${cleanMid}` ||
          (cleanMid.startsWith('KO-') && m.formattedMatchNumber === cleanMid) ||
          (cleanMid.startsWith('KN-') && m.formattedMatchNumber === cleanMid) ||
          m.id.endsWith(cleanMid)
      );

      // 3. If not found in matches, check if it's a knockout match code like KO-01..KO-04
      if (matchIndex === -1 && (cleanMid.includes('KO-') || cleanMid.includes('KN-'))) {
        const numMatch = cleanMid.match(/\d+/);
        const koNum = numMatch ? numMatch[0] : '1';
        const koCode = `KO-${koNum.padStart(2, '0')}` as 'KO-01' | 'KO-02' | 'KO-03' | 'KO-04';
        const res = assignKnockoutMatch(
          koCode,
          undefined,
          undefined,
          updates.date,
          updates.time,
          updates.venue
        );
        if (res.match) {
          notifyAdminStateChange();
          return { success: true, match: res.match };
        }
      }

      if (matchIndex === -1) {
        if (bKey) {
          notifyAdminStateChange();
          return { success: true };
        }
        return { success: false, error: `Match ${matchId} not found.` };
      }

      const match = matches[matchIndex];
      const displayDate = updates.date ? formatMatchDateDisplay(updates.date) : match.displayDate;

      const updatedMatch: TournamentMatch = {
        ...match,
        ...(updates.date && { date: updates.date }),
        ...(updates.time && { time: updates.time }),
        ...(updates.venue && { venue: updates.venue }),
        displayDate: displayDate || match.displayDate,
      };

      matches[matchIndex] = updatedMatch;
      saveStoredMatches(matches);
      notifyAdminStateChange();
      return { success: true, match: updatedMatch };
    },
    [assignKnockoutMatch]
  );

  /**
   * Official Tie Break Procedure: Option 2 — Coin Toss (By Mutual Team Agreement)
   * Resolves a tie between two teams by recording coin toss outcome without awarding points or kills.
   * Super Admin has ability to change/override results.
   */
  const resolveTieByCoinToss = useCallback(
    (params: {
      group: 'A' | 'B' | 'C' | 'D';
      teamAId: string;
      teamBId: string;
      winnerId: string;
      loserId: string;
      coinSide: 'HEADS' | 'TAILS';
      confirmedByBothCaptains: boolean;
      notes?: string;
    }) => {
      const teamA = findTeamAnywhere(params.teamAId);
      const teamB = findTeamAnywhere(params.teamBId);
      const winner = findTeamAnywhere(params.winnerId);
      const loser = findTeamAnywhere(params.loserId);
      if (!teamA || !teamB || !winner || !loser) {
        return { success: false, error: 'One or more teams could not be found' };
      }

      const resolutionRecord = {
        id: `COIN-${params.group}-${Date.now()}`,
        group: params.group,
        teamAId: params.teamAId,
        teamBId: params.teamBId,
        winnerId: params.winnerId,
        winnerName: winner.name,
        loserId: params.loserId,
        loserName: loser.name,
        coinSide: params.coinSide,
        confirmedByBothCaptains: params.confirmedByBothCaptains,
        resolvedAt: new Date().toISOString(),
        resolvedBy: session?.user?.name || 'Super Admin',
        notes: params.notes,
      };

      try {
        const raw = safeGetItem('wow_tiebreak_resolutions');
        const list = raw ? JSON.parse(raw) : [];
        list.push(resolutionRecord);
        safeSetItem('wow_tiebreak_resolutions', JSON.stringify(list));
      } catch (err) {
        console.warn('Failed to save tie resolution record:', err);
      }

      recordAuditLog({
        adminEmail: session?.user?.email || 'admin@infinitylanka.lk',
        adminName: session?.user?.name || 'Tournament Administrator',
        adminRole: session?.user?.role || 'SUPER_ADMIN',
        action: 'RESOLVE_TIE' as any,
        target: `Group ${params.group} Tie Resolution (${teamA.name} vs ${teamB.name})`,
        newResult: `Resolved by Coin Toss (${params.coinSide}): ${winner.name} awarded qualification/seed over ${loser.name}. Mutual agreement confirmed. No points/kills awarded.`,
      });

      notifyAdminStateChange();
      return { success: true, resolution: resolutionRecord };
    },
    [session, findTeamAnywhere, recordAuditLog]
  );

  /**
   * Set Contenders for Finals (Last 4 Teams)
   */
  const setContendersForFinals = useCallback(
    (teamIds: string[]): { success: boolean } => {
      const allRegs = readFromStorage<RegisteredTeamRecord[]>(LS_REGISTRATIONS_KEY, []);
      const updated = allRegs.map((t) => ({
        ...t,
        isContenderForFinals: teamIds.includes(t.registrationId) || teamIds.includes(t.teamName),
      }));
      writeToStorage(LS_REGISTRATIONS_KEY, updated);
      setRegistrations(updated);
      if (typeof window !== 'undefined') {
        safeSetItem('wow_contenders_for_finals', JSON.stringify(teamIds));
        window.dispatchEvent(new CustomEvent('wow_registrations_updated'));
      }
      notifyAdminStateChange();
      return { success: true };
    },
    []
  );

  /**
   * Send Mailbox Announcement to Captains (Panel 6)
   */
  const sendTournamentAnnouncement = useCallback(
    async (params: {
      recipientType: 'ALL' | 'GROUP_A' | 'GROUP_B' | 'GROUP_C' | 'GROUP_D' | 'KNOCKOUT' | 'CONTENDERS' | 'GRAND_FINAL' | 'CUSTOM';
      teamIds?: string[];
      subject: string;
      messageBody: string;
      importantDate?: string;
      importantTime?: string;
      venue?: string;
      attachmentName?: string;
    }): Promise<{ success: boolean; sentCount?: number; error?: string }> => {
      if (!session) return { success: false, error: 'Unauthorized: Please log in as an administrator.' };

      const allRegs = readFromStorage<RegisteredTeamRecord[]>(LS_REGISTRATIONS_KEY, registrations);
      const approved = allRegs.filter((r) => r.status === 'APPROVED');

      let targets: RegisteredTeamRecord[] = [];

      switch (params.recipientType) {
        case 'ALL':
          targets = approved;
          break;
        case 'GROUP_A':
          targets = approved.filter((r) => r.group === 'A');
          break;
        case 'GROUP_B':
          targets = approved.filter((r) => r.group === 'B');
          break;
        case 'GROUP_C':
          targets = approved.filter((r) => r.group === 'C');
          break;
        case 'GROUP_D':
          targets = approved.filter((r) => r.group === 'D');
          break;
        case 'CONTENDERS':
          targets = approved.filter((r) => r.isContenderForFinals);
          break;
        case 'CUSTOM':
          if (params.teamIds?.length) {
            targets = approved.filter((r) => params.teamIds!.includes(r.registrationId));
          }
          break;
        default:
          targets = approved;
          break;
      }

      if (targets.length === 0) {
        return { success: false, error: 'No recipients matched the chosen audience filter.' };
      }

      let sentCount = 0;
      for (const t of targets) {
        if (!t.captainEmail) continue;
        try {
          const email = generateAnnouncementEmail({
            captainName: t.captainName,
            captainEmail: t.captainEmail,
            teamName: t.teamName,
            subject: params.subject,
            messageBody: params.messageBody,
            importantDate: params.importantDate,
            importantTime: params.importantTime,
            venue: params.venue,
            attachmentName: params.attachmentName,
          });

          await dispatchEmailNotification({
            to: t.captainEmail,
            subject: email.subject,
            htmlContent: email.htmlContent,
            textContent: email.textContent,
            type: 'ANNOUNCEMENT',
            teamName: t.teamName,
            registrationId: t.registrationId,
          });

          sentCount++;
        } catch (e) {
          console.warn(`Failed to dispatch announcement to ${t.captainEmail}:`, e);
        }
      }

      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'SEND_ANNOUNCEMENT',
        target: `${params.recipientType} (${sentCount} captains)`,
        newResult: `Announcement: "${params.subject}" successfully dispatched.`,
      });

      notifyAdminStateChange();
      return { success: true, sentCount };
    },
    [session, registrations, recordEmailLog, recordAuditLog]
  );

  return {
    session,
    isAuthenticated: Boolean(session && session.expiresAt > Date.now()),
    user: session?.user || null,
    role: session?.user?.role || null,
    settings,
    homepage,
    registrations,
    auditLogs,
    emailOutbox,
    login,
    logout,
    approveRegistration,
    assignTeamGroup,
    setTeamPlayerCardsVisible,
    retryApprovalEmail,
    rejectRegistration,
    disqualifyTeam,
    reinstateTeam,
    informTeamsOfGroups,
    resetAndSeed15Teams,
    deleteAllTeams,
    deleteTeam,
    updateSettings,
    togglePlayerPhotoRequirement,
    updateHomepageContent,
    saveMatchResult,
    createMatch,
    deleteMatch,
    unpublishMatch,
    duplicateMatch,
    moveMatchStage,
    changeMatchTeams,
    updateMatchDetails,
    assignTeamToMatch,
    createTiebreakerMatch,
    resolveTieByCoinToss,
    generateGroupMatches,
    publishMatch,
    updateMatchSchedule,
    assignKnockoutMatch,
    setContendersForFinals,
    simulateTournament,
    resetTournament,
    removeAllMatches,
    retryEmail,
    testEmailSystem,
    sendTournamentEmail,
    sendTournamentAnnouncement,
    reloadFromStorage,
  };
}
