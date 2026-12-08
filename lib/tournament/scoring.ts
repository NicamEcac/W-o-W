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
import { BracketMatch } from '@/types/bracket';
import { bracketToMatch } from './progress';
import { getContenderIds } from './results';

export interface TournamentTeamRef {
  id: string;
  name: string;
  tag: string;
  logoUrl?: string;
  initials: string;
  group: 'A' | 'B' | 'C' | 'D';
}

export interface OverallTournamentStanding {
  rank: number;
  teamId: string;
  teamName: string;
  teamTag: string;
  logoUrl?: string;
  initials: string;
  group?: 'A' | 'B' | 'C' | 'D';
  matchesPlayed: number;
  played?: number;
  wins: number;
  losses: number;
  totalKills: number;
  points: number;
  roundDifferential?: number;
  isEliminated: boolean;
  eliminationStage?: string;
  isTopSeed?: boolean;
  /** 1 = champion ... 4 = fourth, once decided in the finals */
  finalPlace?: 1 | 2 | 3 | 4;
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
 * Computes points awarded to both teams for a given match according to the Official Point System:
 * BO3:
 *   2-0: Winner = 3 pts, Loser = 0 pts
 *   2-1: Winner = 2 pts, Loser = 1 pt
 *   Walkover: Winner = 2 pts, Loser = 0 pts
 * BO1:
 *   Winner = 1 pt, Loser = 0 pts
 * Tiebreaker matches:
 *   No points awarded (0 pts for both), does not affect standings.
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

  // TIEBREAKER RULE: No points awarded, does not affect standings/kills
  if (match.isTiebreaker || (match as any).matchType === 'TIEBREAKER' || match.stage === ('TIEBREAKER' as any)) {
    const winnerId = match.winnerId || (match.seriesScoreA > match.seriesScoreB ? match.teamA.id : match.teamB.id);
    const loserId = match.loserId || (match.seriesScoreA > match.seriesScoreB ? match.teamB.id : match.teamA.id);
    return {
      pointsA: 0,
      pointsB: 0,
      isCompletedOrWalkover: true,
      winnerId,
      loserId,
      scoringRuleApplied: 'TIEBREAKER (0 pts awarded • Seeding only)',
    };
  }

  // WALKOVER RULE
  // In BO1: Winner = 1 pt, Loser = 0 pts
  // In BO3 / BO5: Winner = 2 pts, Loser = 0 pts
  // If format is explicitly BO3 or BO5, award 2 pts (even if in group stage)
  if (match.status === 'WALKOVER' || match.isWalkover) {
    const winnerId = match.walkoverWinnerId || match.winnerId || match.teamA.id;
    const isTeamAWinner = winnerId === match.teamA.id;
    const isBO1 = match.format === 'BO1' || (match.stage === 'GROUP_STAGE' && match.format !== 'BO3' && match.format !== 'BO5');
    const pointsAwarded = isBO1 ? 1 : 2;
    return {
      pointsA: isTeamAWinner ? pointsAwarded : 0,
      pointsB: isTeamAWinner ? 0 : pointsAwarded,
      isCompletedOrWalkover: true,
      winnerId: winnerId,
      loserId: isTeamAWinner ? match.teamB.id : match.teamA.id,
      scoringRuleApplied: isBO1
        ? 'WALKOVER BO1 (Winner 1 pt, Loser 0 pts)'
        : 'WALKOVER BO3/BO5 (Winner 2 pts, Loser 0 pts)',
    };
  }

  const scoreA = match.seriesScoreA;
  const scoreB = match.seriesScoreB;

  // BO1 SCORING: Winner = 1 pt, Loser = 0 pts
  if (match.format === 'BO1' || (match.stage === 'GROUP_STAGE' && match.format !== 'BO3' && match.format !== 'BO5')) {
    if (scoreA > scoreB) {
      return {
        pointsA: 1,
        pointsB: 0,
        isCompletedOrWalkover: true,
        winnerId: match.teamA.id,
        loserId: match.teamB.id,
        scoringRuleApplied: 'BO1 (Winner 1 pt, Loser 0 pts)',
      };
    } else if (scoreB > scoreA) {
      return {
        pointsA: 0,
        pointsB: 1,
        isCompletedOrWalkover: true,
        winnerId: match.teamB.id,
        loserId: match.teamA.id,
        scoringRuleApplied: 'BO1 (Winner 1 pt, Loser 0 pts)',
      };
    }
  }

