/**
 * WHISPERS OF WAR — DOUBLE ELIMINATION BRACKET REACT STORE (Part 5)
 * Central reactive hook and storage manager for the Double Elimination Playoff stage.
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BracketMatch,
  BracketTeamSlot,
  DoubleEliminationBracket,
} from '@/types/bracket';
import {
  createDefaultBracketMatches,
  computeDoubleEliminationBracket,
  INITIAL_FINAL_FOUR_SEEDS,
} from './bracketEngine';
import { useTournamentData } from './store';
import { getKnockoutWinnerIds } from './results';
import { safeSetItem, safeGetItem, safeRemoveItem } from '@/lib/storage/quotaManager';

const LOCAL_STORAGE_BRACKET_KEY = 'wow_double_elim_matches_v2';
const LOCAL_STORAGE_SEEDS_KEY = 'wow_double_elim_seeds_v2';
const BRACKET_UPDATE_EVENT = 'wow_bracket_updated';

export type SeedSourceMode = 'SHOWCASE' | 'LIVE_GROUPS';

/**
 * Sanitizes a BracketMatch to guarantee scoreA and scoreB are strictly numbers
 * and repairs any objects mistakenly assigned.
 */
export function sanitizeBracketMatch(rawMatch: any): BracketMatch {
  if (!rawMatch || typeof rawMatch !== 'object') return rawMatch;
  const match = { ...rawMatch };

  // Repair if scoreA was assigned an object (e.g., { scoreA, scoreB, isWalkover })
  if (match.scoreA && typeof match.scoreA === 'object') {
    const obj = match.scoreA;
    match.scoreA = typeof obj.scoreA === 'number' ? obj.scoreA : 0;
    if (typeof obj.scoreB === 'number') match.scoreB = obj.scoreB;
    if (typeof obj.isWalkover === 'boolean') match.isWalkover = obj.isWalkover;
    if (obj.walkoverWinnerId) match.walkoverWinnerId = obj.walkoverWinnerId;
    if (obj.status) match.status = obj.status;
  }
  if (match.scoreB && typeof match.scoreB === 'object') {
    match.scoreB = typeof match.scoreB.scoreB === 'number' ? match.scoreB.scoreB : 0;
  }

  match.scoreA = typeof match.scoreA === 'number' && !isNaN(match.scoreA) ? match.scoreA : 0;
  match.scoreB = typeof match.scoreB === 'number' && !isNaN(match.scoreB) ? match.scoreB : 0;
  return match;
}

export function getStoredBracketMatches(): Record<string, BracketMatch> {
  if (typeof window === 'undefined') return createDefaultBracketMatches();
  try {
    const raw = safeGetItem(LOCAL_STORAGE_BRACKET_KEY);
    if (!raw) {
      const defaults = createDefaultBracketMatches();
      safeSetItem(LOCAL_STORAGE_BRACKET_KEY, JSON.stringify(defaults));
      return defaults;
    }
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed['UB-M1']) {
      let needsResave = false;
      for (const key of Object.keys(parsed)) {
        if (parsed[key]) {
          if (typeof parsed[key].scoreA !== 'number' || typeof parsed[key].scoreB !== 'number') {
            parsed[key] = sanitizeBracketMatch(parsed[key]);
            needsResave = true;
          }
          if (parsed[key].isPublished !== true) {
            parsed[key].isPublished = false;
          }
        }
      }
      if (needsResave) {
        safeSetItem(LOCAL_STORAGE_BRACKET_KEY, JSON.stringify(parsed));
      }
      return parsed;
    }
    return createDefaultBracketMatches();
  } catch (err) {
    console.warn('Failed to parse stored bracket matches:', err);
    return createDefaultBracketMatches();
  }
}

