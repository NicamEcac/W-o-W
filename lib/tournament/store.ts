/**
 * WHISPERS OF WAR — TOURNAMENT DATA STORE & LIVE REACTION SYSTEM
 * Manages matches, computes real-time standings using centralized scoring engine,
 * and synchronizes with localStorage and Google Apps Script backend.
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { TournamentMatch, GroupStanding, KnockoutMatchPairing } from '@/types';
import { BracketMatch } from '@/types/bracket';
import { OFFICIAL_TEAMS, INITIAL_MATCHES } from './scheduleData';
import {
  calculateGroupStandings,
  calculateOverallStandings,
  generateKnockoutPairings,
  TournamentTeamRef,
  OverallTournamentStanding,
} from './scoring';
import { safeSetItem, safeGetItem, safeRemoveItem } from '@/lib/storage/quotaManager';
import { createDefaultBracketMatches, INITIAL_FINAL_FOUR_SEEDS } from './bracketEngine';
import { getComputedBracketMatches, saveStoredBracketMatches } from './bracketStore';
import { getPublishedStatus } from './results';

const LOCAL_STORAGE_MATCHES_KEY = 'wow_tournament_matches_v1';
const metaEnv = (import.meta as unknown as { env?: Record<string, string> }).env;
const APPS_SCRIPT_URL =
  metaEnv?.VITE_GOOGLE_APPS_SCRIPT_URL ||
  (typeof process !== 'undefined' ? process.env?.NEXT_PUBLIC_GOOGLE_APPS_SCRIPT_URL : '') ||
  'https://script.google.com/macros/s/AKfycbyBNKUGMZK2EEzuphOJE74ntBlkkCTiFxl0AOvwvq10luO6GpAvsu5yakDjMdTjAx8u/exec';

// Custom event for cross-component reactive updates in the single page app
const MATCHES_UPDATE_EVENT = 'wow_matches_updated';

export function getRegisteredTournamentTeams(allowUninformed = false): TournamentTeamRef[] {
  if (typeof window === 'undefined') return [];
  try {
    if (!allowUninformed) {
      let groupsInformed = false;
      try {
        const rawSettings =
          localStorage.getItem('wow_tournament_settings_v1') ||
          localStorage.getItem('wow_admin_settings');
        if (rawSettings) {
          const parsedSettings = JSON.parse(rawSettings);
          groupsInformed = Boolean(parsedSettings.groupsInformed);
        }
      } catch {
        groupsInformed = false;
      }
      // Group information remains hidden until Super Admin officially informs teams of their groups
      if (!groupsInformed) return [];
    }

    const raw = localStorage.getItem('wow_registered_teams');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const seenIds = new Set<string>();
    const seenTeams = new Set<string>();
    const result: TournamentTeamRef[] = [];

    for (let i = 0; i < parsed.length; i++) {
      const r = parsed[i];
      if (r && r.status === 'APPROVED' && r.group) {
        let teamId = (r.registrationId || r.id || '').trim();
        const teamKey = `${(r.teamName || '').trim().toLowerCase()}_${r.group}`;
        if (seenTeams.has(teamKey)) {
          continue;
        }
        seenTeams.add(teamKey);

        if (!teamId || seenIds.has(teamId)) {
          let suffix = 2;
          let candidate = `${teamId || `WOW-2026-${String(i + 1).padStart(3, '0')}`}-${suffix}`;
          while (seenIds.has(candidate)) {
            suffix++;
            candidate = `${teamId || `WOW-2026-${String(i + 1).padStart(3, '0')}`}-${suffix}`;
          }
          teamId = candidate;
        }
        seenIds.add(teamId);

        result.push({
          id: teamId,
          name: r.teamName,
          tag: r.clanName || r.teamName.slice(0, 3).toUpperCase(),
          initials: (r.clanName || r.teamName).slice(0, 3).toUpperCase(),
          group: r.group as 'A' | 'B' | 'C' | 'D',
          logoUrl: r.teamLogoUrl || r.teamLogoBase64,
        });
      }
    }
    return result;
  } catch (e) {
    return [];
  }
}

/**
 * Load matches from localStorage or fallback to canonical schedule
 */
