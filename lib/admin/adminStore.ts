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
  RejectionReasonOption,
} from '@/types/admin';
import { TournamentMatch } from '@/types';
import { authenticateAdmin, hasPermission } from '@/lib/auth';
import { generateApprovalEmail, generateRejectionEmail } from '@/lib/email';
import { getStoredMatches, saveStoredMatches } from '@/lib/tournament/store';
import { calculateGroupStandings } from '@/lib/tournament/scoring';
import { OFFICIAL_TEAMS } from '@/lib/tournament/scheduleData';
import { updateBracketWithMatchResult } from '@/lib/tournament/bracketStore';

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
};

export const DEFAULT_HOMEPAGE: HomepageContent = {
  heroTitle: 'WHISPERS OF WAR',
  heroSubtitle: 'THE APEX MOBILE LEGENDS: BANG BANG CHAMPIONSHIP',
  announcement: 'OFFICIAL TOURNAMENT SANCTIONED BY INFINITY LK ESPORTS • SRI LANKA',
  countdownDate: '2026-10-20T18:00:00+05:30',
  registrationStatusText: 'OFFICIAL REGISTRATION PORTAL LIVE',
  featuredMessage: '16 elite squads will clash across 4 GSL groups and a double elimination final four bracket for national glory.',
};

// Seed sample registrations to allow testing right out of the box
export const INITIAL_REGISTRATIONS: RegisteredTeamRecord[] = [
  {
    registrationId: 'WOW-2026-001',
    teamName: 'Aethelgard Pride',
    clanName: 'AETHEL',
    captainName: 'Dinuka Silva',
    captainEmail: 'dinuka.silva@gmail.com',
    captainPhone: '+94 77 123 4567',
    captainAltPhone: '+94 71 987 6543',
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-10T14:32:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Dinuka Silva', ign: 'AETH • King', mlbbId: '104829104 (2510)' },
      { role: 'MEMBER', realName: 'Kavinda Perera', ign: 'AETH • Shadow', mlbbId: '294810294 (2510)' },
      { role: 'MEMBER', realName: 'Sahan Gunawardena', ign: 'AETH • Beast', mlbbId: '493019284 (2510)' },
      { role: 'MEMBER', realName: 'Naveen Jayakody', ign: 'AETH • Viper', mlbbId: '849201948 (2510)' },
      { role: 'MEMBER', realName: 'Asela Bandara', ign: 'AETH • Titan', mlbbId: '582910394 (2510)' },
      { role: 'SUBSTITUTE', realName: 'Omesh Rathnayake', ign: 'AETH • Sub1', mlbbId: '194820194 (2510)' },
      { role: 'SUBSTITUTE', realName: 'Praveen Dias', ign: 'AETH • Sub2', mlbbId: '394820194 (2510)' },
    ],
  },
  {
    registrationId: 'WOW-2026-002',
    teamName: 'Neon Valkyries',
    clanName: 'NEON',
    captainName: 'Minura Peiris',
    captainEmail: 'minura.peiris@outlook.com',
    captainPhone: '+94 76 543 2109',
    captainAltPhone: '+94 70 112 2334',
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-11T09:15:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Minura Peiris', ign: 'NEON • Valkyrie', mlbbId: '394820194 (2512)' },
      { role: 'MEMBER', realName: 'Charith Fernando', ign: 'NEON • Cyber', mlbbId: '849201934 (2512)' },
      { role: 'MEMBER', realName: 'Dhanushka Alwis', ign: 'NEON • Pulse', mlbbId: '294820193 (2512)' },
      { role: 'MEMBER', realName: 'Janith Mendis', ign: 'NEON • Spark', mlbbId: '948201938 (2512)' },
      { role: 'MEMBER', realName: 'Gayan Wickramasinghe', ign: 'NEON • Flash', mlbbId: '482019384 (2512)' },
      { role: 'SUBSTITUTE', realName: 'Roshan Fonseka', ign: 'NEON • Echo', mlbbId: '582019384 (2512)' },
      { role: 'SUBSTITUTE', realName: 'Nuwan Senaratne', ign: 'NEON • Nova', mlbbId: '782019384 (2512)' },
    ],
  },
  {
    registrationId: 'WOW-2026-003',
    teamName: 'Shadow Reapers',
    clanName: 'REAP',
    captainName: 'Thilina Bandara',
    captainEmail: 'thilina.b@gmail.com',
    captainPhone: '+94 75 998 8776',
    captainAltPhone: '+94 72 334 4556',
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-11T16:45:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Thilina Bandara', ign: 'REAP • Grim', mlbbId: '682910394 (2515)' },
      { role: 'MEMBER', realName: 'Shehan Alahakoon', ign: 'REAP • Scythe', mlbbId: '792019284 (2515)' },
      { role: 'MEMBER', realName: 'Dananjaya Silva', ign: 'REAP • Ghost', mlbbId: '893019284 (2515)' },
      { role: 'MEMBER', realName: 'Pasindu Jayalath', ign: 'REAP • Wraith', mlbbId: '102938475 (2515)' },
      { role: 'MEMBER', realName: 'Supun Madushanka', ign: 'REAP • Phantom', mlbbId: '203948576 (2515)' },
      { role: 'SUBSTITUTE', realName: 'Isuru Kumara', ign: 'REAP • Shiver', mlbbId: '304958677 (2515)' },
      { role: 'SUBSTITUTE', realName: 'Ruchira Ranasinghe', ign: 'REAP • Dusk', mlbbId: '405968788 (2515)' },
    ],
  },
  {
    registrationId: 'WOW-2026-004',
    teamName: 'Crimson Shogunate',
    clanName: 'SHOGUN',
    captainName: 'Akila Perera',
    captainEmail: 'akila.shogun@gmail.com',
    captainPhone: '+94 71 223 3445',
    captainAltPhone: '+94 78 667 7889',
    status: 'APPROVED',
    group: 'A',
    submittedAt: '2026-09-08T10:00:00.000Z',
    reviewedAt: '2026-09-09T11:00:00.000Z',
    reviewedBy: 'superadmin@whispersofwar.lk',
    players: [
      { role: 'CAPTAIN', realName: 'Akila Perera', ign: 'SHG • Ronin', mlbbId: '501928374 (2501)' },
      { role: 'MEMBER', realName: 'Hasitha Fernando', ign: 'SHG • Blade', mlbbId: '601928374 (2501)' },
      { role: 'MEMBER', realName: 'Chathura Senanayake', ign: 'SHG • Katana', mlbbId: '701928374 (2501)' },
      { role: 'MEMBER', realName: 'Ravindu Peiris', ign: 'SHG • Bushido', mlbbId: '801928374 (2501)' },
      { role: 'MEMBER', realName: 'Dimuthu Jayasuriya', ign: 'SHG • Daimyo', mlbbId: '901928374 (2501)' },
      { role: 'SUBSTITUTE', realName: 'Sameera Wijesinghe', ign: 'SHG • Ninja', mlbbId: '101928374 (2501)' },
      { role: 'SUBSTITUTE', realName: 'Anjana Dissanayake', ign: 'SHG • Kunoichi', mlbbId: '201928374 (2501)' },
    ],
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-001',
    adminEmail: 'superadmin@whispersofwar.lk',
    adminName: 'Nisal Fernando',
    adminRole: 'SUPER_ADMIN',
    action: 'APPROVE_REGISTRATION',
    target: 'WOW-2026-004 (Crimson Shogunate)',
    oldResult: 'Status: UNDER_REVIEW',
    newResult: 'Status: APPROVED • Assigned Group A',
    timestamp: '2026-09-09T11:00:00.000Z',
  },
  {
    id: 'aud-002',
    adminEmail: 'referee@whispersofwar.lk',
    adminName: 'Kasun Perera',
    adminRole: 'MATCH_ADMIN',
    action: 'UPDATE_MATCH_RESULT',
    target: 'MATCH 01 (APX vs VPS)',
    oldResult: 'Series: 0 - 0 • Status: UPCOMING',
    newResult: 'Series: 2 - 0 (APX Win) • Status: COMPLETED • Kills: 38 - 19',
    timestamp: '2026-09-09T18:45:00.000Z',
  },
];

