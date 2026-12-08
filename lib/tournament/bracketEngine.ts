/**
 * WHISPERS OF WAR — DOUBLE ELIMINATION BRACKET ENGINE (Part 5)
 * Pure, deterministic business logic handling automatic progression,
 * winner/loser slots, lower bracket drop-downs, and grand final championship crowning.
 */

import {
  BracketMatch,
  BracketTeamSlot,
  BracketRound,
  DoubleEliminationBracket,
} from '@/types/bracket';

export const INITIAL_FINAL_FOUR_SEEDS: BracketTeamSlot[] = [
  {
    teamId: '',
    name: 'TBD (Group A Winner)',
    tag: 'TBD',
    initials: 'TBD',
    seedText: 'Seed #1 • Group A Winner',
    sourcePlaceholder: 'Group A #1',
    isDetermined: false,
  },
  {
    teamId: '',
    name: 'TBD (Group B Winner)',
    tag: 'TBD',
    initials: 'TBD',
    seedText: 'Seed #2 • Group B Winner',
    sourcePlaceholder: 'Group B #1',
    isDetermined: false,
  },
  {
    teamId: '',
    name: 'TBD (Group C Winner)',
    tag: 'TBD',
    initials: 'TBD',
    seedText: 'Seed #3 • Group C Winner',
    sourcePlaceholder: 'Group C #1',
    isDetermined: false,
  },
  {
    teamId: '',
    name: 'TBD (Group D Winner)',
    tag: 'TBD',
    initials: 'TBD',
    seedText: 'Seed #4 • Group D Winner',
    sourcePlaceholder: 'Group D #1',
    isDetermined: false,
  },
];

/**
 * Creates canonical unplayed 6-match double elimination structure
 */