export function saveStoredBracketMatches(matches: Record<string, BracketMatch>): void {
  if (typeof window === 'undefined') return;
  try {
    // Sanitize all before saving
    const cleanMatches: Record<string, BracketMatch> = {};
    for (const k of Object.keys(matches)) {
      cleanMatches[k] = sanitizeBracketMatch(matches[k]);
    }
    safeSetItem(LOCAL_STORAGE_BRACKET_KEY, JSON.stringify(cleanMatches));
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent(BRACKET_UPDATE_EVENT, { detail: cleanMatches }));
    }, 0);
  } catch (err) {
    console.warn('Recovered from bracket storage warning:', err);
  }
}

export const LOCAL_STORAGE_TOP_SEED_OVERRIDE_KEY = 'wow_manual_top_seed_id';
export const TOP_SEED_UPDATE_EVENT = 'wow_top_seed_changed';

export function getActiveBracketSeeds(): BracketTeamSlot[] {
  if (typeof window !== 'undefined') {
    try {
      const savedSeedsRaw = safeGetItem(LOCAL_STORAGE_SEEDS_KEY);
      if (savedSeedsRaw) {
        const manualSeeds = JSON.parse(savedSeedsRaw);
        if (Array.isArray(manualSeeds) && manualSeeds.length >= 4 && manualSeeds[0]?.isDetermined && manualSeeds[0]?.teamId) {
          return manualSeeds;
        }
      }
    } catch (e) {
      console.warn('Error reading manual seeds from storage:', e);
    }
  }
  return INITIAL_FINAL_FOUR_SEEDS;
}

export function getComputedBracketMatches(): Record<string, BracketMatch> {
  const raw = getStoredBracketMatches();
  const seeds = getActiveBracketSeeds();
  const computed = computeDoubleEliminationBracket(raw, seeds);
  return computed.allMatches;
}

/**
 * Updates a double elimination playoff match score directly from admin operations
 */
export function updateBracketWithMatchResult(
  matchId: string,
  scoreA: number,
  scoreB: number,
  isWalkover = false,
  walkoverWinnerId?: string
): boolean {
  const currentMatches = getStoredBracketMatches();
  const targetKey = Object.keys(currentMatches).find(
    (k) =>
      k === matchId ||
      currentMatches[k].id === matchId ||
      currentMatches[k].matchNumber?.toString() === matchId ||
      `match-${currentMatches[k].matchNumber}` === matchId
  );

  if (targetKey && currentMatches[targetKey]) {
    const cur = currentMatches[targetKey];
    cur.scoreA = typeof scoreA === 'number' ? scoreA : 0;
    cur.scoreB = typeof scoreB === 'number' ? scoreB : 0;
    cur.status = isWalkover ? 'WALKOVER' : 'COMPLETED';
    cur.isWalkover = isWalkover;
    cur.walkoverWinnerId = walkoverWinnerId;

    // Resolve winnerId and loserId
    const isTeamAWinner = isWalkover
      ? (walkoverWinnerId ? walkoverWinnerId === cur.teamA?.teamId : cur.scoreA > cur.scoreB)
      : cur.scoreA > cur.scoreB;
    cur.winnerId = isTeamAWinner ? cur.teamA?.teamId : cur.teamB?.teamId;
    cur.loserId = isTeamAWinner ? cur.teamB?.teamId : cur.teamA?.teamId;

    // Automatically cascade winners into subsequent bracket matches and persist
    const seeds = getActiveBracketSeeds();
    const computed = computeDoubleEliminationBracket(currentMatches, seeds);
    for (const k of Object.keys(computed.allMatches)) {
      if (currentMatches[k]?.isPublished) {
        computed.allMatches[k].isPublished = true;
      }
    }
    saveStoredBracketMatches(computed.allMatches);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('wow_double_elim_updated', { detail: computed.allMatches }));
    }
    return true;
  }
  return false;
}

