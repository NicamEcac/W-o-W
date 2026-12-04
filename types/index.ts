/**
 * WHISPERS OF WAR — Domain Type Definitions
 * Foundation for future parts (Registration, Brackets, Matches, Standings, Admin)
 */

export type NavigationItemKey =
  | 'HOME'
  | 'MATCHES'
  | 'BRACKETS'
  | 'STANDINGS'
  | 'RULES'
  | 'REGISTER'
  | 'ADMIN'
  | 'TEAMS';

export interface NavigationItem {
  id: string;
  key: NavigationItemKey;
  label: string;
  href: string;
  badge?: string;
  isAction?: boolean;
}

export type TournamentStatus =
  | 'UPCOMING'
  | 'REGISTRATION_OPEN'
  | 'REGISTRATION_CLOSED'
  | 'IN_PROGRESS'
  | 'COMPLETED';

export type TournamentStage =
  | 'GROUP_STAGE'
  | 'KNOCKOUT_STAGE'
  | 'DOUBLE_ELIMINATION'
  | 'GRAND_FINALS'
  | 'QUARTER_FINALS'
  | 'SEMI_FINALS'
  | 'FINAL_FOUR';

export type MatchFormat = 'BO1' | 'BO3' | 'BO5';

export type MatchStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'LIVE'
  | 'COMPLETED'
  | 'ARCHIVED'
  | 'UPCOMING'
  | 'SCHEDULED'
  | 'POSTPONED'
  | 'WALKOVER'
  | 'CANCELLED';

/** Helper to determine if a match has finished and has valid final scores */
export function isMatchCompleted(status: MatchStatus | string): boolean {
  return status === 'COMPLETED' || status === 'WALKOVER';
}

/** Helper to determine if a match is publicly visible on the schedule */
export function isMatchPublic(status: MatchStatus | string, isPublished?: boolean): boolean {
  if (status === 'DRAFT') return false;
  if (isPublished === false) return false;
  return true;
}

export interface GameScore {
  gameNumber: 1 | 2 | 3;
  scoreA: number; // Kills scored by Team A
  scoreB: number; // Kills scored by Team B
  duration?: string; // e.g. "14:28"
  winnerId: string;
}

export interface TournamentMatch {
  id: string;
  matchNumber: number;
  formattedMatchNumber: string; // e.g. "MATCH 01"
  stage: TournamentStage;
  stageLabel: string; // e.g. "Group A" or "Knockout KN-01"
  group?: 'A' | 'B' | 'C' | 'D';
  date: string; // ISO date string or formatted date "2026-09-20"
  displayDate: string; // "SEPTEMBER 20"
  time: string; // "19:00"
  venue?: string; // e.g. "Infinity Esports Arena"
  isPublished?: boolean;
  teamA: {
    id: string;
    name: string;
    tag: string;
    logoUrl?: string;
    initials: string;
  };
  teamB: {
    id: string;
    name: string;
    tag: string;
    logoUrl?: string;
    initials: string;
  };
  seriesScoreA: number; // 0, 1, 2, 3
  seriesScoreB: number; // 0, 1, 2, 3
  format: MatchFormat;
  status: MatchStatus;
  isTiebreaker?: boolean;
  isWalkover?: boolean;
  walkoverWinnerId?: string;
  games: GameScore[];
  totalKillsA: number;
  totalKillsB: number;
  winnerId?: string;
  loserId?: string;
  streamUrl?: string;
  notes?: string;
}

export interface CombinedStanding {
  rank: number;
  teamId: string;
  teamName: string;
  teamTag: string;
  logoUrl?: string;
  initials: string;
  group?: 'A' | 'B' | 'C' | 'D';
  played: number;
  wins: number;
  losses: number;
  ties: number;
  points: number;
  gameWins: number;
  gameLosses: number;
  gameDifferential: number;
  kills: number;
  isQualifiedKnockouts: boolean;
  tieBreakReason?: string;
  randomDrawAudit?: string;
}

export interface GroupStanding {
  rank: number;
  teamId: string;
  teamName: string;
  teamTag: string;
  logoUrl?: string;
  initials: string;
  group: 'A' | 'B' | 'C' | 'D';
  played: number;
  wins: number;
  losses: number;
  gameWins: number;
  gameLosses: number;
  gameDifferential: number; // gameWins - gameLosses
  kills: number;
  points: number;
  isQualified: boolean; // Top 2 qualify
  tieBreakReason?: string;
  randomDrawAudit?: string;
}