export function createDefaultBracketMatches(
  seeds: BracketTeamSlot[] = INITIAL_FINAL_FOUR_SEEDS
): Record<string, BracketMatch> {
  const seed1 = seeds[0];
  const seed2 = seeds[1];
  const seed3 = seeds[2];
  const seed4 = seeds[3];

  return {
    'UB-M1': {
      id: 'UB-M1',
      matchNumber: 1,
      formattedMatchNumber: 'UB-01',
      roundId: 'UB_01',
      roundName: 'UPPER BRACKET — UB-01',
      bracketType: 'UPPER',
      teamA: { ...seed1 },
      teamB: { ...seed4 },
      scoreA: 0,
      scoreB: 0,
      format: 'BO3',
      status: 'UPCOMING',
      isPublished: false,
      nextWinnerMatch: 'UB-M3',
      nextLoserMatch: 'LB-M4',
      progression: {
        nextWinnerMatchId: 'UB-M3',
        nextWinnerSlot: 'teamA',
        nextLoserMatchId: 'LB-M4',
        nextLoserSlot: 'teamA',
      },
      scheduledAt: '2026-10-01T17:00:00+05:30',
      date: 'OCT 01, 2026',
      time: '17:00',
      timezone: 'Asia/Colombo',
    },
    'UB-M2': {
      id: 'UB-M2',
      matchNumber: 2,
      formattedMatchNumber: 'UB-02',
      roundId: 'UB_02',
      roundName: 'UPPER BRACKET — UB-02',
      bracketType: 'UPPER',
      teamA: { ...seed2 },
      teamB: { ...seed3 },
      scoreA: 0,
      scoreB: 0,
      format: 'BO3',
      status: 'UPCOMING',
      isPublished: false,
      nextWinnerMatch: 'UB-M3',
      nextLoserMatch: 'LB-M4',
      progression: {
        nextWinnerMatchId: 'UB-M3',
        nextWinnerSlot: 'teamB',
        nextLoserMatchId: 'LB-M4',
        nextLoserSlot: 'teamB',
      },
      scheduledAt: '2026-10-01T19:30:00+05:30',
      date: 'OCT 01, 2026',
      time: '19:30',
      timezone: 'Asia/Colombo',
    },
    'UB-M3': {
      id: 'UB-M3',
      matchNumber: 3,
      formattedMatchNumber: 'UB FINAL',
      roundId: 'UB_FINAL',
      roundName: 'UPPER BRACKET — UB FINAL',
      bracketType: 'UPPER',
      teamA: {
        name: 'Winner of UB-01',
        sourcePlaceholder: 'Winner of UB-01',
        isDetermined: false,
      },
      teamB: {
        name: 'Winner of UB-02',
        sourcePlaceholder: 'Winner of UB-02',
        isDetermined: false,
      },
      scoreA: 0,
      scoreB: 0,
      format: 'BO3',
      status: 'UPCOMING',
      isPublished: false,
      nextWinnerMatch: 'GF-M6',
      nextLoserMatch: 'LB-M5',
      progression: {
        nextWinnerMatchId: 'GF-M6',
        nextWinnerSlot: 'teamA',
        nextLoserMatchId: 'LB-M5',
        nextLoserSlot: 'teamA',
      },
      scheduledAt: '2026-10-02T17:00:00+05:30',
      date: 'OCT 02, 2026',
      time: '17:00',
      timezone: 'Asia/Colombo',
    },
    'LB-M4': {
      id: 'LB-M4',
      matchNumber: 4,
      formattedMatchNumber: 'LB-01',
      roundId: 'LB_01',
      roundName: 'LOWER BRACKET — LB-01',
      bracketType: 'LOWER',
      teamA: {
        name: 'Loser of UB-01',
        sourcePlaceholder: 'Loser of UB-01',
        isDetermined: false,
      },
      teamB: {
        name: 'Loser of UB-02',
        sourcePlaceholder: 'Loser of UB-02',
        isDetermined: false,
      },
      scoreA: 0,
      scoreB: 0,
      format: 'BO3',
      status: 'UPCOMING',
      isPublished: false,
      nextWinnerMatch: 'LB-M5',
      progression: {
        nextWinnerMatchId: 'LB-M5',
        nextWinnerSlot: 'teamB',
        loserEliminated: true,
        eliminationRank: '4th Place',
      },
      scheduledAt: '2026-10-02T19:30:00+05:30',
      date: 'OCT 02, 2026',
      time: '19:30',
      timezone: 'Asia/Colombo',
    },
    'LB-M5': {
      id: 'LB-M5',
      matchNumber: 5,
      formattedMatchNumber: 'LB FINAL',
      roundId: 'LB_FINAL',
      roundName: 'LOWER BRACKET — LB FINAL',
      bracketType: 'LOWER',
      teamA: {
        name: 'Loser of UB Final',
        sourcePlaceholder: 'Loser of UB Final',
        isDetermined: false,
      },
      teamB: {
        name: 'Winner of LB-01',
        sourcePlaceholder: 'Winner of LB-01',
        isDetermined: false,
      },
      scoreA: 0,
      scoreB: 0,
      format: 'BO3',
      status: 'UPCOMING',
      isPublished: false,
      nextWinnerMatch: 'GF-M6',
      progression: {
        nextWinnerMatchId: 'GF-M6',
        nextWinnerSlot: 'teamB',
        loserEliminated: true,
        eliminationRank: '3rd Place (Bronze)',
      },
      scheduledAt: '2026-10-03T17:00:00+05:30',
      date: 'OCT 03, 2026',
      time: '17:00',
      timezone: 'Asia/Colombo',
    },
    'GF-M6': {
      id: 'GF-M6',
      matchNumber: 6,
      formattedMatchNumber: 'GRAND FINAL',
      roundId: 'GRAND_FINAL',
      roundName: 'GRAND FINAL',
      bracketType: 'GRAND_FINAL',
      teamA: {
        name: 'Upper Bracket Champion',
        sourcePlaceholder: 'Winner of UB Final',
        isDetermined: false,
      },
      teamB: {
        name: 'Lower Bracket Champion',
        sourcePlaceholder: 'Winner of LB Final',
        isDetermined: false,
      },
      scoreA: 0,
      scoreB: 0,
      format: 'BO5',
      status: 'UPCOMING',
      isPublished: false,
      progression: {
        loserEliminated: false,
        eliminationRank: '2nd Place (Silver)',
      },
      scheduledAt: '2026-10-03T20:00:00+05:30',
      date: 'OCT 03, 2026',
      time: '20:00',
      timezone: 'Asia/Colombo',
    },
  };
}

