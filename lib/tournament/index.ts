/**
 * Tournament Core Domain Configuration
 * Whispers of War by Infinity LK Esports
 */

export interface TournamentFormatConfig {
  teamsCount: number;
  groupsCount: number;
  groupFormat: string;
  playoffFormat: string;
  mainPlayersPerTeam: number;
  substitutesPerTeam: number;
}

export const TOURNAMENT_CONFIG = {
  id: 'whispers-of-war-2026',
  title: 'WHISPERS OF WAR',
  tagline: 'The Apex Mobile Legends: Bang Bang Championship',
  game: 'Mobile Legends: Bang Bang',
  organizer: 'INFINITY LK ESPORTS',
  format: 'Double Elimination Final Four',
  formatConfig: {
    teamsCount: 16,
    groupsCount: 4,
    groupFormat: 'Best of 3',
    playoffFormat: 'Double Elimination Final Four',
    mainPlayersPerTeam: 5,
    substitutesPerTeam: 2,
  } as TournamentFormatConfig,
  rulesSummary: [
    'Fair Play & Anti-Cheat: Strictly zero-tolerance for third-party plug-ins, emulators, or script modifications.',
    'Official Accounts: All player In-Game Names (IGN) and Server IDs must strictly match registration verification.',
    'Punctuality & Lobby Protocol: Teams must check into designated Discord voice lobby 15 minutes before scheduled match time.',
    'Draft & Ban System: Official MLBB competitive draft mode enforced with current meta ban limits.',
    'Disconnections & Pauses: Technical pauses permitted up to 5 minutes per game in case of verified network outage.',
    'Dispute Resolution: Infinity LK Esports Head Referee decisions are final and binding.',
  ],
  dates: {
    registrationStart: '2026-09-01T00:00:00+05:30',
    registrationEnd: '2026-10-15T23:59:59+05:30',
    // Configurable tournament kickoff date; can be set or overridden via settings
    tournamentStart: '2026-10-20T18:00:00+05:30',
    grandFinals: '2026-11-05T20:00:00+05:30',
  },
} as const;

/**
 * Tournament Timeline Stages (Part 2 Format Timeline)
 */
export interface TournamentTimelineStage {
  id: string;
  stepNumber: string;
  title: string;
  phaseName: string;
  description: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'UPCOMING';
  details: string;
}

export const TOURNAMENT_TIMELINE: TournamentTimelineStage[] = [
  {
    id: 'stage-1',
    stepNumber: '01',
    title: 'REGISTRATION',
    phaseName: 'Squad Verification',
    description: 'Open registration for competitive MLBB rosters across Sri Lanka & South Asia.',
    status: 'IN_PROGRESS',
    details: '16 Verified Teams • 5 Starters + 2 Substitutes Required',
  },
  {
    id: 'stage-2',
    stepNumber: '02',
    title: 'GROUP STAGE',
    phaseName: 'GSL Round-Robin',
    description: '16 teams split across 4 groups battling in Best-of-3 clashes.',
    status: 'UPCOMING',
    details: '4 Groups (A, B, C, D) • Top 2 from each group advance',
  },
  {
    id: 'stage-3',
    stepNumber: '03',
    title: 'KNOCKOUT STAGE',
    phaseName: 'Quarterfinals',
    description: 'Top 8 qualifying teams face high-stakes Best-of-3 elimination battles.',
    status: 'UPCOMING',
    details: '8 Teams • Single/Double seeding determination',
  },
  {
    id: 'stage-4',
    stepNumber: '04',
    title: 'FINAL FOUR',
    phaseName: 'Championship Bracket',
    description: 'The premier 4 surviving squads battle for supremacy and grand finals slots.',
    status: 'UPCOMING',
    details: 'Top 4 Squads • Advanced competitive draft protocol',
  },
  {
    id: 'stage-5',
    stepNumber: '05',
    title: 'DOUBLE ELIMINATION',
    phaseName: 'Survival Bracket',
    description: 'Upper & Lower bracket showdowns providing second-chance redemption paths.',
    status: 'UPCOMING',
    details: 'Upper Bracket Final • Lower Bracket Semis & Final (BO3)',
  },
  {
    id: 'stage-6',
    stepNumber: '06',
    title: 'GRAND FINAL',
    phaseName: 'Crown of Glory',
    description: 'The ultimate Best-of-5 epic clash to crown the Whispers of War Champion.',
    status: 'UPCOMING',
    details: 'Best of 5 (BO5) • Winner takes championship trophy & glory',
  },
];

