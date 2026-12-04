/**
 * WHISPERS OF WAR — TOURNAMENT DATA STORE & LIVE REACTION SYSTEM
 * Manages matches, computes real-time standings using centralized scoring engine,
 * and synchronizes with localStorage and Google Apps Script backend.
 */

import { useState, useEffect, useCallback } from 'react';
import { TournamentMatch, GroupStanding, KnockoutMatchPairing } from '@/types';
import { OFFICIAL_TEAMS, INITIAL_MATCHES } from './scheduleData';
import {
  calculateGroupStandings,
  generateKnockoutPairings,
  TournamentTeamRef,
} from './scoring';

const LOCAL_STORAGE_MATCHES_KEY = 'wow_tournament_matches_v1';
const metaEnv = (import.meta as unknown as { env?: Record<string, string> }).env;
const APPS_SCRIPT_URL =
  metaEnv?.VITE_GOOGLE_APPS_SCRIPT_URL ||
  (typeof process !== 'undefined' ? process.env?.NEXT_PUBLIC_GOOGLE_APPS_SCRIPT_URL : '') ||
  'https://script.google.com/macros/s/AKfycbyBNKUGMZK2EEzuphOJE74ntBlkkCTiFxl0AOvwvq10luO6GpAvsu5yakDjMdTjAx8u/exec';

// Custom event for cross-component reactive updates in the single page app
const MATCHES_UPDATE_EVENT = 'wow_matches_updated';

/**
 * Load matches from localStorage or fallback to canonical schedule
 */
export function getStoredMatches(): TournamentMatch[] {
  if (typeof window === 'undefined') return INITIAL_MATCHES;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_MATCHES_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_MATCHES_KEY, JSON.stringify(INITIAL_MATCHES));
      return INITIAL_MATCHES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_MATCHES;
  } catch (err) {
    console.warn('Failed to parse stored matches, using defaults:', err);
    return INITIAL_MATCHES;
  }
}

/**
 * Save matches to localStorage and broadcast change event
 */
export function saveStoredMatches(matches: TournamentMatch[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_MATCHES_KEY, JSON.stringify(matches));
    window.dispatchEvent(new CustomEvent(MATCHES_UPDATE_EVENT, { detail: matches }));
  } catch (err) {
    console.error('Failed to save matches to localStorage:', err);
  }
}

/**
 * Reset matches back to default initial schedule
 */
export function resetToInitialMatches(): TournamentMatch[] {
  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_MATCHES_KEY, JSON.stringify(INITIAL_MATCHES));
    window.dispatchEvent(new CustomEvent(MATCHES_UPDATE_EVENT, { detail: INITIAL_MATCHES }));
  }
  return INITIAL_MATCHES;
}

/**
 * React Hook providing live matches, auto-computed standings, and knockout pairings.
 * Guarantees that changing any match immediately recalculates standings across the app.
 */
export function useTournamentData() {
  const [matches, setMatches] = useState<TournamentMatch[]>(() => getStoredMatches());
  const [teams] = useState<TournamentTeamRef[]>(OFFICIAL_TEAMS);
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
      setLastUpdated(new Date());
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === LOCAL_STORAGE_MATCHES_KEY) {
        setMatches(getStoredMatches());
        setLastUpdated(new Date());
      }
    };

    window.addEventListener(MATCHES_UPDATE_EVENT, handleUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(MATCHES_UPDATE_EVENT, handleUpdate);
      window.removeEventListener('storage', handleStorage);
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
          setMatches(json.data);
          saveStoredMatches(json.data);
          setLastUpdated(new Date());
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
  }, []);

  // Compute standings in real time directly from match data via centralized scoring engine
  const standings = calculateGroupStandings(teams, matches);

  // Derive knockout bracket pairings dynamically from current standings
  const knockoutPairings = generateKnockoutPairings(standings);

  return {
    matches,
    teams,
    standings,
    knockoutPairings,
    isLoading,
    lastUpdated,
    updateMatchResult,
    refreshMatches: fetchLiveMatches,
    resetMatches: resetToInitialMatches,
  };
}
