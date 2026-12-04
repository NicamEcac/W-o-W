/**
 * API Architecture Layer
 * Future endpoints for tournament data, team registrations, and admin sync.
 */

export const API_ENDPOINTS = {
  TOURNAMENT_INFO: '/api/tournament',
  MATCHES: '/api/matches',
  BRACKETS: '/api/brackets',
  STANDINGS: '/api/standings',
  TEAMS: '/api/teams',
  REGISTER: '/api/register',
  ADMIN_AUTH: '/api/admin/auth',
} as const;

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
}
