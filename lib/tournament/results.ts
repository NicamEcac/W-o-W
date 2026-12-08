/**
 * Rules shared by every screen that records a match result.
 */
import { MatchFormat, MatchStatus, TournamentMatch } from '@/types';

/** Every final score a series can end on. */
export function getValidScores(format?: MatchFormat | string): Array<[number, number]> {
  if (format === 'BO1') return [[1, 0], [0, 1]];
  if (format === 'BO5') return [[3, 0], [3, 1], [3, 2], [2, 3], [1, 3], [0, 3]];
  return [[2, 0], [2, 1], [1, 2], [0, 2]];
}

/** Returns a message if the score can't be a final score in this format. */
export function getScoreError(format: MatchFormat | string | undefined, scoreA: number, scoreB: number): string | null {
  const valid = getValidScores(format);
  if (valid.some(([a, b]) => a === scoreA && b === scoreB)) return null;
  const bestOf = format === 'BO1' ? 1 : format === 'BO5' ? 5 : 3;
  return `Not saved: a best-of-${bestOf} can't end ${scoreA}-${scoreB}. Choose ${valid.map((s) => s.join('-')).join(', ')}.`;
}

/** Score recorded for a walkover: 1-0 in the groups, 2-0 in a best-of-3, 3-0 in the Grand Final. */
export function getWalkoverScore(format: MatchFormat | string | undefined, teamAWins: boolean): [number, number] {
  const wins = format === 'BO1' ? 1 : format === 'BO5' ? 3 : 2;
  return teamAWins ? [wins, 0] : [0, wins];
}

/** Finals matches (UB-M1 ... GF-M6) are stored in the bracket, not in the match list. */
export function isBracketMatchId(id: string): boolean {
  return /^(UB|LB|GF)-M\d+$/.test(id);
}

/** A published match can't be a draft: give back its result, or mark it scheduled. */
export function getPublishedStatus(m: TournamentMatch): MatchStatus {
  if (m.status !== 'DRAFT' && m.status !== 'UPCOMING') return m.status;
  if (m.status === 'DRAFT' && m.winnerId && m.seriesScoreA !== m.seriesScoreB) {
    return m.isWalkover ? 'WALKOVER' : 'COMPLETED';
  }
  return 'SCHEDULED';
}

/** Registration IDs of the teams that won their knockout match. */
export function getKnockoutWinnerIds(matches: TournamentMatch[]): string[] {
  const ids = matches
    .filter((m) => m.stage === 'KNOCKOUT_STAGE' && (m.status === 'COMPLETED' || m.status === 'WALKOVER'))
    .map((m) => m.winnerId || (m.seriesScoreA > m.seriesScoreB ? m.teamA.id : m.teamB.id));
  return Array.from(new Set(ids.filter(Boolean)));
}

/** The 4 Contenders for Finals. Empty until all 4 knockout matches have a result. */
export function getContenderIds(matches: TournamentMatch[]): string[] {
  const knockouts = matches.filter((m) => m.stage === 'KNOCKOUT_STAGE' && !m.isTiebreaker);
  const isFinished = (m: TournamentMatch) => m.status === 'COMPLETED' || m.status === 'WALKOVER';
  if (knockouts.length < 4 || !knockouts.every(isFinished)) return [];
  const ids = getKnockoutWinnerIds(knockouts);
  return ids.length === 4 ? ids : [];
}

export interface SaveResultResponse {
  success: boolean;
  error?: string;
  /** What was saved, e.g. "KO-01 saved: Alpha 2-1 Bravo." */
  summary?: string;
  emailsSent?: number;
  /** One line per captain who wasn't emailed, with the reason */
  emailProblems?: string[];
}

/** The pop-up message for a save. */
export function describeSave(res: SaveResultResponse): { type: 'success' | 'error'; message: string } {
  if (!res.success) return { type: 'error', message: res.error || 'Not saved. Please try again.' };
  const sent = res.emailsSent || 0;
  const problems = res.emailProblems || [];
  if (problems.length > 0) {
    return {
      type: 'error',
      message: `${res.summary} Result emails sent: ${sent} of ${sent + problems.length}. ${problems.join(' ')}`,
    };
  }
  return {
    type: 'success',
    message: `${res.summary} ${sent > 0 ? `Result emails sent to ${sent} captain${sent === 1 ? '' : 's'}.` : 'No emails sent.'}`,
  };
}
