/**
 * Where the tournament is right now, worked out from the published matches.
 * Used by the homepage (format timeline, hero, results).
 */
import { TournamentMatch, TournamentStage } from '@/types';
import { BracketMatch, BracketTeamSlot, DoubleEliminationBracket } from '@/types/bracket';
import { TOURNAMENT_TIMELINE, TournamentTimelineStage } from '@/lib/tournament';

const GRAND_FINAL_ID = 'GF-M6';

export function isFinished(m: { status?: string; isWalkover?: boolean }): boolean {
  return m.status === 'COMPLETED' || m.status === 'WALKOVER' || m.isWalkover === true;
}

function isKnockout(m: TournamentMatch): boolean {
  return String(m.stage || '').includes('KNOCKOUT') || /^(KO|KN)-/.test(m.formattedMatchNumber || '') || /^KNOCKOUT-/.test(m.id || '');
}

/**
 * Number of the active step in TOURNAMENT_TIMELINE:
 * 1 registration, 2 groups, 3 knockouts, 4 contenders, 5 double elimination, 6 grand final, 7 = all done.
 */
export function getActiveStep(matches: TournamentMatch[], bracket?: DoubleEliminationBracket | null): number {
  const bracketMatches = Object.values(bracket?.allMatches || {}).filter((m) => m?.isPublished === true);
  const grandFinal = bracketMatches.find((m) => m.id === GRAND_FINAL_ID);
  if (grandFinal) return isFinished(grandFinal) ? 7 : 6;
  if (bracketMatches.length > 0) return 5;

  const published = matches.filter((m) => m.isPublished === true);
  const knockouts = published.filter(isKnockout);
  if (knockouts.length >= 4 && knockouts.every(isFinished)) return 4;
  if (knockouts.length > 0) return 3;
  return published.length > 0 ? 2 : 1;
}

/** The timeline with each step marked done, active or still to come. */
export function getTimeline(activeStep: number): TournamentTimelineStage[] {
  return TOURNAMENT_TIMELINE.map((stage, i) => ({
    ...stage,
    status: i + 1 < activeStep ? 'COMPLETED' : i + 1 === activeStep ? 'IN_PROGRESS' : 'UPCOMING',
  }));
}

function slotToTeam(slot: BracketTeamSlot): TournamentMatch['teamA'] {
  const name = slot.name || slot.sourcePlaceholder || 'TBD';
  const tag = slot.tag || slot.initials || name.slice(0, 3).toUpperCase();
  return { id: slot.teamId || '', name, tag, initials: slot.initials || tag, logoUrl: slot.logoUrl };
}

/** A finals match in the same shape as group and knockout matches. */
export function bracketToMatch(m: BracketMatch): TournamentMatch {
  const isFinal = m.id === GRAND_FINAL_ID;
  return {
    id: m.id,
    matchNumber: 100 + m.matchNumber, // after every group and knockout match
    formattedMatchNumber: isFinal ? 'GRAND FINAL' : m.formattedMatchNumber,
    stage: (isFinal ? 'GRAND_FINALS' : 'DOUBLE_ELIMINATION') as TournamentStage,
    stageLabel: m.roundName,
    date: m.date,
    displayDate: m.date,
    time: m.time,
    isPublished: m.isPublished,
    teamA: slotToTeam(m.teamA),
    teamB: slotToTeam(m.teamB),
    seriesScoreA: m.scoreA,
    seriesScoreB: m.scoreB,
    format: m.format,
    status: m.status,
    isWalkover: m.isWalkover,
    walkoverWinnerId: m.walkoverWinnerId,
    winnerId: m.winnerId,
    games: [],
    totalKillsA: m.totalKillsA || 0,
    totalKillsB: m.totalKillsB || 0,
  };
}

function startTime(m: TournamentMatch): number {
  const iso = /^\d{4}-\d{2}-\d{2}/.test(m.date || '') ? m.date.slice(0, 10) : '';
  const t = Date.parse(iso && /^\d{2}:\d{2}$/.test(m.time || '') ? `${iso}T${m.time}:00` : `${iso || m.date} ${m.time}`);
  return isNaN(t) ? Date.parse(m.date) : t;
}

const STAGE_ORDER = (m: TournamentMatch) => (m.matchNumber > 100 ? 2 : isKnockout(m) ? 1 : 0);

/** Earliest first. Matches without a usable date are ordered by stage and match number. */
function byTime(a: TournamentMatch, b: TournamentMatch): number {
  const stage = STAGE_ORDER(a) - STAGE_ORDER(b);
  if (stage !== 0) return stage;
  const ta = startTime(a);
  const tb = startTime(b);
  if (!isNaN(ta) && !isNaN(tb) && ta !== tb) return ta - tb;
  return a.matchNumber - b.matchNumber;
}

export interface MatchFeed {
  live: TournamentMatch[];
  /** Newest first */
  results: TournamentMatch[];
  /** Soonest first */
  upcoming: TournamentMatch[];
}

/** Every published match from all stages, split for the homepage. */
export function getMatchFeed(matches: TournamentMatch[], bracket?: DoubleEliminationBracket | null): MatchFeed {
  const all = [
    ...matches.filter((m) => m.isPublished === true),
    ...Object.values(bracket?.allMatches || {})
      .filter((m) => m?.isPublished === true)
      .map(bracketToMatch),
  ]
    .filter((m) => !['DRAFT', 'CANCELLED', 'ARCHIVED'].includes(m.status))
    .sort(byTime);
  return {
    live: all.filter((m) => m.status === 'LIVE'),
    results: all.filter((m) => m.status !== 'LIVE' && isFinished(m)).reverse(),
    upcoming: all.filter((m) => m.status !== 'LIVE' && !isFinished(m)),
  };
}