export interface KnockoutMatchPairing {
  id: string;
  matchCode: 'KN-01' | 'KN-02' | 'KN-03' | 'KN-04' | 'KN-05' | 'KN-06' | 'GF' | string;
  title: string;
  stageName: string;
  teamASeedText: string;
  teamBSeedText: string;
  teamA?: {
    id: string;
    name: string;
    tag: string;
    logoUrl?: string;
    initials: string;
  };
  teamB?: {
    id: string;
    name: string;
    tag: string;
    logoUrl?: string;
    initials: string;
  };
  winnerAdvancementText: string;
  scheduledDate: string;
  scheduledTime: string;
  format: 'BO3';
}

export interface TeamMember {
  id: string;
  inGameName: string;
  inGameId: string;
  zoneId: string;
  role: 'CAPTAIN' | 'MEMBER' | 'SUBSTITUTE';
  avatarUrl?: string;
}

export interface Team {
  id: string;
  name: string;
  tag: string;
  logoUrl?: string;
  captainName: string;
  captainContact: string;
  captainDiscord?: string;
  members: TeamMember[];
  seed?: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  registeredAt: string;
}

export interface MatchTeamInfo {
  teamId: string;
  name: string;
  tag: string;
  logoUrl?: string;
  score: number;
  winner?: boolean;
}

export interface Match {
  id: string;
  tournamentId: string;
  stage: string;
  roundName: string;
  team1: MatchTeamInfo;
  team2: MatchTeamInfo;
  bestOf: 1 | 3 | 5 | 7;
  status: MatchStatus;
  scheduledTime: string;
  streamUrl?: string;
}

export interface StandingRow {
  rank: number;
  teamId: string;
  teamName: string;
  teamTag: string;
  played: number;
  won: number;
  lost: number;
  gameDifferential: number;
  points: number;
  streak: string;
}

export interface BracketNode {
  id: string;
  roundIndex: number;
  matchIndex: number;
  match?: Match;
  nextMatchId?: string;
}

export type StatusBadgeVariant =
  | 'live'
  | 'upcoming'
  | 'completed'
  | 'open'
  | 'closed'
  | 'pending'
  | 'neutral';

export type MLBBLaneRole =
  | 'Gold Lane'
  | 'EXP Lane'
  | 'Mid Lane'
  | 'Roamer'
  | 'Jungler'
  | 'Substitute';

export const MLBB_MAIN_ROLES: MLBBLaneRole[] = [
  'Gold Lane',
  'EXP Lane',
  'Mid Lane',
  'Roamer',
  'Jungler',
];

export const MLBB_ALL_ROLES: MLBBLaneRole[] = [
  'Gold Lane',
  'EXP Lane',
  'Mid Lane',
  'Roamer',
  'Jungler',
  'Substitute',
];

/**
 * Whispers of War — Team Registration System Types (Part 3)
 */
export interface RegistrationPlayerInput {
  realName: string;
  ign: string;
  mlbbId: string;
  lane?: MLBBLaneRole | string;
  photoBase64?: string;
  photoFileName?: string;
  photoMimeType?: string;
  photoPreviewUrl?: string;
}

export interface RegistrationFormData {
  teamName: string;
  clanName?: string;
  teamLogoBase64?: string;
  teamLogoFileName?: string;
  teamLogoMimeType?: string;
  teamLogoPreviewUrl?: string;
  captainName: string;
  captainEmail: string;
  captainPhone: string;
  captainAltPhone: string;
  players: RegistrationPlayerInput[]; // Exactly 7 players: 0 = Captain, 1-4 = Main, 5-6 = Substitutes
}

export interface RegistrationResult {
  success: boolean;
  registrationId?: string;
  status?: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  submittedAt?: string;
  message?: string;
  errorCode?: string;
}

export interface TournamentCapacity {
  limit: number;
  approvedCount: number;
  registeredCount: number;
  totalSubmissionsCount?: number;
  isFull: boolean;
  remainingSlots: number;
}

export * from './bracket';

