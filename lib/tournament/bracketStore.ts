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

const LOCAL_STORAGE_BRACKET_KEY = 'wow_double_elim_matches_v2';
const LOCAL_STORAGE_SEEDS_KEY = 'wow_double_elim_seeds_v2';
const BRACKET_UPDATE_EVENT = 'wow_bracket_updated';

export type SeedSourceMode = 'SHOWCASE' | 'LIVE_GROUPS';

export function getStoredBracketMatches(): Record<string, BracketMatch> {
  if (typeof window === 'undefined') return createDefaultBracketMatches();
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_BRACKET_KEY);
    if (!raw) {
      const defaults = createDefaultBracketMatches();
      localStorage.setItem(LOCAL_STORAGE_BRACKET_KEY, JSON.stringify(defaults));
      return defaults;
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && parsed['UB-M1']
      ? parsed
      : createDefaultBracketMatches();
  } catch (err) {
    console.warn('Failed to parse stored bracket matches:', err);
    return createDefaultBracketMatches();
  }
}

export function saveStoredBracketMatches(matches: Record<string, BracketMatch>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_BRACKET_KEY, JSON.stringify(matches));
    window.dispatchEvent(new CustomEvent(BRACKET_UPDATE_EVENT, { detail: matches }));
  } catch (err) {
    console.error('Failed to save bracket matches:', err);
  }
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
): void {
  const currentMatches = getStoredBracketMatches();
  const targetKey = Object.keys(currentMatches).find(
    (k) => k === matchId || currentMatches[k].id === matchId
  );

  if (targetKey && currentMatches[targetKey]) {
    currentMatches[targetKey].scoreA = scoreA;
    currentMatches[targetKey].scoreB = scoreB;
    currentMatches[targetKey].status = isWalkover ? 'WALKOVER' : 'COMPLETED';
    currentMatches[targetKey].isWalkover = isWalkover;
    currentMatches[targetKey].walkoverWinnerId = walkoverWinnerId;
    saveStoredBracketMatches(currentMatches);
  }
}

export function useDoubleEliminationBracket() {
  const { standings } = useTournamentData();
  const [matches, setMatches] = useState<Record<string, BracketMatch>>(() => getStoredBracketMatches());
  const [seedMode, setSeedMode] = useState<SeedSourceMode>('SHOWCASE');

  // Compute live group leader seeds if requested
  const liveGroupSeeds: BracketTeamSlot[] = useMemo(() => {
    const a1 = standings.A?.[0];
    const b1 = standings.B?.[0];
    const c1 = standings.C?.[0];
    const d1 = standings.D?.[0];

    if (!a1 || !b1 || !c1 || !d1) return INITIAL_FINAL_FOUR_SEEDS;

    return [
      {
        teamId: a1.teamId,
        name: a1.teamName,
        tag: a1.teamTag,
        initials: a1.initials,
        logoUrl: a1.logoUrl,
        seedText: 'Seed #1 • Group A 1st Place',
        sourcePlaceholder: 'Group A #1',
        isDetermined: true,
      },
      {
        teamId: b1.teamId,
        name: b1.teamName,
        tag: b1.teamTag,
        initials: b1.initials,
        logoUrl: b1.logoUrl,
        seedText: 'Seed #2 • Group B 1st Place',
        sourcePlaceholder: 'Group B #1',
        isDetermined: true,
      },
      {
        teamId: c1.teamId,
        name: c1.teamName,
        tag: c1.teamTag,
        initials: c1.initials,
        logoUrl: c1.logoUrl,
        seedText: 'Seed #3 • Group C 1st Place',
        sourcePlaceholder: 'Group C #1',
        isDetermined: true,
      },
      {
        teamId: d1.teamId,
        name: d1.teamName,
        tag: d1.teamTag,
        initials: d1.initials,
        logoUrl: d1.logoUrl,
        seedText: 'Seed #4 • Group D 1st Place',
        sourcePlaceholder: 'Group D #1',
        isDetermined: true,
      },
    ];
  }, [standings]);

  const activeSeeds = seedMode === 'LIVE_GROUPS' ? liveGroupSeeds : INITIAL_FINAL_FOUR_SEEDS;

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
    };

    window.addEventListener(BRACKET_UPDATE_EVENT, handleUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(BRACKET_UPDATE_EVENT, handleUpdate);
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
      scoreA: number,
      scoreB: number,
      status: 'UPCOMING' | 'LIVE' | 'COMPLETED' | 'WALKOVER' = 'COMPLETED',
      isWalkover = false,
      walkoverWinnerId?: string
    ) => {
      setMatches((prev) => {
        const next = { ...prev };
        const match = { ...next[matchId] };

        if (!match) return prev;

        match.scoreA = scoreA;
        match.scoreB = scoreB;
        match.status = status;
        match.isWalkover = isWalkover;
        match.walkoverWinnerId = walkoverWinnerId;

        next[matchId] = match;
        saveStoredBracketMatches(next);
        return next;
      });
    },
    []
  );

  // Update match schedule date/time
  const updateMatchSchedule = useCallback(
    (matchId: string, date: string, time: string) => {
      setMatches((prev) => {
        const next = { ...prev };
        const match = { ...next[matchId] };
        if (!match) return prev;

        match.date = date;
        match.time = time;
        next[matchId] = match;
        saveStoredBracketMatches(next);
        return next;
      });
    },
    []
  );

  // Reset all bracket results back to initial unplayed state
  const resetBracket = useCallback(() => {
    const defaults = createDefaultBracketMatches(activeSeeds);
    setMatches(defaults);
    saveStoredBracketMatches(defaults);
  }, [activeSeeds]);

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

        // LB-M4 (Lower Semifinal): BADASS 2 - 1 Oblivion eSports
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

  return {
    bracket,
    matches,
    seedMode,
    setSeedMode,
    updateMatchScore,
    updateMatchSchedule,
    resetBracket,
    loadScenario,
  };
}