// Helper to safely read from localStorage
function readFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (e) {
    console.warn(`Error reading ${key} from localStorage:`, e);
    return fallback;
  }
}

// Helper to write to localStorage
function writeToStorage<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Error writing ${key} to localStorage:`, e);
  }
}

// Custom event for cross-component reactive updates
const ADMIN_STATE_CHANGE_EVENT = 'wow_admin_state_changed';
const notifyAdminStateChange = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ADMIN_STATE_CHANGE_EVENT));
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
  const updatedLogs = [newEntry, ...currentLogs];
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
  const updated = [newEmail, ...currentOutbox];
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

  // 3. Registrations State
  const [registrations, setRegistrations] = useState<RegisteredTeamRecord[]>(() => {
    const stored = readFromStorage<RegisteredTeamRecord[]>(LS_REGISTRATIONS_KEY, []);
    if (!stored || stored.length === 0) {
      writeToStorage(LS_REGISTRATIONS_KEY, INITIAL_REGISTRATIONS);
      return INITIAL_REGISTRATIONS;
    }
    return stored;
  });

  // 4. Audit Logs State
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    const stored = readFromStorage<AuditLogEntry[]>(LS_AUDIT_LOGS_KEY, []);
    if (!stored || stored.length === 0) {
      writeToStorage(LS_AUDIT_LOGS_KEY, INITIAL_AUDIT_LOGS);
      return INITIAL_AUDIT_LOGS;
    }
    return stored;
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
    setRegistrations(readFromStorage<RegisteredTeamRecord[]>(LS_REGISTRATIONS_KEY, INITIAL_REGISTRATIONS));
    setAuditLogs(readFromStorage<AuditLogEntry[]>(LS_AUDIT_LOGS_KEY, INITIAL_AUDIT_LOGS));
    setEmailOutbox(readFromStorage<EmailLogEntry[]>(LS_EMAIL_OUTBOX_KEY, []));
  }, []);

  useEffect(() => {
    const handleSync = () => reloadFromStorage();
    window.addEventListener(ADMIN_STATE_CHANGE_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(ADMIN_STATE_CHANGE_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [reloadFromStorage]);

  // LOGIN FUNCTION
  const login = useCallback((email: string, password: string): { success: boolean; error?: string } => {
    const res = authenticateAdmin(email, password);
    if (!res.success || !res.user) {
      return { success: false, error: res.error || 'Authentication failed.' };
    }

    const newSession: AdminSession = {
      token: `wow_sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      user: res.user,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
    };

    writeToStorage(LS_ADMIN_SESSION_KEY, newSession);
    setSession(newSession);

    recordAuditLog({
      adminEmail: res.user.email,
      adminName: res.user.name,
      adminRole: res.user.role,
      action: 'ADMIN_LOGIN',
      target: `Portal Authentication`,
      newResult: `Logged in as ${res.user.role}`,
    });

    return { success: true };
  }, []);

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
    if (typeof window !== 'undefined') {
      localStorage.removeItem(LS_ADMIN_SESSION_KEY);
    }
    setSession(null);
    notifyAdminStateChange();
  }, [session]);

  // APPROVE REGISTRATION (Requirement 8 & 11)
  const approveRegistration = useCallback(
    (registrationId: string, assignedGroup: 'A' | 'B' | 'C' | 'D' = 'A'): { success: boolean; error?: string } => {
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

      const updatedTeam: RegisteredTeamRecord = {
        ...targetTeam,
        status: 'APPROVED',
        group: assignedGroup,
        reviewedAt,
        reviewedBy: session.user.email,
      };

      const nextRegistrations = [...registrations];
      nextRegistrations[teamIndex] = updatedTeam;
      writeToStorage(LS_REGISTRATIONS_KEY, nextRegistrations);
      setRegistrations(nextRegistrations);

      // Generate & log official approval email (Requirement 11)
      const emailPayload = generateApprovalEmail({
        captainName: targetTeam.captainName,
        captainEmail: targetTeam.captainEmail,
        teamName: targetTeam.teamName,
        teamLogoUrl: targetTeam.teamLogoUrl,
        registrationId: targetTeam.registrationId,
        group: assignedGroup,
      });

      recordEmailLog({
        from: emailPayload.from,
        to: emailPayload.to,
        subject: emailPayload.subject,
        type: 'APPROVAL',
        registrationId: targetTeam.registrationId,
        teamName: targetTeam.teamName,
        htmlContent: emailPayload.htmlContent,
      });

      // Record Audit Log (Requirement 18)
      recordAuditLog({
        adminEmail: session.user.email,
        adminName: session.user.name,
        adminRole: session.user.role,
        action: 'APPROVE_REGISTRATION',
        target: `${targetTeam.registrationId} (${targetTeam.teamName})`,
        oldResult: `Status: ${targetTeam.status}`,
        newResult: `Status: APPROVED • Assigned Group ${assignedGroup} • Email Dispatched`,
      });

      return { success: true };
    },
    [session, registrations]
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

      recordEmailLog({
        from: emailPayload.from,
        to: emailPayload.to,
        subject: emailPayload.subject,
        type: 'REJECTION',
        registrationId: targetTeam.registrationId,
        teamName: targetTeam.teamName,
        htmlContent: emailPayload.htmlContent,
      });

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
    [session, registrations]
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
        oldResult: `Limit: ${settings.teamLimit}, RegOpen: ${settings.registrationOpen}`,
        newResult: `Limit: ${updated.teamLimit}, RegOpen: ${updated.registrationOpen}, Date: ${updated.tournamentDate}`,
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

  // ATOMIC MATCH RESULT UPDATE (Requirements 12, 13, 14, 15, 16, 17)
  const saveMatchResult = useCallback(
    (params: {
      matchId: string;
      seriesScoreA: number;
      seriesScoreB: number;
      isWalkover?: boolean;
      walkoverWinnerId?: string;
      totalKillsA: number;
      totalKillsB: number;
      games?: TournamentMatch['games'];
      notes?: string;
    }): { success: boolean; error?: string } => {
      if (!session) {
        return { success: false, error: 'Unauthorized: Please log in as an administrator.' };
      }
      if (!hasPermission(session.user.role, 'ENTER_RESULTS')) {
        return { success: false, error: 'Permission Denied: You do not have permission to enter match results.' };
      }

      const matches = getStoredMatches();
      const matchIndex = matches.findIndex((m) => m.id === params.matchId);
      if (matchIndex === -1) {
        return { success: false, error: `Match ${params.matchId} not found.` };
      }

      const currentMatch = matches[matchIndex];

      // 1. BO3 VALIDATION (Requirement 14)
      if (!params.isWalkover) {
        const val = validateBO3Score(params.seriesScoreA, params.seriesScoreB);
        if (!val.valid) {
          return { success: false, error: val.error };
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

        if (winnerId === currentMatch.teamA.id) {
          effectiveScoreA = 2;
          effectiveScoreB = 0;
        } else {
          effectiveScoreA = 0;
          effectiveScoreB = 2;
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
        calculateGroupStandings(OFFICIAL_TEAMS, nextMatches);

        // C. Automatically update double elimination bracket if applicable
        updateBracketWithMatchResult(
          updatedMatch.id,
          updatedMatch.seriesScoreA,
          updatedMatch.seriesScoreB,
          updatedMatch.isWalkover,
          updatedMatch.winnerId
        );

        // D. Record Audit Log (Requirement 18)
        const oldSummary = `Series: ${currentMatch.seriesScoreA}-${currentMatch.seriesScoreB}, Status: ${currentMatch.status}`;
        const newSummary = params.isWalkover
          ? `WALKOVER awarded to ${winnerId === currentMatch.teamA.id ? currentMatch.teamA.name : currentMatch.teamB.name} (2-0, 0 kills)`
          : `Series: ${effectiveScoreA}-${effectiveScoreB}, Winner: ${winnerId === currentMatch.teamA.id ? currentMatch.teamA.name : currentMatch.teamB.name}, Kills: ${effectiveKillsA}-${effectiveKillsB}`;

        recordAuditLog({
          adminEmail: session.user.email,
          adminName: session.user.name,
          adminRole: session.user.role,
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
    rejectRegistration,
    updateSettings,
    updateHomepageContent,
    saveMatchResult,
    reloadFromStorage,
  };
}