/**
 * Resolves match winner and loser from series score or walkover status
 */
export function resolveMatchResult(match: BracketMatch): {
  winner?: BracketTeamSlot;
  loser?: BracketTeamSlot;
  isComplete: boolean;
} {
  if (match.status !== 'COMPLETED' && match.status !== 'WALKOVER') {
    return { isComplete: false };
  }

  // If teams are not determined yet, cannot complete
  if (!match.teamA?.isDetermined || !match.teamB?.isDetermined) {
    return { isComplete: false };
  }

  // Walkover
  if (match.status === 'WALKOVER' || match.isWalkover) {
    const isTeamAWinner = match.walkoverWinnerId
      ? match.walkoverWinnerId === match.teamA.teamId
      : match.scoreA > match.scoreB;
    const winner = isTeamAWinner ? { ...match.teamA, isWinner: true, isEliminated: false } : { ...match.teamB, isWinner: true, isEliminated: false };
    const loser = isTeamAWinner ? { ...match.teamB, isWinner: false, isEliminated: true } : { ...match.teamA, isWinner: false, isEliminated: true };
    return { winner, loser, isComplete: true };
  }

  // Normal BO3 (2 wins) or BO5 (3 wins)
  const winThreshold = match.format === 'BO5' ? 3 : 2;
  if (match.scoreA >= winThreshold && match.scoreA > match.scoreB) {
    return {
      winner: { ...match.teamA, isWinner: true, isEliminated: false },
      loser: { ...match.teamB, isWinner: false, isEliminated: true },
      isComplete: true,
    };
  }

  if (match.scoreB >= winThreshold && match.scoreB > match.scoreA) {
    return {
      winner: { ...match.teamB, isWinner: true, isEliminated: false },
      loser: { ...match.teamA, isWinner: false, isEliminated: true },
      isComplete: true,
    };
  }

  return { isComplete: false };
}

/**
 * Computes the full Double Elimination Bracket by cascading match outcomes
 * down through the rounds in chronological progression order.
 */
