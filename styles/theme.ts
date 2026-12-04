/**
 * WHISPERS OF WAR — Official Design Tokens & Theme Configuration
 * Organizer: INFINITY LK ESPORTS
 */

export const THEME_COLORS = {
  // Crimson System
  crimsonPrimary: '#C1121F',
  crimsonBright: '#E63946',
  crimsonDark: '#7F1D1D',

  // Surfaces & Backgrounds
  bgBlack: '#050505',
  bgSurface: '#0B0B0B',
  bgCard: '#121212',
  bgCardHover: '#181818',

  // Borders & Accents
  borderSubtle: 'rgba(255, 255, 255, 0.08)',
  borderLight: 'rgba(255, 255, 255, 0.14)',
  borderCrimson: 'rgba(193, 18, 31, 0.35)',
  borderCrimsonBright: 'rgba(230, 57, 70, 0.6)',

  // Typography
  textPrimary: '#FFFFFF',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  textCrimson: '#E63946',

  // Status Colors (MLBB Competitive)
  statusLive: '#E63946',
  statusUpcoming: '#F59E0B',
  statusCompleted: '#10B981',
  statusRegistrationOpen: '#C1121F',
  statusClosed: '#71717A',
} as const;

export const TOURNAMENT_META = {
  name: 'WHISPERS OF WAR',
  tagline: 'THE PREMIER MLBB ESPORTS TOURNAMENT',
  organizer: 'INFINITY LK ESPORTS',
  game: 'Mobile Legends: Bang Bang',
  year: 2026,
  status: 'REGISTRATION OPEN',
  bannerSubtitle: 'Organized by Infinity LK Esports',
} as const;
