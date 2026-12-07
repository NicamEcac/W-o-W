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

export type RegistrationReviewStatus = 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'DISQUALIFIED';

export type RejectionReasonOption =
  | 'Incomplete player information'
  | 'Invalid MLBB ID'
  | 'Invalid team information'
  | 'Roster issue'
  | 'Duplicate registration'
  | 'Registration requirements not met'
  | 'Tournament full'
  | 'Other';

export type EmailStatus =
  | 'PENDING'
  | 'SENT'
  | 'FAILED'
  | 'QUOTA_EXCEEDED'
  | 'AUTHORIZATION_REQUIRED'
  | 'SKIPPED'
  | 'DUPLICATE'
  | 'QUEUED';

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
  disqualifiedAt?: string;
  disqualificationReason?: string;
  disqualifiedBy?: string;
  emailStatus?: EmailStatus;
  emailError?: string;
  isContenderForFinals?: boolean;
  isFinalist?: boolean;
  /** Super Admin switch: hide the swipeable player photo cards on this team's public page */
  hidePlayerCards?: boolean;
  players: {
    role: 'CAPTAIN' | 'MEMBER' | 'SUBSTITUTE';
    realName: string;
    ign: string;
    mlbbId: string;
    lane?: string;
    photoUrl?: string;
  }[];
}

export interface TournamentSettings {
  tournamentName: string;
  tournamentDate: string; // ISO string e.g. "2026-10-20T18:00:00+05:30"
  registrationOpen: boolean;
  /** When registration closes (ISO string with +05:30). Empty = no deadline. */
  registrationDeadline?: string;
  teamLimit: number; // Default 16
  homepageAnnouncement: string;
  contactEmail: string; // infinitylanka.lk@gmail.com
  defaultMatchDuration: string; // e.g. "18:00"
  groupsInformed?: boolean;
  groupsInformedAt?: string;
  /** Super Admin switch: visitors only see the looping intro */
  siteShutdown?: boolean;
  requirePlayerPhotos?: boolean; // Super Admin toggle: true = Mandatory, false/undefined = Optional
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
    | 'PUBLISH_MATCH'
    | 'UNPUBLISH_MATCH'
    | 'EDIT_MATCH'
    | 'DELETE_MATCH'
    | 'DUPLICATE_MATCH'
    | 'GENERATE_MATCHES'
    | 'SIMULATE_TOURNAMENT'
    | 'RESET_TOURNAMENT'
    | 'SEND_ANNOUNCEMENT'
    | 'APPROVE_REGISTRATION'
    | 'REJECT_REGISTRATION'
    | 'DISQUALIFY_TEAM'
    | 'REINSTATE_TEAM'
    | 'DELETE_TEAM'
    | 'DELETE_ALL_TEAMS'
    | 'INFORM_GROUPS'
    | 'UPDATE_SETTINGS'
    | 'UPDATE_HOMEPAGE'
    | 'DISPATCH_EMAIL'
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
  type:
    | 'APPROVAL'
    | 'REJECTION'
    | 'SUBMISSION_RECEIVED'
    | 'RECEIVED'
    | 'MATCH_SCHEDULED'
    | 'MATCH_WINNER'
    | 'MATCH_LOSER'
    | 'ANNOUNCEMENT'
    | 'ADMIN_ALERT'
    | 'GROUP_ASSIGNMENT'
    | 'DISQUALIFICATION'
    | 'TEST';
  registrationId: string;
  teamName: string;
  sentAt: string;
  dispatchedAt?: string;
  htmlContent: string;
  fullBody?: string;
  preview?: string;
  status?: EmailStatus | string;
  error?: string;
  errorMessage?: string;
  eventId?: string;
  eventType?: string;
  relatedMatch?: string;
  relatedTeam?: string;
}