export function getStoredMatches(): TournamentMatch[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = safeGetItem(LOCAL_STORAGE_MATCHES_KEY);
    if (!raw) {
      safeSetItem(LOCAL_STORAGE_MATCHES_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      // One-time cleanup for any leftover demo matches with Apex Predators or team-apx
      const hasOldDemo = parsed.some(
        (m: any) =>
          m.teamA?.id === 'team-apx' ||
          m.teamA?.name === 'Apex Predators' ||
          m.id === 'match-01'
      );
      if (hasOldDemo) {
        safeSetItem(LOCAL_STORAGE_MATCHES_KEY, JSON.stringify([]));
        return [];
      }

      // Rehydrate team logos from registered teams or official teams if stripped for quota savings
      const teams = getRegisteredTournamentTeams(true);
      const logoMap = new Map<string, string>();
      for (const t of teams) {
        if (t.logoUrl) {
          logoMap.set(t.id, t.logoUrl);
          logoMap.set(t.name.toLowerCase().trim(), t.logoUrl);
        }
      }
      for (const ot of OFFICIAL_TEAMS) {
        if (ot.logoUrl) {
          logoMap.set(ot.id, ot.logoUrl);
          logoMap.set(ot.name.toLowerCase().trim(), ot.logoUrl);
        }
      }

      return parsed.map((m: TournamentMatch) => {
        const logoA =
          m.teamA?.logoUrl ||
          (m.teamA?.id ? logoMap.get(m.teamA.id) : undefined) ||
          (m.teamA?.name ? logoMap.get(m.teamA.name.toLowerCase().trim()) : undefined);
        const logoB =
          m.teamB?.logoUrl ||
          (m.teamB?.id ? logoMap.get(m.teamB.id) : undefined) ||
          (m.teamB?.name ? logoMap.get(m.teamB.name.toLowerCase().trim()) : undefined);
        return {
          ...m,
          // Older saves left republished matches marked as drafts, which hid them from the homepage
          status: m.isPublished ? getPublishedStatus(m) : m.status,
          teamA: { ...m.teamA, logoUrl: logoA },
          teamB: { ...m.teamB, logoUrl: logoB },
        };
      });
    }
    return [];
  } catch (err) {
    console.warn('Failed to parse stored matches, starting empty:', err);
    return [];
  }
}

/**
 * Save matches to localStorage and broadcast change event
 */
export function saveStoredMatches(matches: TournamentMatch[]): void {
  if (typeof window === 'undefined') return;
  try {
    // Strip repetitive data URIs (e.g. data:image/svg+xml) from match team logos before serializing
    // They are rehydrated on load from registered teams, saving up to 90% storage space and preventing QuotaExceededError
    const leanMatches = matches.map((m) => {
      let teamA = m.teamA;
      let teamB = m.teamB;
      if (teamA?.logoUrl && teamA.logoUrl.startsWith('data:')) {
        teamA = { ...teamA, logoUrl: undefined };
      }
      if (teamB?.logoUrl && teamB.logoUrl.startsWith('data:')) {
        teamB = { ...teamB, logoUrl: undefined };
      }
      return {
        ...m,
        teamA,
        teamB,
      };
    });

    safeSetItem(LOCAL_STORAGE_MATCHES_KEY, JSON.stringify(leanMatches));
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent(MATCHES_UPDATE_EVENT, { detail: matches }));
    }, 0);
  } catch (err) {
    console.warn('Recovered from match storage warning:', err);
  }
}

/**
 * Helper to format match date for display avoiding timezone conversion offsets
 */
export function formatMatchDateDisplay(dateStr?: string): string {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  const parts = trimmed.split('-');
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
      const d = new Date(year, month, day);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
    }
  }
  try {
    return new Date(trimmed).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
  } catch {
    return trimmed;
  }
}

/**
 * Reset matches back to clean slate: clears all matches across all stages,
 * unassigns groups from teams, and clears contenders for finals (teams preserved).
 */
export function resetToInitialMatches(): TournamentMatch[] {
  if (typeof window !== 'undefined') {
    safeSetItem(LOCAL_STORAGE_MATCHES_KEY, JSON.stringify([]));

    // Clear group assignments and contenders from registered teams (teams preserved)
    try {
      const rawRegs = localStorage.getItem('wow_registered_teams');
      if (rawRegs) {
        const parsed = JSON.parse(rawRegs);
        if (Array.isArray(parsed)) {
          const cleared = parsed.map((t: any) => {
            const { group, isContenderForFinals, isFinalist, ...rest } = t;
            return {
              ...rest,
              group: undefined,
              isContenderForFinals: false,
              isFinalist: false,
            };
          });
          safeSetItem('wow_registered_teams', JSON.stringify(cleared));
        }
      }

      // Reset groups informed in settings
      const rawSettings = localStorage.getItem('wow_tournament_settings_v1') || localStorage.getItem('wow_admin_settings');
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings);
        parsed.groupsInformed = false;
        parsed.groupsInformedAt = undefined;
        safeSetItem('wow_tournament_settings_v1', JSON.stringify(parsed));
      }

      safeRemoveItem('wow_double_elim_seeds_v2');
      safeRemoveItem('wow_standings_overrides_v1');
      safeRemoveItem('wow_standings_manual_overrides');
      safeRemoveItem('wow_contenders_for_finals');
      safeRemoveItem('wow_tiebreak_resolutions');
    } catch (e) {
      console.warn('Error clearing groups and contenders on reset matches:', e);
    }

    // Reset double elimination bracket to clean unplayed and unpublished defaults
    try {
      const cleanBracket = createDefaultBracketMatches(INITIAL_FINAL_FOUR_SEEDS);
      for (const k of Object.keys(cleanBracket)) {
        cleanBracket[k].isPublished = false;
      }
      saveStoredBracketMatches(cleanBracket);
    } catch (e) {
      console.warn('Error resetting bracket in resetToInitialMatches:', e);
    }

    setTimeout(() => {
      window.dispatchEvent(new CustomEvent(MATCHES_UPDATE_EVENT, { detail: [] }));
      window.dispatchEvent(new CustomEvent('wow_registrations_updated'));
      window.dispatchEvent(new CustomEvent('wow_standings_updated'));
      window.dispatchEvent(new CustomEvent('wow_double_elim_updated'));
      window.dispatchEvent(new CustomEvent('wow_bracket_updated'));
      window.dispatchEvent(new CustomEvent('wow_admin_state_changed'));
    }, 0);
    return [];
  }
  return [];
}