export function useDoubleEliminationBracket() {
  const { standings, matches: tournamentMatches, teams, overallStandings } = useTournamentData();
  const [matches, setMatches] = useState<Record<string, BracketMatch>>(() => getStoredBracketMatches());
  const [seedMode, setSeedMode] = useState<SeedSourceMode>('LIVE_GROUPS');
  const [manualTopSeedId, setManualTopSeedState] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return safeGetItem(LOCAL_STORAGE_TOP_SEED_OVERRIDE_KEY) || null;
  });

  const setManualTopSeed = useCallback((teamId: string | null) => {
    setManualTopSeedState(teamId);
    if (typeof window !== 'undefined') {
      if (teamId) {
        safeSetItem(LOCAL_STORAGE_TOP_SEED_OVERRIDE_KEY, teamId);
      } else {
        safeRemoveItem(LOCAL_STORAGE_TOP_SEED_OVERRIDE_KEY);
      }
      window.dispatchEvent(new CustomEvent(TOP_SEED_UPDATE_EVENT, { detail: teamId }));
    }
  }, []);

  // Fetch the 4 Contenders for Finals from the Knockout Round (KO-01 to KO-04)
  const knockoutSeeds: BracketTeamSlot[] = useMemo(() => {
    const koCodes = ['KO-01', 'KO-02', 'KO-03', 'KO-04'] as const;
    const koMeta: Record<string, { label: string; defaultA?: any; defaultB?: any }> = {
      'KO-01': { label: 'KO-01 (Group A #1 vs Group B #2)', defaultA: standings.A?.[0], defaultB: standings.B?.[1] },
      'KO-02': { label: 'KO-02 (Group B #1 vs Group A #2)', defaultA: standings.B?.[0], defaultB: standings.A?.[1] },
      'KO-03': { label: 'KO-03 (Group C #1 vs Group D #2)', defaultA: standings.C?.[0], defaultB: standings.D?.[1] },
      'KO-04': { label: 'KO-04 (Group D #1 vs Group C #2)', defaultA: standings.D?.[0], defaultB: standings.C?.[1] },
    };

    // Find knockout matches
    const koMatchesList = koCodes.map((code) => {
      const match = tournamentMatches.find(
        (m) =>
          m.stage === 'KNOCKOUT_STAGE' &&
          (m.formattedMatchNumber === code || m.id === code || m.id === `KNOCKOUT-${code}`)
      );
      return { code, match };
    });

    // Check winners of KO matches
    interface ContenderCandidate extends BracketTeamSlot {
      teamId: string;
      name: string;
      tag: string;
      initials?: string;
      logoUrl?: string;
      sourceCode: string;
      points: number;
      totalKills: number;
      standingRank: number;
      isDetermined: boolean;
      sourcePlaceholder: string;
      isTopSeed?: boolean;
    }

    const determinedContenders: ContenderCandidate[] = [];

    koMatchesList.forEach(({ code, match }) => {
      if (match) {
        const isDone = match.status === 'COMPLETED' || match.status === 'WALKOVER';
        const winningTeamId =
          match.winnerId ||
          (isDone && match.seriesScoreA > match.seriesScoreB
            ? match.teamA.id
            : isDone && match.seriesScoreB > match.seriesScoreA
            ? match.teamB.id
            : undefined);

        if (winningTeamId) {
          const winningTeamObj = winningTeamId === match.teamA.id ? match.teamA : match.teamB;
          // Fetch exact stats and official rank from overall tournament standings
          const standingEntry = overallStandings.find(
            (s) =>
              s.teamId === winningTeamId ||
              s.teamName.toLowerCase().trim() === winningTeamObj.name.toLowerCase().trim() ||
              (winningTeamObj.tag && s.teamTag.toLowerCase().trim() === winningTeamObj.tag.toLowerCase().trim())
          );

          const pts = standingEntry?.points ?? 0;
          const kills = standingEntry?.totalKills ?? 0;
          const standingRank = standingEntry?.rank ?? 999;

          determinedContenders.push({
            teamId: winningTeamId,
            name: winningTeamObj.name,
            tag: winningTeamObj.tag || winningTeamObj.name.slice(0, 3).toUpperCase(),
            initials: winningTeamObj.initials || winningTeamObj.name.slice(0, 3).toUpperCase(),
            logoUrl: winningTeamObj.logoUrl,
            sourceCode: code,
            points: pts,
            totalKills: kills,
            standingRank,
            isDetermined: true,
            sourcePlaceholder: `Winner of ${code}`,
          });
        }
      }
    });

    // Also check any teams in registrations explicitly flagged as isContenderForFinals
    if (typeof window !== 'undefined') {
      try {
        const rawRegs = safeGetItem('wow_registered_teams');
        if (rawRegs) {
          const parsedRegs = JSON.parse(rawRegs);
          if (Array.isArray(parsedRegs)) {
            parsedRegs
              .filter((r: any) => r.isContenderForFinals && r.status === 'APPROVED')
              .forEach((r: any) => {
                if (!determinedContenders.some((c) => c.teamId === r.registrationId || c.name === r.teamName)) {
                  const standingEntry = overallStandings.find(
                    (s) =>
                      s.teamId === r.registrationId ||
                      s.teamName.toLowerCase().trim() === r.teamName.toLowerCase().trim()
                  );
                  determinedContenders.push({
                    teamId: r.registrationId,
                    name: r.teamName,
                    tag: r.clanName || r.teamName.slice(0, 3).toUpperCase(),
                    initials: (r.clanName || r.teamName).slice(0, 3).toUpperCase(),
                    logoUrl: r.teamLogoUrl || r.teamLogoBase64,
                    sourceCode: 'ADVANCED',
                    points: standingEntry?.points ?? 0,
                    totalKills: standingEntry?.totalKills ?? 0,
                    standingRank: standingEntry?.rank ?? 999,
                    isDetermined: true,
                    sourcePlaceholder: 'Contender for Finals',
                  });
                }
              });
          }
        }
      } catch (e) {
        console.warn('Error reading contenders from storage:', e);
      }
    }

    // Fallback: If knockout matches haven't all been completed, ensure 4 contenders from top active standings or showcase
    if (determinedContenders.length < 4 && overallStandings.length >= 4) {
      const activeFromStandings = overallStandings
        .filter((s) => !s.isEliminated && !determinedContenders.some((dc) => dc.teamId === s.teamId || dc.name === s.teamName))
        .slice(0, 4 - determinedContenders.length);

      activeFromStandings.forEach((s, idx) => {
        determinedContenders.push({
          teamId: s.teamId,
          name: s.teamName,
          tag: s.teamTag,
          initials: s.initials,
          logoUrl: s.logoUrl,
          sourceCode: `TOP-${s.rank}`,
          points: s.points,
          totalKills: s.totalKills,
          standingRank: s.rank,
          isDetermined: true,
          sourcePlaceholder: `Contender #${determinedContenders.length + 1}`,
        });
      });
    }

    // Default Sorting: Directly from Standing Table!
    // Priority 1: standingRank (ascending: 1 is on top of standings table)
    // Priority 2: points (descending)
    // Priority 3: total kills (descending)
    determinedContenders.sort((a, b) => {
      if (a.standingRank !== b.standingRank) return a.standingRank - b.standingRank;
      if (b.points !== a.points) return b.points - a.points;
      return b.totalKills - a.totalKills;
    });

    // Check if Super Admin has explicitly chosen a manual top seed
    const activeContenders = determinedContenders.slice(0, 4);
    if (manualTopSeedId) {
      const manualIdx = activeContenders.findIndex((c) => c.teamId === manualTopSeedId);
      if (manualIdx > 0) {
        // Move the Super Admin chosen top seed to index 0
        const [chosen] = activeContenders.splice(manualIdx, 1);
        activeContenders.unshift(chosen);
      }
    }

    // Mark isTopSeed on the 0-index contender
    activeContenders.forEach((c, idx) => {
      c.isTopSeed = idx === 0;
    });

    return activeContenders;
  }, [tournamentMatches, overallStandings, manualTopSeedId]);

  // Check if Super Admin has manually assigned/confirmed the Double Elimination matchups (Requirement 17 & 18)
  const isMatchupsConfigured = useMemo(() => {
    if (typeof window === 'undefined') return false;
    try {
      const raw = safeGetItem(LOCAL_STORAGE_SEEDS_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length >= 4 && Boolean(parsed[0]?.isDetermined && parsed[0]?.teamId);
    } catch {
      return false;
    }
  }, [matches]);

  // Double Elimination Seeds: ONLY use manual seeds if configured by Super Admin (Requirement 17).
  // Otherwise, return unassigned placeholder seeds until Super Admin chooses Top Seed opponent and confirms matchups.
  const activeSeeds = useMemo((): BracketTeamSlot[] => {
    if (typeof window !== 'undefined') {
      try {
        const savedSeedsRaw = safeGetItem(LOCAL_STORAGE_SEEDS_KEY);
        if (savedSeedsRaw) {
          const manualSeeds = JSON.parse(savedSeedsRaw);
          if (Array.isArray(manualSeeds) && manualSeeds.length >= 4 && manualSeeds[0]?.isDetermined && manualSeeds[0]?.teamId) {
            return manualSeeds;
          }
        }
      } catch (e) {
        console.warn('Error reading manual seeds from storage:', e);
      }
    }

    // Per Requirement 17: DO NOT assign Final Four matches automatically!
    // The 4 contenders must appear in Contenders for Finals section first.
    return [
      {
        teamId: '',
        name: 'Awaiting Top Seed Selection',
        tag: 'TBD',
        initials: 'TBD',
        seedText: 'UB-01 Slot 1 • Top Seed',
        sourcePlaceholder: 'Top Seed (Contender for Finals)',
        isDetermined: false,
      },
      {
        teamId: '',
        name: 'Awaiting Matchup Assignment',
        tag: 'TBD',
        initials: 'TBD',
        seedText: 'UB-02 Slot 1 • Contender for Finals',
        sourcePlaceholder: 'Contender for Finals',
        isDetermined: false,
      },
      {
        teamId: '',
        name: 'Awaiting Matchup Assignment',
        tag: 'TBD',
        initials: 'TBD',
        seedText: 'UB-02 Slot 2 • Contender for Finals',
        sourcePlaceholder: 'Contender for Finals',
        isDetermined: false,
      },
      {
        teamId: '',
        name: 'Awaiting Opponent Selection',
        tag: 'TBD',
        initials: 'TBD',
        seedText: 'UB-01 Slot 2 • Opponent of Top Seed',
        sourcePlaceholder: 'Selected Opponent of Top Seed',
        isDetermined: false,
      },
    ];
  }, [tournamentMatches, matches]);

  // Configure Double Elimination Matchups (Requirement 17 & 18):
  // Top Seed chooses opponent for UB-01; remaining 2 contenders form UB-02.
  const configureDoubleElimMatchups = useCallback(
    (topSeedTeamId: string, opponentTeamId: string): { success: boolean; error?: string } => {
      const decided = getKnockoutWinnerIds(tournamentMatches).length;
      if (decided < 4) {
        return { success: false, error: `Finish the Knockout Stage first: ${decided} of 4 matches have a result.` };
      }
      const topSeed = knockoutSeeds.find((c) => c.teamId === topSeedTeamId);
      const opponent = knockoutSeeds.find((c) => c.teamId === opponentTeamId);
      const remaining = knockoutSeeds.filter(
        (c) => c.teamId !== topSeedTeamId && c.teamId !== opponentTeamId
      );

      if (!topSeed || !opponent || remaining.length < 2) {
        return { success: false, error: 'Could not resolve all 4 contenders for Double Elimination.' };
      }

      // Slot 0: Top Seed (UB-M1 Team A)
      // Slot 1: Remaining 1 (UB-M2 Team A)
      // Slot 2: Remaining 2 (UB-M2 Team B)
      // Slot 3: Opponent (UB-M1 Team B)
      const newSeeds: BracketTeamSlot[] = [
        {
          teamId: topSeed.teamId,
          name: topSeed.name,
          tag: topSeed.tag,
          initials: topSeed.initials,
          logoUrl: topSeed.logoUrl,
          seedText: 'Seed #1 • TOP SEED (Advantage Choice)',
          sourcePlaceholder: 'Top Seed',
          isDetermined: true,
        },
        {
          teamId: remaining[0].teamId,
          name: remaining[0].name,
          tag: remaining[0].tag,
          initials: remaining[0].initials,
          logoUrl: remaining[0].logoUrl,
          seedText: 'Contender for Finals',
          sourcePlaceholder: 'Contender for Finals',
          isDetermined: true,
        },
        {
          teamId: remaining[1].teamId,
          name: remaining[1].name,
          tag: remaining[1].tag,
          initials: remaining[1].initials,
          logoUrl: remaining[1].logoUrl,
          seedText: 'Contender for Finals',
          sourcePlaceholder: 'Contender for Finals',
          isDetermined: true,
        },
        {
          teamId: opponent.teamId,
          name: opponent.name,
          tag: opponent.tag,
          initials: opponent.initials,
          logoUrl: opponent.logoUrl,
          seedText: 'Top Seed Selected Opponent',
          sourcePlaceholder: 'Selected Opponent',
          isDetermined: true,
        },
      ];

      safeSetItem(LOCAL_STORAGE_SEEDS_KEY, JSON.stringify(newSeeds));

      const existingBracket = getStoredBracketMatches();
      const updatedBracket = createDefaultBracketMatches(newSeeds);
      for (const k of Object.keys(updatedBracket)) {
        updatedBracket[k].isPublished = Boolean(existingBracket[k]?.isPublished);
      }
      saveStoredBracketMatches(updatedBracket);
      setMatches(updatedBracket);

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(BRACKET_UPDATE_EVENT, { detail: updatedBracket }));
        window.dispatchEvent(new CustomEvent('wow_double_elim_updated', { detail: updatedBracket }));
      }

      return { success: true };
    },
    [knockoutSeeds, tournamentMatches]
  );

  const resetDoubleElimMatchups = useCallback(() => {
    try {
      safeRemoveItem(LOCAL_STORAGE_SEEDS_KEY);
    } catch {
      // ignore
    }
    const clean = createDefaultBracketMatches();
    for (const k of Object.keys(clean)) {
      clean[k].isPublished = false;
    }
    saveStoredBracketMatches(clean);
    setMatches(clean);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(BRACKET_UPDATE_EVENT, { detail: clean }));
      window.dispatchEvent(new CustomEvent('wow_double_elim_updated', { detail: clean }));
    }
  }, []);

  // Listen to cross-component and storage updates
  useEffect(() => {
    const handleUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<Record<string, BracketMatch>>;
      if (customEvent.detail) {
        setMatches(customEvent.detail);
      } else {
        setMatches(getStoredBracketMatches());
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === LOCAL_STORAGE_BRACKET_KEY) {
        setMatches(getStoredBracketMatches());
      }
      if (e.key === LOCAL_STORAGE_TOP_SEED_OVERRIDE_KEY) {
        setManualTopSeedState(e.newValue);
      }
    };

    const handleTopSeedUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<string | null>;
      setManualTopSeedState(customEvent.detail ?? null);
    };

    const handleAdminSync = () => {
      setMatches(getStoredBracketMatches());
    };

    window.addEventListener(BRACKET_UPDATE_EVENT, handleUpdate);
    window.addEventListener('wow_double_elim_updated', handleUpdate);
    window.addEventListener('wow_admin_state_changed', handleAdminSync);
    window.addEventListener(TOP_SEED_UPDATE_EVENT, handleTopSeedUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(BRACKET_UPDATE_EVENT, handleUpdate);
      window.removeEventListener('wow_double_elim_updated', handleUpdate);
      window.removeEventListener('wow_admin_state_changed', handleAdminSync);
      window.removeEventListener(TOP_SEED_UPDATE_EVENT, handleTopSeedUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Recalculate bracket progression dynamically
  const bracket: DoubleEliminationBracket = useMemo(() => {
    return computeDoubleEliminationBracket(matches, activeSeeds);
  }, [matches, activeSeeds]);

  // Update score for a match (BO3: 2-0, 2-1, walkover, or reset)
  const updateMatchScore = useCallback(
    (
      matchId: string,
      scoreAOrConfig:
        | number
        | {
            scoreA?: number;
            scoreB?: number;
            status?: 'UPCOMING' | 'LIVE' | 'COMPLETED' | 'WALKOVER';
            isWalkover?: boolean;
            walkoverWinnerId?: string;
          },
      scoreBParam?: number,
      statusParam: 'UPCOMING' | 'LIVE' | 'COMPLETED' | 'WALKOVER' = 'COMPLETED',
      isWalkoverParam = false,
      walkoverWinnerIdParam?: string
    ) => {
      let finalScoreA = 0;
      let finalScoreB = 0;
      let finalStatus: 'UPCOMING' | 'LIVE' | 'COMPLETED' | 'WALKOVER' = 'COMPLETED';
      let finalIsWalkover = false;
      let finalWalkoverWinnerId: string | undefined = undefined;

      if (typeof scoreAOrConfig === 'object' && scoreAOrConfig !== null) {
        finalScoreA = typeof scoreAOrConfig.scoreA === 'number' ? scoreAOrConfig.scoreA : 0;
        finalScoreB = typeof scoreAOrConfig.scoreB === 'number' ? scoreAOrConfig.scoreB : 0;
        finalStatus =
          scoreAOrConfig.status || (scoreAOrConfig.isWalkover ? 'WALKOVER' : 'COMPLETED');
        finalIsWalkover = Boolean(scoreAOrConfig.isWalkover);
        finalWalkoverWinnerId = scoreAOrConfig.walkoverWinnerId;
      } else {
        finalScoreA = typeof scoreAOrConfig === 'number' ? scoreAOrConfig : 0;
        finalScoreB = typeof scoreBParam === 'number' ? scoreBParam : 0;
        finalStatus = statusParam;
        finalIsWalkover = Boolean(isWalkoverParam);
        finalWalkoverWinnerId = walkoverWinnerIdParam;
      }

      setMatches((prev) => {
        const rawMatch = prev[matchId];
        if (!rawMatch) return prev;

        const match = sanitizeBracketMatch({ ...rawMatch });
        match.scoreA = finalScoreA;
        match.scoreB = finalScoreB;
        match.status = finalStatus;
        match.isWalkover = finalIsWalkover;
        match.walkoverWinnerId = finalWalkoverWinnerId;

        const next = { ...prev, [matchId]: match };
        // Save to persistent storage outside of setState updater
        setTimeout(() => {
          saveStoredBracketMatches(next);
        }, 0);
        return next;
      });
    },
    []
  );

  // Update match schedule date/time/venue
  const updateMatchSchedule = useCallback(
    (matchId: string, date: string, time: string, venue?: string) => {
      setMatches((prev) => {
        const rawMatch = prev[matchId];
        if (!rawMatch) return prev;

        const match = { ...rawMatch };
        match.date = date;
        match.time = time;
        if (venue !== undefined) {
          (match as any).venue = venue && venue.trim() ? venue.trim() : 'Online / TBA';
        }
        const next = { ...prev, [matchId]: match };
        setTimeout(() => {
          saveStoredBracketMatches(next);
        }, 0);
        return next;
      });
    },
    []
  );

  // Reset all bracket results back to initial unplayed state
  const resetBracket = useCallback(() => {
    // Read the matchups fresh: a tournament reset clears them just before calling this
    const defaults = createDefaultBracketMatches(getActiveBracketSeeds());
    setMatches(defaults);
    saveStoredBracketMatches(defaults);
  }, []);

  // Quick preset loader (e.g. testing prompt example where Crimson Shogunate beats BADASS 2-0)
  const loadScenario = useCallback(
    (scenario: 'PROMPT_EXAMPLE' | 'FULL_TOURNAMENT' | 'CLEAN') => {
      if (scenario === 'CLEAN') {
        const fresh = createDefaultBracketMatches(activeSeeds);
        setMatches(fresh);
        saveStoredBracketMatches(fresh);
        return;
      }

      if (scenario === 'PROMPT_EXAMPLE') {
        const fresh = createDefaultBracketMatches(INITIAL_FINAL_FOUR_SEEDS);
        // Match 1: Crimson Shogunate beats BADASS 2-0
        fresh['UB-M1'].scoreA = 2;
        fresh['UB-M1'].scoreB = 0;
        fresh['UB-M1'].status = 'COMPLETED';

        // Match 2: Titan Vanguard beats Oblivion eSports 2-1
        fresh['UB-M2'].scoreA = 2;
        fresh['UB-M2'].scoreB = 1;
        fresh['UB-M2'].status = 'COMPLETED';

        setSeedMode('SHOWCASE');
        setMatches(fresh);
        saveStoredBracketMatches(fresh);
        return;
      }

      if (scenario === 'FULL_TOURNAMENT') {
        const fresh = createDefaultBracketMatches(INITIAL_FINAL_FOUR_SEEDS);
        // UB-M1: Crimson Shogunate 2 - 0 BADASS
        fresh['UB-M1'].scoreA = 2;
        fresh['UB-M1'].scoreB = 0;
        fresh['UB-M1'].status = 'COMPLETED';

        // UB-M2: Titan Vanguard 2 - 1 Oblivion eSports
        fresh['UB-M2'].scoreA = 2;
        fresh['UB-M2'].scoreB = 1;
        fresh['UB-M2'].status = 'COMPLETED';

        // UB-M3 (Upper Final): Crimson Shogunate 2 - 1 Titan Vanguard
        fresh['UB-M3'].scoreA = 2;
        fresh['UB-M3'].scoreB = 1;
        fresh['UB-M3'].status = 'COMPLETED';

        // LB-M4 (LB-01): BADASS 2 - 1 Oblivion eSports
        fresh['LB-M4'].scoreA = 2;
        fresh['LB-M4'].scoreB = 1;
        fresh['LB-M4'].status = 'COMPLETED';

        // LB-M5 (Lower Final): Titan Vanguard 2 - 0 BADASS
        fresh['LB-M5'].scoreA = 2;
        fresh['LB-M5'].scoreB = 0;
        fresh['LB-M5'].status = 'COMPLETED';

        // GF-M6 (Grand Final): Crimson Shogunate 2 - 1 Titan Vanguard
        fresh['GF-M6'].scoreA = 2;
        fresh['GF-M6'].scoreB = 1;
        fresh['GF-M6'].status = 'COMPLETED';

        setSeedMode('SHOWCASE');
        setMatches(fresh);
        saveStoredBracketMatches(fresh);
      }
    },
    [activeSeeds]
  );

  const isManualTopSeed = Boolean(
    manualTopSeedId && knockoutSeeds.some((c) => c.teamId === manualTopSeedId)
  );

  return {
    bracket,
    matches,
    seedMode,
    setSeedMode,
    updateMatchScore,
    updateMatchSchedule,
    resetBracket,
    loadScenario,
    contenders: knockoutSeeds,
    topSeed: knockoutSeeds[0] || null,
    manualTopSeedId,
    setManualTopSeed,
    isManualTopSeed,
    isMatchupsConfigured,
    configureDoubleElimMatchups,
    resetDoubleElimMatchups,
  };
}
