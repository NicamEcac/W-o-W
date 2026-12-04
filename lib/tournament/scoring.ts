/**
 * WHISPERS OF WAR — CENTRALIZED TOURNAMENT SCORING & TIE-BREAKER ENGINE
 * Organized by Infinity LK Esports
 *
 * RULES SPECIFICATION:
 * - Best of 3 (BO3) Group Stage Scoring:
 *   - 2-0 win: Winner = 3 points, Loser = 0 points
 *   - 2-1 win: Winner = 2 points, Loser = 1 point
 *   - Walkover: Winner = 2 points, Loser = 0 points (awarded as 2-0 game score)
 *
 * - Standings Derived Values:
 *   - Played, Wins, Losses, Game Wins, Game Losses, Game Differential, Kills, Points, Rank
 *
 * - Strict Tie-Breaker Hierarchy:
 *   1. Points
 *   2. Game Differential (Game Wins - Game Losses)
 *   3. Total Game Wins
 *   4. Total Kills
 *   5. Random draw (Recorded & auditable with deterministic audit seed — NO fastest match time)
 *
 * - Knockout Stage Pairings:
 *   - QF1: A1 vs B2
 *   - QF2: B1 vs A2
 *   - QF3: C1 vs D2
 *   - QF4: D1 vs C2
 */

import { TournamentMatch, GroupStanding, KnockoutMatchPairing } from '@/types';

export interface TournamentTeamRef {
  id: string;
  name: string;
  tag: string;
  logoUrl?: string;
  initials: string;
  group: 'A' | 'B' | 'C' | 'D';
}

export interface MatchPointsResult {
  pointsA: number;
  pointsB: number;
  isCompletedOrWalkover: boolean;
  winnerId?: string;
  loserId?: string;
  scoringRuleApplied: string;
}

/**
 * Computes points awarded to both teams for a given match.
 * Centralized logic referenced across all components.
 */
export function calculateMatchPoints(match: TournamentMatch): MatchPointsResult {
  // If match is not finished or conceded
  if (match.status !== 'COMPLETED' && match.status !== 'WALKOVER') {
    return {
      pointsA: 0,
      pointsB: 0,
      isCompletedOrWalkover: false,
      scoringRuleApplied: 'PENDING',
    };
  }

  // WALKOVER RULE
  // Winner = 2 points, Loser = 0 points
  if (match.status === 'WALKOVER' || match.isWalkover) {
    const winnerId = match.walkoverWinnerId || match.winnerId || match.teamA.id;
    const isTeamAWinner = winnerId === match.teamA.id;
    return {
      pointsA: isTeamAWinner ? 2 : 0,
      pointsB: isTeamAWinner ? 0 : 2,
      isCompletedOrWalkover: true,
      winnerId: winnerId,
      loserId: isTeamAWinner ? match.teamB.id : match.teamA.id,
      scoringRuleApplied: 'WALKOVER (2-0 awarded: Winner 2 pts, Loser 0 pts)',
    };
  }

  // COMPLETED BO3 SCORING
  const scoreA = match.seriesScoreA;
  const scoreB = match.seriesScoreB;

  if (scoreA === 2 && scoreB === 0) {
    return {
      pointsA: 3,
      pointsB: 0,
      isCompletedOrWalkover: true,
      winnerId: match.teamA.id,
      loserId: match.teamB.id,
      scoringRuleApplied: '2-0 Clean Sweep (Winner 3 pts, Loser 0 pts)',
    };
  }

  if (scoreA === 0 && scoreB === 2) {
    return {
      pointsA: 0,
      pointsB: 3,
      isCompletedOrWalkover: true,
      winnerId: match.teamB.id,
      loserId: match.teamA.id,
      scoringRuleApplied: '2-0 Clean Sweep (Winner 3 pts, Loser 0 pts)',
    };
  }

  if (scoreA === 2 && scoreB === 1) {
    return {
      pointsA: 2,
      pointsB: 1,
      isCompletedOrWalkover: true,
      winnerId: match.teamA.id,
      loserId: match.teamB.id,
      scoringRuleApplied: '2-1 Decider Win (Winner 2 pts, Loser 1 pt)',
    };
  }

  if (scoreA === 1 && scoreB === 2) {
    return {
      pointsA: 1,
      pointsB: 2,
      isCompletedOrWalkover: true,
      winnerId: match.teamB.id,
      loserId: match.teamA.id,
      scoringRuleApplied: '2-1 Decider Win (Winner 2 pts, Loser 1 pt)',
    };
  }

  // Fallback if match marked completed with non-standard score
  const isWinnerA = scoreA > scoreB;
  return {
    pointsA: isWinnerA ? 2 : 0,
    pointsB: isWinnerA ? 0 : 2,
    isCompletedOrWalkover: true,
    winnerId: isWinnerA ? match.teamA.id : match.teamB.id,
    loserId: isWinnerA ? match.teamB.id : match.teamA.id,
    scoringRuleApplied: 'Standard Series Completion',
  };
}