/**
 * Preview Match Data (Later connected to Google Sheets in Part 3/4)
 */
export interface PreviewMatch {
  id: string;
  matchNumber: string;
  stage: string;
  date: string;
  time: string;
  format: 'BO3' | 'BO5' | 'BO1';
  status: 'SCHEDULED' | 'UPCOMING' | 'LIVE' | 'COMPLETED';
  teamA: {
    name: string;
    tag: string;
    logoUrl?: string;
    initials: string;
  };
  teamB: {
    name: string;
    tag: string;
    logoUrl?: string;
    initials: string;
  };
}

export const PREVIEW_MATCHES: PreviewMatch[] = [
  {
    id: 'm-01',
    matchNumber: 'MATCH 01',
    stage: 'GROUP STAGE • GROUP A',
    date: 'OCT 20, 2026',
    time: '18:00 GMT+5:30',
    format: 'BO3',
    status: 'UPCOMING',
    teamA: {
      name: 'Apex Predators',
      tag: 'APX',
      initials: 'APX',
    },
    teamB: {
      name: 'Viper Syndicate',
      tag: 'VPS',
      initials: 'VPS',
    },
  },
  {
    id: 'm-02',
    matchNumber: 'MATCH 02',
    stage: 'GROUP STAGE • GROUP B',
    date: 'OCT 20, 2026',
    time: '20:30 GMT+5:30',
    format: 'BO3',
    status: 'SCHEDULED',
    teamA: {
      name: 'Crimson Valkyries',
      tag: 'CVK',
      initials: 'CVK',
    },
    teamB: {
      name: 'Shadow Legion',
      tag: 'SLG',
      initials: 'SLG',
    },
  },
  {
    id: 'm-03',
    matchNumber: 'MATCH 03',
    stage: 'GROUP STAGE • GROUP C',
    date: 'OCT 21, 2026',
    time: '18:00 GMT+5:30',
    format: 'BO3',
    status: 'SCHEDULED',
    teamA: {
      name: 'Titan Vanguard',
      tag: 'TVG',
      initials: 'TVG',
    },
    teamB: {
      name: 'Eclipse Dynasty',
      tag: 'EDN',
      initials: 'EDN',
    },
  },
];

/**
 * Preview Standings Data (Temporary dummy data; connects to live sheets later)
 */
export interface PreviewStanding {
  rank: number;
  team: {
    name: string;
    tag: string;
    initials: string;
  };
  played: number;
  wins: number;
  losses: number;
  points: number;
  group: 'A' | 'B' | 'C' | 'D';
}

export const PREVIEW_STANDINGS: PreviewStanding[] = [
  {
    rank: 1,
    team: { name: 'Apex Predators', tag: 'APX', initials: 'APX' },
    played: 3,
    wins: 3,
    losses: 0,
    points: 9,
    group: 'A',
  },
  {
    rank: 2,
    team: { name: 'Crimson Valkyries', tag: 'CVK', initials: 'CVK' },
    played: 3,
    wins: 2,
    losses: 1,
    points: 6,
    group: 'A',
  },
  {
    rank: 3,
    team: { name: 'Viper Syndicate', tag: 'VPS', initials: 'VPS' },
    played: 3,
    wins: 1,
    losses: 2,
    points: 3,
    group: 'A',
  },
  {
    rank: 4,
    team: { name: 'Shadow Legion', tag: 'SLG', initials: 'SLG' },
    played: 3,
    wins: 0,
    losses: 3,
    points: 0,
    group: 'A',
  },
];