  // BO3 SCORING
  if (scoreA === 2 && scoreB === 0) {
    return {
      pointsA: 3,
      pointsB: 0,
      isCompletedOrWalkover: true,
      winnerId: match.teamA.id,
      loserId: match.teamB.id,
      scoringRuleApplied: 'BO3 2-0 Clean Sweep (Winner 3 pts, Loser 0 pts)',
    };
  }

  if (scoreA === 0 && scoreB === 2) {
    return {
      pointsA: 0,
      pointsB: 3,
      isCompletedOrWalkover: true,
      winnerId: match.teamB.id,
      loserId: match.teamA.id,
      scoringRuleApplied: 'BO3 2-0 Clean Sweep (Winner 3 pts, Loser 0 pts)',
    };
  }

  if (scoreA === 2 && scoreB === 1) {
    return {
      pointsA: 2,
      pointsB: 1,
      isCompletedOrWalkover: true,
      winnerId: match.teamA.id,
      loserId: match.teamB.id,
      scoringRuleApplied: 'BO3 2-1 Decider Win (Winner 2 pts, Loser 1 pt)',
    };
  }

  if (scoreA === 1 && scoreB === 2) {
    return {
      pointsA: 1,
      pointsB: 2,
      isCompletedOrWalkover: true,
      winnerId: match.teamB.id,
      loserId: match.teamA.id,
      scoringRuleApplied: 'BO3 2-1 Decider Win (Winner 2 pts, Loser 1 pt)',
    };
  }

