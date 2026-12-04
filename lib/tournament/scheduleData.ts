/**
 * WHISPERS OF WAR — OFFICIAL TOURNAMENT TEAMS & MATCH SCHEDULE
 * Clean production dataset: Starts empty for real tournament administration.
 * Matches and teams are dynamically registered, seeded, and managed by Superadmins.
 */

import { TournamentTeamRef } from './scoring';
import { TournamentMatch } from '@/types';

/**
 * Production source of truth starts with zero placeholder teams.
 * Real teams are populated as squads register and are approved by Superadmin.
 */
export const OFFICIAL_TEAMS: TournamentTeamRef[] = [];

/**
 * Production schedule starts clean.
 * Real fixtures are generated and scheduled by Superadmins.
 */
export const INITIAL_MATCHES: TournamentMatch[] = [];
