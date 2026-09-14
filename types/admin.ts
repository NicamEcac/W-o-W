/**
 * WHISPERS OF WAR — ADMIN DOMAIN & SECURITY TYPES (Part 6)
 * Role-based access control (RBAC), audit logging, and tournament configuration.
 */

export type AdminRole = 'SUPER_ADMIN' | 'MATCH_ADMIN';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  avatarUrl?: string;
  permissions: string[];
  createdAt: string;
  lastLogin?: string;
}

export interface AdminSession {
  token: string;
  user: AdminUser;
  expiresAt: number;
}

export type RegistrationReviewStatus = 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';

export type RejectionReasonOption =
  | 'Incomplete player information'
  | 'Invalid MLBB ID'
  | 'Invalid team information'
  | 'Roster issue'
  | 'Duplicate registration'
  | 'Registration requirements not met'
  | 'Tournament full'
  | 'Other';

export interface RegisteredTeamRecord {
  registrationId: string;
  teamName: string;
  clanName?: string;
  captainName: string;
  captainEmail: string;
  captainPhone: string;
  captainAltPhone: string;
  teamLogoUrl?: string;
  teamLogoBase64?: string;
  status: RegistrationReviewStatus;
  group?: 'A' | 'B' | 'C' | 'D';
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
  customRejectionNote?: string;
  players: {
    role: 'CAPTAIN' | 'MEMBER' | 'SUBSTITUTE';
    realName: string;
    ign: string;
    mlbbId: string;
    photoUrl?: string;
  }[];
}

export interface TournamentSettings {
  tournamentName: string;
  tournamentDate: string; // ISO string e.g. "2026-10-20T18:00:00+05:30"
  registrationOpen: boolean;
  teamLimit: number; // Default 16
  homepageAnnouncement: string;
  contactEmail: string; // infinitylanka.lk@gmail.com
  defaultMatchDuration: string; // e.g. "18:00"
}

export interface HomepageContent {
  heroTitle: string;
  heroSubtitle: string;
  announcement: string;
  countdownDate: string;
  registrationStatusText: string;
  featuredMessage: string;
}

export interface AuditLogEntry {
  id: string;
  adminEmail: string;
  adminName: string;
  adminRole: AdminRole;
  action:
    | 'UPDATE_MATCH_RESULT'
    | 'WALKOVER_DECLARED'
    | 'SCHEDULE_MATCH'
    | 'APPROVE_REGISTRATION'
    | 'REJECT_REGISTRATION'
    | 'UPDATE_SETTINGS'
    | 'UPDATE_HOMEPAGE'
    | 'ADMIN_LOGIN'
    | 'ADMIN_LOGOUT';
  target: string; // e.g. "MATCH 01 (APX vs VPS)" or "REG-2026-001 (Aethelgard Pride)"
  oldResult?: string;
  newResult?: string;
  details?: Record<string, unknown>;
  timestamp: string;
}

export interface EmailLogEntry {
  id: string;
  from: string; // infinitylanka.lk@gmail.com
  to: string; // Captain email
  subject: string;
  type: 'APPROVAL' | 'REJECTION';
  registrationId: string;
  teamName: string;
  sentAt: string;
  htmlContent: string;
}