/**
 * React Hook providing live matches, auto-computed standings, and knockout pairings.
 * Guarantees that changing any match immediately recalculates standings across the app.
 */
export function useTournamentData() {
  const [matches, setMatches] = useState<TournamentMatch[]>(() => getStoredMatches());
  const [teams, setTeams] = useState<TournamentTeamRef[]>(() => getRegisteredTournamentTeams());
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  // Listen for internal broadcasts and cross-tab storage changes
  useEffect(() => {
    const handleUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<TournamentMatch[]>;
      if (customEvent.detail) {
        setMatches(customEvent.detail);
      } else {
        setMatches(getStoredMatches());
      }
      setTeams(getRegisteredTournamentTeams());
      setLastUpdated(new Date());
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === LOCAL_STORAGE_MATCHES_KEY) {
        setMatches(getStoredMatches());
        setLastUpdated(new Date());
      }
      if (e.key === 'wow_registered_teams') {
        setTeams(getRegisteredTournamentTeams());
      }
      if (e.key === 'wow_double_elim_matches_v2' || e.key === 'wow_double_elim_seeds_v2') {
        setLastUpdated(new Date());
      }
    };

    const handleRegistrationChange = () => {
      setTeams(getRegisteredTournamentTeams());
    };

    const handleStandingsChange = () => {
      setLastUpdated(new Date());
      setTeams(getRegisteredTournamentTeams());
    };

    window.addEventListener(MATCHES_UPDATE_EVENT, handleUpdate);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('wow_registrations_updated', handleRegistrationChange);
    window.addEventListener('wow_standings_updated', handleStandingsChange);
    // Finals results count in the standings too
    window.addEventListener('wow_bracket_updated', handleStandingsChange);
    return () => {
      window.removeEventListener(MATCHES_UPDATE_EVENT, handleUpdate);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('wow_registrations_updated', handleRegistrationChange);
      window.removeEventListener('wow_standings_updated', handleStandingsChange);
      window.removeEventListener('wow_bracket_updated', handleStandingsChange);
    };
  }, []);

  // Fetch live matches from Google Apps Script if configured
  const fetchLiveMatches = useCallback(async () => {
    if (!APPS_SCRIPT_URL) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${APPS_SCRIPT_URL}?action=getMatches`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          const local = getStoredMatches();
          const localCompleted = local.filter((m) => m.status === 'COMPLETED' || m.status === 'WALKOVER').length;
          const remoteCompleted = json.data.filter((m: any) => m.status === 'COMPLETED' || m.status === 'WALKOVER').length;
          // Only overwrite if remote has at least as many completed results as local
          if (remoteCompleted >= localCompleted) {
            setMatches(json.data);
            saveStoredMatches(json.data);
            setLastUpdated(new Date());
          }
        }
      }
    } catch (err) {
      console.info('Using client cache for matches (backend offline or unconfigured)');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveMatches();
  }, [fetchLiveMatches]);

  // Update a single match result (used by referee scorecard, simulator, and admin)
  const updateMatchResult = useCallback((updatedMatch: TournamentMatch) => {
    setMatches((prev) => {
      const next = prev.map((m) => (m.id === updatedMatch.id ? updatedMatch : m));
      saveStoredMatches(next);
      return next;
    });
    setLastUpdated(new Date());
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('wow_standings_updated'));
      }, 0);
    }
  }, []);

  // Compute standings in real time directly from match data via centralized scoring engine
  const standings = useMemo(() => calculateGroupStandings(teams, matches), [teams, matches, lastUpdated]);

  // Derive knockout bracket pairings dynamically from current standings
  const knockoutPairings = useMemo(() => generateKnockoutPairings(standings), [standings]);

  // Finals matches (double elimination and Grand Final) are stored separately from the other matches
  const bracketMatches = useMemo((): Record<string, BracketMatch> => getComputedBracketMatches(), [matches, lastUpdated]);

  // Overall standings for all 16 teams, from the first group match to the Grand Final
  const overallStandings = useMemo(
    () => calculateOverallStandings(teams, matches, bracketMatches),
    [teams, matches, bracketMatches, lastUpdated]
  );

  return {
    matches,
    teams,
    standings,
    knockoutPairings,
    overallStandings,
    bracketMatches,
    isLoading,
    lastUpdated,
    updateMatchResult,
    refreshMatches: fetchLiveMatches,
    resetMatches: resetToInitialMatches,
  };
}