/**
 * Deterministic pseudo-random hash generator for auditable random draws
 * Strictly records seed and outputs reproducible sequence for tie-breakers.
 */
function generateAuditableDrawSeed(teamAId: string, teamBId: string, groupId: string): { seed: string; score: number } {
  const inputStr = `WOW2026-DRAW-${groupId}-${teamAId}-${teamBId}`;
  let hash = 0;
  for (let i = 0; i < inputStr.length; i++) {
    const char = inputStr.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  const positiveHash = Math.abs(hash);
  const auditCode = `AUDIT-DRAW-${groupId.toUpperCase()}-${Math.abs(hash).toString(16).toUpperCase().padStart(8, '0')}`;
  return { seed: auditCode, score: positiveHash };
}

/**
 * Automatically recalculates standings from matches.
 * The standings are derived strictly from match data.
 */
export function calculateGroupStandings(
  teams: TournamentTeamRef[],
  matches: TournamentMatch[]
): Record<'A' | 'B' | 'C' | 'D', GroupStanding[]> {
  const groups: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
  const result: Record<'A' | 'B' | 'C' | 'D', GroupStanding[]> = {
    A: [],
    B: [],
    C: [],
    D: [],
  };

  for (const group of groups) {
    const groupTeams = teams.filter((t) => t.group === group);
    // Group stage matches only for this group
    const groupMatches = matches.filter(
      (m) => m.stage === 'GROUP_STAGE' && (m.group === group || m.stageLabel.includes(`Group ${group}`))
    );

    const standingsMap = new Map<string, GroupStanding>();

    // Initialize all teams
    for (const team of groupTeams) {
      standingsMap.set(team.id, {
        rank: 0,
        teamId: team.id,
        teamName: team.name,
        teamTag: team.tag,
        logoUrl: team.logoUrl,
        initials: team.initials,
        group: group,
        played: 0,
        wins: 0,
        losses: 0,
        gameWins: 0,
        gameLosses: 0,
        gameDifferential: 0,
        kills: 0,
        points: 0,
        isQualified: false,
      });
    }

    // Process each match
    for (const match of groupMatches) {
      const isFinished = match.status === 'COMPLETED' || match.status === 'WALKOVER';
      if (!isFinished) continue;

      const teamAStats = standingsMap.get(match.teamA.id);
      const teamBStats = standingsMap.get(match.teamB.id);

      if (!teamAStats || !teamBStats) continue;

      const pointsRes = calculateMatchPoints(match);

      // Increment matches played
      teamAStats.played += 1;
      teamBStats.played += 1;

      // Add points
      teamAStats.points += pointsRes.pointsA;
      teamBStats.points += pointsRes.pointsB;

      // Series wins / losses
      if (pointsRes.winnerId === match.teamA.id) {
        teamAStats.wins += 1;
        teamBStats.losses += 1;
      } else if (pointsRes.winnerId === match.teamB.id) {
        teamBStats.wins += 1;
        teamAStats.losses += 1;
      }

      // Game wins / losses
      if (match.status === 'WALKOVER' || match.isWalkover) {
        // Walkover awards 2 game wins to winner, 0 to loser
        if (pointsRes.winnerId === match.teamA.id) {
          teamAStats.gameWins += 2;
          teamBStats.gameLosses += 2;
        } else {
          teamBStats.gameWins += 2;
          teamAStats.gameLosses += 2;
        }
      } else {
        teamAStats.gameWins += match.seriesScoreA;
        teamAStats.gameLosses += match.seriesScoreB;
        teamBStats.gameWins += match.seriesScoreB;
        teamBStats.gameLosses += match.seriesScoreA;
      }

      // Kills calculation
      if (match.games && match.games.length > 0) {
        let matchKillsA = 0;
        let matchKillsB = 0;
        for (const g of match.games) {
          matchKillsA += g.scoreA || 0;
          matchKillsB += g.scoreB || 0;
        }
        teamAStats.kills += matchKillsA;
        teamBStats.kills += matchKillsB;
      } else {
        teamAStats.kills += match.totalKillsA || 0;
        teamBStats.kills += match.totalKillsB || 0;
      }
    }

    // Compute Game Differential for each team
    const standingsList = Array.from(standingsMap.values()).map((row) => ({
      ...row,
      gameDifferential: row.gameWins - row.gameLosses,
    }));

    // TIE BREAKER SORTING ALGORITHM
    // 1. Points (descending)
    // 2. Game Differential (descending)
    // 3. Total Game Wins (descending)
    // 4. Total Kills (descending)
    // 5. Random draw (Recorded & auditable)
    standingsList.sort((a, b) => {
      // 1. Points
      if (b.points !== a.points) {
        return b.points - a.points;
      }

      // 2. Game Differential
      if (b.gameDifferential !== a.gameDifferential) {
        b.tieBreakReason = `Game Differential (${b.gameDifferential > 0 ? '+' : ''}${b.gameDifferential} vs ${a.gameDifferential > 0 ? '+' : ''}${a.gameDifferential})`;
        a.tieBreakReason = `Game Differential (${a.gameDifferential > 0 ? '+' : ''}${a.gameDifferential} vs ${b.gameDifferential > 0 ? '+' : ''}${b.gameDifferential})`;
        return b.gameDifferential - a.gameDifferential;
      }

      // 3. Total Game Wins
      if (b.gameWins !== a.gameWins) {
        b.tieBreakReason = `Total Game Wins (${b.gameWins} vs ${a.gameWins})`;
        a.tieBreakReason = `Total Game Wins (${a.gameWins} vs ${b.gameWins})`;
        return b.gameWins - a.gameWins;
      }

      // 4. Total Kills
      if (b.kills !== a.kills) {
        b.tieBreakReason = `Total Kills (${b.kills} vs ${a.kills})`;
        a.tieBreakReason = `Total Kills (${a.kills} vs ${b.kills})`;
        return b.kills - a.kills;
      }

      // 5. Recorded Auditable Random Draw
      const drawA = generateAuditableDrawSeed(a.teamId, b.teamId, group);
      const drawB = generateAuditableDrawSeed(b.teamId, a.teamId, group);

      const auditReason = `Auditable Official Draw (${drawA.seed})`;
      a.tieBreakReason = auditReason;
      b.tieBreakReason = auditReason;
      a.randomDrawAudit = drawA.seed;
      b.randomDrawAudit = drawB.seed;

      return drawB.score - drawA.score;
    });

    // Assign rank and qualification (Top 2 qualify)
    standingsList.forEach((row, idx) => {
      row.rank = idx + 1;
      row.isQualified = row.rank <= 2;
    });

    result[group] = standingsList;
  }

  return result;
}

/**
 * Generates Knockout Stage pairings strictly according to Section 9:
 * QF1: A1 vs B2
 * QF2: B1 vs A2
 * QF3: C1 vs D2
 * QF4: D1 vs C2
 * All knockout matches: BO3
 */
export function generateKnockoutPairings(
  standings: Record<'A' | 'B' | 'C' | 'D', GroupStanding[]>
): KnockoutMatchPairing[] {
  const a1 = standings.A[0];
  const a2 = standings.A[1];
  const b1 = standings.B[0];
  const b2 = standings.B[1];
  const c1 = standings.C[0];
  const c2 = standings.C[1];
  const d1 = standings.D[0];
  const d2 = standings.D[1];

  const mapTeam = (standing?: GroupStanding) => {
    if (!standing) return undefined;
    return {
      id: standing.teamId,
      name: standing.teamName,
      tag: standing.teamTag,
      logoUrl: standing.logoUrl,
      initials: standing.initials,
    };
  };

  return [
    {
      id: 'qf-1',
      matchCode: 'QF1',
      title: 'QUARTERFINAL 1',
      stageName: 'KNOCKOUT STAGE',
      teamASeedText: 'Group A #1',
      teamBSeedText: 'Group B #2',
      teamA: mapTeam(a1),
      teamB: mapTeam(b2),
      winnerAdvancementText: 'Advances to Semifinal 1',
      scheduledDate: 'SEPTEMBER 27, 2026',
      scheduledTime: '17:00 GMT+5:30',
      format: 'BO3',
    },
    {
      id: 'qf-2',
      matchCode: 'QF2',
      title: 'QUARTERFINAL 2',
      stageName: 'KNOCKOUT STAGE',
      teamASeedText: 'Group B #1',
      teamBSeedText: 'Group A #2',
      teamA: mapTeam(b1),
      teamB: mapTeam(a2),
      winnerAdvancementText: 'Advances to Semifinal 1',
      scheduledDate: 'SEPTEMBER 27, 2026',
      scheduledTime: '19:30 GMT+5:30',
      format: 'BO3',
    },
    {
      id: 'qf-3',
      matchCode: 'QF3',
      title: 'QUARTERFINAL 3',
      stageName: 'KNOCKOUT STAGE',
      teamASeedText: 'Group C #1',
      teamBSeedText: 'Group D #2',
      teamA: mapTeam(c1),
      teamB: mapTeam(d2),
      winnerAdvancementText: 'Advances to Semifinal 2',
      scheduledDate: 'SEPTEMBER 28, 2026',
      scheduledTime: '17:00 GMT+5:30',
      format: 'BO3',
    },
    {
      id: 'qf-4',
      matchCode: 'QF4',
      title: 'QUARTERFINAL 4',
      stageName: 'KNOCKOUT STAGE',
      teamASeedText: 'Group D #1',
      teamBSeedText: 'Group C #2',
      teamA: mapTeam(d1),
      teamB: mapTeam(c2),
      winnerAdvancementText: 'Advances to Semifinal 2',
      scheduledDate: 'SEPTEMBER 28, 2026',
      scheduledTime: '19:30 GMT+5:30',
      format: 'BO3',
    },
  ];
}
