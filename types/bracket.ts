/**
 * WHISPERS OF WAR — DOUBLE ELIMINATION BRACKET DATA MODELS (Part 5)
 * Structured models for Upper Bracket, Lower Bracket, Grand Finals,
 * automatic progression, and real-time referee score updates.
 */

export type BracketType = 'UPPER' | 'LOWER' | 'GRAND_FINAL';

export type BracketMatchStatus = 'UPCOMING' | 'LIVE' | 'COMPLETED' | 'WALKOVER';

export interface BracketTeamSlot {
  teamId?: string;
  name: string;
  tag?: string;
  logoUrl?: string;
  initials?: string;
  seedText?: string;
  sourcePlaceholder: string; // e.g. "Winner of Match 01" or "Group A #1"
  isDetermined: boolean;
  isWinner?: boolean;
  isEliminated?: boolean;
  points?: number;
  totalKills?: number;
  sourceCode?: string;
  standingRank?: number;
  isTopSeed?: boolean;
}

export interface BracketProgression {
  nextWinnerMatchId?: string;
  nextWinnerSlot?: 'teamA' | 'teamB';
  nextLoserMatchId?: string;
  nextLoserSlot?: 'teamA' | 'teamB';
  loserEliminated?: boolean;
  eliminationRank?: string; // e.g. "4th Place" or "3rd Place (Bronze)"
}

export interface BracketMatch {
  id: string; // e.g. "UB-M1", "LB-M4", "GF-M6"
  matchNumber: number; // 1, 2, 3, 4, 5, 6
  formattedMatchNumber: string; // "MATCH 01", "MATCH 02", etc.
  roundId: string; // "UB_SEMIS", "UB_FINAL", "LB_ROUND1", "LB_FINAL", "GRAND_FINAL"
  roundName: string; // "UPPER BRACKET — SEMIFINAL", etc.
  bracketType: BracketType;
  teamA: BracketTeamSlot;
  teamB: BracketTeamSlot;
  scoreA: number; // 0, 1, 2, 3
  scoreB: number; // 0, 1, 2, 3
  totalKillsA?: number;
  totalKillsB?: number;
  format: 'BO3' | 'BO5';
  status: BracketMatchStatus;
  winner?: BracketTeamSlot;
  loser?: BracketTeamSlot;
  winnerId?: string;
  loserId?: string;
  nextWinnerMatch?: string; // ID of downstream match for winner
  nextLoserMatch?: string; // ID of downstream match for loser (or null if eliminated)
  progression: BracketProgression;
  scheduledAt: string; // ISO date string or formatted date
  date: string; // "OCT 01, 2026"
  time: string; // "17:00"
  timezone: 'Asia/Colombo';
  isWalkover?: boolean;
  walkoverWinnerId?: string;
  isPublished?: boolean;
  venue?: string;
  notes?: string;
}

export interface BracketRound {
  id: string;
  name: string;
  subtitle?: string;
  bracketType: BracketType;
  order: number;
  matches: BracketMatch[];
}

export interface DoubleEliminationBracket {
  id: string;
  title: string;
  tournamentName: string;
  upperRounds: BracketRound[];
  lowerRounds: BracketRound[];
  grandFinalRound: BracketRound;
  allMatches: Record<string, BracketMatch>;
  champion?: BracketTeamSlot;
  runnerUp?: BracketTeamSlot;
  thirdPlace?: BracketTeamSlot;
  fourthPlace?: BracketTeamSlot;
  lastUpdated: string;
}