export function computeDoubleEliminationBracket(
  rawMatches: Record<string, BracketMatch>,
  seeds: BracketTeamSlot[] = INITIAL_FINAL_FOUR_SEEDS
): DoubleEliminationBracket {
  const matches: Record<string, BracketMatch> = JSON.parse(JSON.stringify(rawMatches));

  // Explicitly guarantee isPublished is strictly preserved for every match
  for (const k of Object.keys(matches)) {
    if (rawMatches[k]?.isPublished !== undefined) {
      matches[k].isPublished = Boolean(rawMatches[k].isPublished);
    }
  }

  // Explicitly guarantee isPublished is strictly preserved for every match
  for (const k of Object.keys(matches)) {
    if (rawMatches[k]?.isPublished !== undefined) {
      matches[k].isPublished = Boolean(rawMatches[k].isPublished);
    }
  }

  // 1. Ensure initial seeds for Match 1 & Match 2
  if (seeds.length >= 4) {
    const isDetermined0 = Boolean(seeds[0].isDetermined && seeds[0].teamId);
    const isDetermined1 = Boolean(seeds[1].isDetermined && seeds[1].teamId);
    const isDetermined2 = Boolean(seeds[2].isDetermined && seeds[2].teamId);
    const isDetermined3 = Boolean(seeds[3].isDetermined && seeds[3].teamId);

    matches['UB-M1'].teamA = { ...seeds[0], isDetermined: isDetermined0 };
    matches['UB-M1'].teamB = { ...seeds[3], isDetermined: isDetermined3 };
    matches['UB-M2'].teamA = { ...seeds[1], isDetermined: isDetermined1 };
    matches['UB-M2'].teamB = { ...seeds[2], isDetermined: isDetermined2 };
  }

  // 2. Process Upper Bracket Opening (UB-01 & UB-02)
  const res1 = resolveMatchResult(matches['UB-M1']);
  if (res1.isComplete && res1.winner && res1.loser) {
    matches['UB-M1'].winner = res1.winner;
    matches['UB-M1'].loser = res1.loser;
    matches['UB-M1'].winnerId = res1.winner.teamId;
    matches['UB-M1'].loserId = res1.loser.teamId;

    // Advance winner to UB-M3 Team A
    matches['UB-M3'].teamA = { ...res1.winner, isDetermined: true, isWinner: undefined, isEliminated: undefined };
    // Move loser to LB-M4 Team A
    matches['LB-M4'].teamA = { ...res1.loser, isDetermined: true, isWinner: undefined, isEliminated: undefined };
  } else {
    matches['UB-M1'].winner = undefined;
    matches['UB-M1'].loser = undefined;
    matches['UB-M3'].teamA = {
      name: 'Winner of MATCH 01',
      sourcePlaceholder: 'Winner of MATCH 01',
      isDetermined: false,
    };
    matches['LB-M4'].teamA = {
      name: 'Loser of MATCH 01',
      sourcePlaceholder: 'Loser of MATCH 01',
      isDetermined: false,
    };
  }

  const res2 = resolveMatchResult(matches['UB-M2']);
  if (res2.isComplete && res2.winner && res2.loser) {
    matches['UB-M2'].winner = res2.winner;
    matches['UB-M2'].loser = res2.loser;
    matches['UB-M2'].winnerId = res2.winner.teamId;
    matches['UB-M2'].loserId = res2.loser.teamId;

    // Advance winner to UB-M3 Team B
    matches['UB-M3'].teamB = { ...res2.winner, isDetermined: true, isWinner: undefined, isEliminated: undefined };
    // Move loser to LB-M4 Team B
    matches['LB-M4'].teamB = { ...res2.loser, isDetermined: true, isWinner: undefined, isEliminated: undefined };
  } else {
    matches['UB-M2'].winner = undefined;
    matches['UB-M2'].loser = undefined;
    matches['UB-M3'].teamB = {
      name: 'Winner of MATCH 02',
      sourcePlaceholder: 'Winner of MATCH 02',
      isDetermined: false,
    };
    matches['LB-M4'].teamB = {
      name: 'Loser of MATCH 02',
      sourcePlaceholder: 'Loser of MATCH 02',
      isDetermined: false,
    };
  }

  // 3. Process Upper Final (UB-M3)
  const res3 = resolveMatchResult(matches['UB-M3']);
  if (res3.isComplete && res3.winner && res3.loser) {
    matches['UB-M3'].winner = res3.winner;
    matches['UB-M3'].loser = res3.loser;
    matches['UB-M3'].winnerId = res3.winner.teamId;
    matches['UB-M3'].loserId = res3.loser.teamId;

    // Advance winner directly to Grand Final (GF-M6 Team A)
    matches['GF-M6'].teamA = { ...res3.winner, isDetermined: true, isWinner: undefined, isEliminated: undefined };
    // Move loser into Lower Final (LB-M5 Team A)
    matches['LB-M5'].teamA = { ...res3.loser, isDetermined: true, isWinner: undefined, isEliminated: undefined };
  } else {
    matches['UB-M3'].winner = undefined;
    matches['UB-M3'].loser = undefined;
    matches['GF-M6'].teamA = {
      name: 'Upper Bracket Champion',
      sourcePlaceholder: 'Winner of MATCH 03',
      isDetermined: false,
    };
    matches['LB-M5'].teamA = {
      name: 'Loser of MATCH 03',
      sourcePlaceholder: 'Loser of MATCH 03',
      isDetermined: false,
    };
  }

  // 4. Process Lower Round 1 (LB-M4)
  const res4 = resolveMatchResult(matches['LB-M4']);
  let fourthPlace: BracketTeamSlot | undefined;
  if (res4.isComplete && res4.winner && res4.loser) {
    matches['LB-M4'].winner = res4.winner;
    matches['LB-M4'].loser = res4.loser;
    matches['LB-M4'].winnerId = res4.winner.teamId;
    matches['LB-M4'].loserId = res4.loser.teamId;

    // Winner advances to Lower Final (LB-M5 Team B)
    matches['LB-M5'].teamB = { ...res4.winner, isDetermined: true, isWinner: undefined, isEliminated: undefined };
    // Loser is permanently eliminated in 4th place
    fourthPlace = { ...res4.loser, isEliminated: true };
  } else {
    matches['LB-M4'].winner = undefined;
    matches['LB-M4'].loser = undefined;
    matches['LB-M5'].teamB = {
      name: 'Winner of MATCH 04',
      sourcePlaceholder: 'Winner of MATCH 04',
      isDetermined: false,
    };
  }

  // 5. Process Lower Final (LB-M5)
  const res5 = resolveMatchResult(matches['LB-M5']);
  let thirdPlace: BracketTeamSlot | undefined;
  if (res5.isComplete && res5.winner && res5.loser) {
    matches['LB-M5'].winner = res5.winner;
    matches['LB-M5'].loser = res5.loser;
    matches['LB-M5'].winnerId = res5.winner.teamId;
    matches['LB-M5'].loserId = res5.loser.teamId;

    // Winner advances to Grand Final (GF-M6 Team B)
    matches['GF-M6'].teamB = { ...res5.winner, isDetermined: true, isWinner: undefined, isEliminated: undefined };
    // Loser takes 3rd Place (Bronze)
    thirdPlace = { ...res5.loser, isEliminated: true };
  } else {
    matches['LB-M5'].winner = undefined;
    matches['LB-M5'].loser = undefined;
    matches['GF-M6'].teamB = {
      name: 'Lower Bracket Champion',
      sourcePlaceholder: 'Winner of MATCH 05',
      isDetermined: false,
    };
  }

  // 6. Process Grand Final (GF-M6)
  const res6 = resolveMatchResult(matches['GF-M6']);
  let champion: BracketTeamSlot | undefined;
  let runnerUp: BracketTeamSlot | undefined;
  if (res6.isComplete && res6.winner && res6.loser) {
    matches['GF-M6'].winner = res6.winner;
    matches['GF-M6'].loser = res6.loser;
    matches['GF-M6'].winnerId = res6.winner.teamId;
    matches['GF-M6'].loserId = res6.loser.teamId;

    champion = { ...res6.winner, isWinner: true };
    runnerUp = { ...res6.loser, isWinner: false, isEliminated: true };
  } else {
    matches['GF-M6'].winner = undefined;
    matches['GF-M6'].loser = undefined;
  }

  // Group into structured rounds
  const upperRounds: BracketRound[] = [
    {
      id: 'UB_STAGE1',
      name: 'UPPER BRACKET — ROUND 1',
      subtitle: 'UB-01 & UB-02 (BO3)',
      bracketType: 'UPPER',
      order: 1,
      matches: [matches['UB-M1'], matches['UB-M2']],
    },
    {
      id: 'UB_FINAL',
      name: 'UPPER BRACKET — FINAL',
      subtitle: 'UB FINAL • WINNER ADVANCES TO GRAND FINAL (BO3)',
      bracketType: 'UPPER',
      order: 2,
      matches: [matches['UB-M3']],
    },
  ];

  const lowerRounds: BracketRound[] = [
    {
      id: 'LB_STAGE1',
      name: 'LOWER BRACKET — ROUND 1',
      subtitle: 'LB-01 • LOSER ELIMINATED (BO3)',
      bracketType: 'LOWER',
      order: 1,
      matches: [matches['LB-M4']],
    },
    {
      id: 'LB_FINAL',
      name: 'LOWER BRACKET — FINAL',
      subtitle: 'LB FINAL • WINNER ADVANCES TO GRAND FINAL (BO3)',
      bracketType: 'LOWER',
      order: 2,
      matches: [matches['LB-M5']],
    },
  ];

  const grandFinalRound: BracketRound = {
    id: 'GRAND_FINAL',
    name: 'GRAND FINAL',
    subtitle: 'CHAMPIONSHIP SERIES (BO5)',
    bracketType: 'GRAND_FINAL',
    order: 3,
    matches: [matches['GF-M6']],
  };

  return {
    id: 'wow-double-elim-final-four',
    title: 'WHISPERS OF WAR — FINAL FOUR DOUBLE ELIMINATION',
    tournamentName: 'Whispers of War 2026',
    upperRounds,
    lowerRounds,
    grandFinalRound,
    allMatches: matches,
    champion,
    runnerUp,
    thirdPlace,
    fourthPlace,
    lastUpdated: new Date().toISOString(),
  };
}