  // Grand Finals BO5 or series fallback
  const isWinnerA = scoreA > scoreB;
  return {
    pointsA: isWinnerA ? 3 : 0,
    pointsB: isWinnerA ? 0 : 3,
    isCompletedOrWalkover: true,
    winnerId: isWinnerA ? match.teamA.id : match.teamB.id,
    loserId: isWinnerA ? match.teamB.id : match.teamA.id,
    scoringRuleApplied: 'Series Victory',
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

    // Initialize all teams from assigned groups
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

    // Also initialize any teams found in group matches
    for (const match of groupMatches) {
      if (match.teamA?.id && !standingsMap.has(match.teamA.id)) {
        standingsMap.set(match.teamA.id, {
          rank: 0,
          teamId: match.teamA.id,
          teamName: match.teamA.name,
          teamTag: match.teamA.tag || match.teamA.name.slice(0, 3).toUpperCase(),
          logoUrl: match.teamA.logoUrl,
          initials: match.teamA.initials || match.teamA.name.slice(0, 3).toUpperCase(),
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
      if (match.teamB?.id && !standingsMap.has(match.teamB.id)) {
        standingsMap.set(match.teamB.id, {
          rank: 0,
          teamId: match.teamB.id,
          teamName: match.teamB.name,
          teamTag: match.teamB.tag || match.teamB.name.slice(0, 3).toUpperCase(),
          logoUrl: match.teamB.logoUrl,
          initials: match.teamB.initials || match.teamB.name.slice(0, 3).toUpperCase(),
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
    }

    // Process each match
    for (const match of groupMatches) {
      // Tiebreakers do not affect group standings or statistics
      if (match.isTiebreaker || (match as any).matchType === 'TIEBREAKER' || match.stage === ('TIEBREAKER' as any)) {
        continue;
      }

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
        // Walkover awards 1 game win in BO1, 2 game wins in BO3
        const isBO1 = match.format === 'BO1' || (match.stage === 'GROUP_STAGE' && match.format !== 'BO3' && match.format !== 'BO5');
        const walkoverGameWins = isBO1 ? 1 : 2;
        if (pointsRes.winnerId === match.teamA.id) {
          teamAStats.gameWins += walkoverGameWins;
          teamBStats.gameLosses += walkoverGameWins;
        } else {
          teamBStats.gameWins += walkoverGameWins;
          teamAStats.gameLosses += walkoverGameWins;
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

    // Assign rank and qualification (Top 2 qualify ONLY if matches have actually been played in the group)
    const hasAnyMatchesPlayedInGroup = standingsList.some((r) => r.played > 0 || r.points > 0);
    standingsList.forEach((row, idx) => {
      row.rank = idx + 1;
      row.isQualified = hasAnyMatchesPlayedInGroup && row.rank <= 2;
    });

    result[group] = standingsList;
  }

  // Check if admin has set manual standings overrides
  if (typeof window !== 'undefined') {
    try {
      const rawOverrides = localStorage.getItem('wow_standings_overrides_v1');
      if (rawOverrides) {
        const overrides: Record<string, any> = JSON.parse(rawOverrides);
        (['A', 'B', 'C', 'D'] as const).forEach((grp) => {
          const list = result[grp];
          if (list) {
            let modified = false;
            list.forEach((row) => {
              const ovr = overrides[row.teamId] || overrides[row.teamName];
              if (ovr) {
                modified = true;
                if (ovr.points !== undefined) row.points = Number(ovr.points);
                if (ovr.played !== undefined) row.played = Number(ovr.played);
                if (ovr.wins !== undefined) row.wins = Number(ovr.wins);
                if (ovr.losses !== undefined) row.losses = Number(ovr.losses);
                if (ovr.totalKills !== undefined || ovr.kills !== undefined) {
                  row.kills = Number(ovr.totalKills ?? ovr.kills);
                }
                if (ovr.roundDifferential !== undefined || ovr.gameDifferential !== undefined) {
                  row.gameDifferential = Number(ovr.roundDifferential ?? ovr.gameDifferential);
                }
              }
            });
            if (modified) {
              list.sort((a, b) => {
                if (b.points !== a.points) return b.points - a.points;
                if (b.wins !== a.wins) return b.wins - a.wins;
                if (b.gameDifferential !== a.gameDifferential) return b.gameDifferential - a.gameDifferential;
                if (b.kills !== a.kills) return b.kills - a.kills;
                return a.teamName.localeCompare(b.teamName);
              });
              const anyPlayed = list.some((r) => r.played > 0 || r.points > 0);
              list.forEach((r, idx) => {
                r.rank = idx + 1;
                r.isQualified = anyPlayed && r.rank <= 2;
              });
            }
          }
        });
      }
    } catch {
      // ignore
    }
  }

  return result;
}

/**
 * Generates Knockout Stage pairings (Official 4 x BO3 matches):
 * Automatic pairings:
 * - KO-01: A1 vs B2
 * - KO-02: B1 vs A2
 * - KO-03: C1 vs D2
 * - KO-04: D1 vs C2
 * The 4 winners advance to Contenders for Finals.
 */
export function generateKnockoutPairings(
  standings: Record<'A' | 'B' | 'C' | 'D', GroupStanding[]>
): KnockoutMatchPairing[] {
  const a1 = standings.A?.[0];
  const a2 = standings.A?.[1];
  const b1 = standings.B?.[0];
  const b2 = standings.B?.[1];
  const c1 = standings.C?.[0];
  const c2 = standings.C?.[1];
  const d1 = standings.D?.[0];
  const d2 = standings.D?.[1];

  const mapTeam = (standing?: GroupStanding) => {
    if (!standing || !standing.teamId) return undefined;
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
      id: 'ko-01',
      matchCode: 'KO-01',
      title: 'KNOCKOUT MATCH 01',
      stageName: 'KNOCKOUT STAGE',
      teamASeedText: 'Group A #1',
      teamBSeedText: 'Group B #2',
      teamA: mapTeam(a1),
      teamB: mapTeam(b2),
      winnerAdvancementText: 'Advances to Contenders for Finals',
      scheduledDate: 'SEPTEMBER 27, 2026',
      scheduledTime: '16:00 GMT+5:30',
      format: 'BO3',
    },
    {
      id: 'ko-02',
      matchCode: 'KO-02',
      title: 'KNOCKOUT MATCH 02',
      stageName: 'KNOCKOUT STAGE',
      teamASeedText: 'Group B #1',
      teamBSeedText: 'Group A #2',
      teamA: mapTeam(b1),
      teamB: mapTeam(a2),
      winnerAdvancementText: 'Advances to Contenders for Finals',
      scheduledDate: 'SEPTEMBER 27, 2026',
      scheduledTime: '18:00 GMT+5:30',
      format: 'BO3',
    },
    {
      id: 'ko-03',
      matchCode: 'KO-03',
      title: 'KNOCKOUT MATCH 03',
      stageName: 'KNOCKOUT STAGE',
      teamASeedText: 'Group C #1',
      teamBSeedText: 'Group D #2',
      teamA: mapTeam(c1),
      teamB: mapTeam(d2),
      winnerAdvancementText: 'Advances to Contenders for Finals',
      scheduledDate: 'SEPTEMBER 27, 2026',
      scheduledTime: '20:00 GMT+5:30',
      format: 'BO3',
    },
    {
      id: 'ko-04',
      matchCode: 'KO-04',
      title: 'KNOCKOUT MATCH 04',
      stageName: 'KNOCKOUT STAGE',
      teamASeedText: 'Group D #1',
      teamBSeedText: 'Group C #2',
      teamA: mapTeam(d1),
      teamB: mapTeam(c2),
      winnerAdvancementText: 'Advances to Contenders for Finals',
      scheduledDate: 'SEPTEMBER 28, 2026',
      scheduledTime: '16:00 GMT+5:30',
      format: 'BO3',
    },
  ];
}

/**
 * Calculates Single Overall Tournament Standings for all 16 teams.
 * Columns: Rank, Team, Matches Played, Wins, Losses, Total Kills, Points.
 * Sorts automatically by: Points (desc), Total Kills (desc), Wins (desc).
 * Dynamically computes isEliminated so eliminated teams appear with lower opacity.
 * Counts every stage: groups, knockouts and (when bracketMatches is given) the finals.
 * Computes isTopSeed for the leading contender once the Knockout Stage is finished.
 */
export function calculateOverallStandings(
  teams: TournamentTeamRef[],
  matches: TournamentMatch[],
  bracketMatches?: Record<string, BracketMatch>
): OverallTournamentStanding[] {
  // Finals results. "winner" is only set when both teams are known and the score is final.
  const finals = Object.values(bracketMatches || {}).filter((m) => m?.winner?.teamId && m?.loser?.teamId);
  const standingsMap = new Map<string, OverallTournamentStanding>();

  // 1. Initialize all teams
  for (const t of teams) {
    if (!t.id) continue;
    standingsMap.set(t.id, {
      rank: 0,
      teamId: t.id,
      teamName: t.name,
      teamTag: t.tag,
      logoUrl: t.logoUrl,
      initials: t.initials,
      group: t.group,
      matchesPlayed: 0,
      played: 0,
      wins: 0,
      losses: 0,
      totalKills: 0,
      points: 0,
      isEliminated: false,
    });
  }

  // Also catch any team found in matches
  for (const m of matches) {
    if (m.teamA?.id && !standingsMap.has(m.teamA.id)) {
      standingsMap.set(m.teamA.id, {
        rank: 0,
        teamId: m.teamA.id,
        teamName: m.teamA.name,
        teamTag: m.teamA.tag || m.teamA.name.slice(0, 3).toUpperCase(),
        logoUrl: m.teamA.logoUrl,
        initials: m.teamA.initials || m.teamA.name.slice(0, 3).toUpperCase(),
        group: m.group,
        matchesPlayed: 0,
        played: 0,
        wins: 0,
        losses: 0,
        totalKills: 0,
        points: 0,
        isEliminated: false,
      });
    }
    if (m.teamB?.id && !standingsMap.has(m.teamB.id)) {
      standingsMap.set(m.teamB.id, {
        rank: 0,
        teamId: m.teamB.id,
        teamName: m.teamB.name,
        teamTag: m.teamB.tag || m.teamB.name.slice(0, 3).toUpperCase(),
        logoUrl: m.teamB.logoUrl,
        initials: m.teamB.initials || m.teamB.name.slice(0, 3).toUpperCase(),
        group: m.group,
        matchesPlayed: 0,
        played: 0,
        wins: 0,
        losses: 0,
        totalKills: 0,
        points: 0,
        isEliminated: false,
      });
    }
  }

  // 2. Accumulate match statistics across all tournament matches (excluding Tiebreakers)
  for (const match of [...matches, ...finals.map(bracketToMatch)]) {
    if (match.isTiebreaker || (match as any).matchType === 'TIEBREAKER' || match.stage === ('TIEBREAKER' as any)) {
      continue;
    }
    const isFinished = match.status === 'COMPLETED' || match.status === 'WALKOVER';
    if (!isFinished) continue;

    const teamA = standingsMap.get(match.teamA.id);
    const teamB = standingsMap.get(match.teamB.id);
    if (!teamA || !teamB) continue;

    const pointsRes = calculateMatchPoints(match);

    teamA.matchesPlayed += 1;
    teamA.played = (teamA.played || 0) + 1;
    teamB.matchesPlayed += 1;
    teamB.played = (teamB.played || 0) + 1;

    teamA.points += pointsRes.pointsA;
    teamB.points += pointsRes.pointsB;

    if (pointsRes.winnerId === match.teamA.id) {
      teamA.wins += 1;
      teamB.losses += 1;
    } else if (pointsRes.winnerId === match.teamB.id) {
      teamB.wins += 1;
      teamA.losses += 1;
    }

    // Kills
    if (match.games && match.games.length > 0) {
      let killsA = 0;
      let killsB = 0;
      for (const g of match.games) {
        killsA += g.scoreA || 0;
        killsB += g.scoreB || 0;
      }
      teamA.totalKills += killsA;
      teamB.totalKills += killsB;
    } else {
      teamA.totalKills += match.totalKillsA || 0;
      teamB.totalKills += match.totalKillsB || 0;
    }
  }

  // 3. Determine Eliminated Teams
  // A. Group Stage Elimination: In groups where group matches have completed, 3rd and 4th place are eliminated
  const groupStandings = calculateGroupStandings(teams, matches);
  (['A', 'B', 'C', 'D'] as const).forEach((grp) => {
    const grpList = groupStandings[grp];
    const grpMatches = matches.filter((m) => m.stage === 'GROUP_STAGE' && m.group === grp);
    const grpFinishedCount = grpMatches.filter((m) => m.status === 'COMPLETED' || m.status === 'WALKOVER').length;

    // If group matches are mostly completed (or 6 played), ranks 3 and 4 are eliminated
    if (grpFinishedCount >= 4 && grpList.length >= 4) {
      for (let i = 2; i < grpList.length; i++) {
        const item = standingsMap.get(grpList[i].teamId);
        if (item) {
          item.isEliminated = true;
          item.eliminationStage = 'Group Stage';
        }
      }
    }
  });

  // B. Knockout Stage Elimination: Losers of KO-01 to KO-04
  const knockoutMatches = matches.filter((m) => m.stage === 'KNOCKOUT_STAGE');
  for (const km of knockoutMatches) {
    if (km.status === 'COMPLETED' || km.status === 'WALKOVER') {
      const loserId = km.loserId || (km.seriesScoreA > km.seriesScoreB ? km.teamB.id : km.teamA.id);
      const loser = standingsMap.get(loserId);
      if (loser) {
        loser.isEliminated = true;
        loser.eliminationStage = 'Knockout Stage';
      }
    }
  }

  // C. Finals: losers of the two lower bracket matches and the Grand Final are out
  const place = (teamId: string | undefined, finalPlace: 1 | 2 | 3 | 4, eliminationStage?: string) => {
    const team = teamId ? standingsMap.get(teamId) : undefined;
    if (!team) return;
    team.finalPlace = finalPlace;
    if (eliminationStage) {
      team.isEliminated = true;
      team.eliminationStage = eliminationStage;
    }
  };
  for (const m of finals) {
    if (m.id === 'LB-M4') place(m.loser?.teamId, 4, '4th Place');
    if (m.id === 'LB-M5') place(m.loser?.teamId, 3, '3rd Place');
    if (m.id === 'GF-M6') {
      place(m.loser?.teamId, 2, 'Runner-Up');
      place(m.winner?.teamId, 1);
    }
  }

  // 4. Convert standings map to list
  const list = Array.from(standingsMap.values());

  // Apply admin manual overrides if stored
  if (typeof window !== 'undefined') {
    try {
      const rawOverrides = localStorage.getItem('wow_standings_overrides_v1');
      if (rawOverrides) {
        const overrides: Record<string, any> = JSON.parse(rawOverrides);
        list.forEach((t) => {
          const ovr = overrides[t.teamId] || overrides[t.teamName];
          if (ovr) {
            if (ovr.points !== undefined) t.points = Number(ovr.points);
            if (ovr.played !== undefined || ovr.matchesPlayed !== undefined) {
              const p = Number(ovr.played ?? ovr.matchesPlayed);
              t.matchesPlayed = p;
              t.played = p;
            }
            if (ovr.wins !== undefined) t.wins = Number(ovr.wins);
            if (ovr.losses !== undefined) t.losses = Number(ovr.losses);
            if (ovr.totalKills !== undefined) t.totalKills = Number(ovr.totalKills);
            if (ovr.roundDifferential !== undefined) t.roundDifferential = Number(ovr.roundDifferential);
          }
        });
      }
    } catch {
      // ignore
    }
  }

  // 4. Sort automatically: Points (desc), Total Kills (desc), Wins (desc)
  list.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.totalKills !== a.totalKills) return b.totalKills - a.totalKills;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return a.teamName.localeCompare(b.teamName);
  });

  // Assign ranks
  list.forEach((t, idx) => {
    t.rank = idx + 1;
  });

  // 5. TOP SEED: the team placed first in the finals bracket, or before the matchups are
  // assigned the highest ranked contender. Nobody is top seed until the knockouts are finished.
  const contenderIds = getContenderIds(matches);
  const assignedTopSeed = bracketMatches?.['UB-M1']?.teamA;
  const topSeed =
    (assignedTopSeed?.isDetermined && list.find((t) => t.teamId === assignedTopSeed.teamId)) ||
    list.find((t) => contenderIds.includes(t.teamId));
  if (topSeed) topSeed.isTopSeed = true;

  return list;
}
