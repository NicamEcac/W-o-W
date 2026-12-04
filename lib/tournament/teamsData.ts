/**
 * WHISPERS OF WAR — TEAMS DATA PROVIDER
 * Combines official tournament squads and approved registered teams.
 * Strictly sanitizes public data to adhere to Sections B & C:
 * - Public cards: Only Team Logo, Team Name (no captain, email, phone, MLBB IDs, status)
 * - Team details: Only Team Name, Team Logo, Player IGNs, Assigned Roles/Lanes, and Substitute flags.
 */

import { OFFICIAL_TEAMS } from './scheduleData';
import { MLBBLaneRole } from '@/types';
import { RegisteredTeamRecord } from '@/types/admin';

export interface PublicPlayer {
  ign: string;
  lane: MLBBLaneRole | string;
  isSubstitute: boolean;
  photoUrl?: string;
}

export interface PublicTeam {
  id: string;
  name: string;
  tag: string;
  logoUrl?: string;
  group?: 'A' | 'B' | 'C' | 'D';
  clanName?: string;
  /** Admin switch: false hides the swipeable player photo cards */
  showPlayerCards?: boolean;
  players: PublicPlayer[];
}

// Production starts with empty roster seeds; real rosters come from approved team registrations
const OFFICIAL_ROSTERS_SEED: Record<string, PublicPlayer[]> = {};

function generateFallbackRoster(teamTag: string): PublicPlayer[] {
  return [
    { ign: `${teamTag} • Vanguard`, lane: 'EXP Lane', isSubstitute: false },
    { ign: `${teamTag} • Striker`, lane: 'Jungler', isSubstitute: false },
    { ign: `${teamTag} • Oracle`, lane: 'Mid Lane', isSubstitute: false },
    { ign: `${teamTag} • Marksman`, lane: 'Gold Lane', isSubstitute: false },
    { ign: `${teamTag} • Guardian`, lane: 'Roamer', isSubstitute: false },
    { ign: `${teamTag} • SubOne`, lane: 'Substitute', isSubstitute: true },
    { ign: `${teamTag} • SubTwo`, lane: 'Substitute', isSubstitute: true },
  ];
}

/**
 * Returns all publicly viewable approved teams.
 * Excludes pending/rejected registrations.
 * Strips all confidential captain/player data.
 */
export function getApprovedPublicTeams(): PublicTeam[] {
  const result: PublicTeam[] = [];
  const registeredTeamNames = new Set<string>();
  const seenIds = new Set<string>();

  // 1. Process Approved Teams from LocalStorage
  if (typeof window !== 'undefined') {
    try {
      // Check if Super Admin has officially published/informed teams of their groups
      let groupsInformed = false;
      try {
        const rawSettings = localStorage.getItem('wow_tournament_settings_v1') || localStorage.getItem('wow_admin_settings');
        if (rawSettings) {
          const parsedSettings = JSON.parse(rawSettings);
          groupsInformed = Boolean(parsedSettings.groupsInformed);
        }
      } catch {
        groupsInformed = false;
      }

      const storedJson = localStorage.getItem('wow_registered_teams');
      if (storedJson) {
        const parsed: RegisteredTeamRecord[] = JSON.parse(storedJson);
        for (const reg of parsed) {
          if (reg.status === 'APPROVED') {
            const teamKey = reg.teamName.toLowerCase();
            const idKey = reg.registrationId || `WOW-${result.length + 1}`;
            if (registeredTeamNames.has(teamKey) || seenIds.has(idKey)) {
              continue;
            }
            registeredTeamNames.add(teamKey);
            seenIds.add(idKey);

            const sanitizedPlayers: PublicPlayer[] = (reg.players || []).map((p, idx) => {
              const isSub = p.role === 'SUBSTITUTE' || idx >= 5;
              let lane = p.lane;
              if (!lane) {
                if (isSub) lane = 'Substitute';
                else {
                  const defaultLanes: MLBBLaneRole[] = [
                    'Jungler',
                    'Gold Lane',
                    'Mid Lane',
                    'EXP Lane',
                    'Roamer',
                  ];
                  lane = defaultLanes[idx] || 'EXP Lane';
                }
              }
              return {
                ign: p.ign || `Player ${idx + 1}`,
                lane: lane,
                isSubstitute: isSub,
                photoUrl: p.photoUrl,
              };
            });

            result.push({
              id: reg.registrationId,
              name: reg.teamName,
              tag: reg.clanName || reg.teamName.slice(0, 3).toUpperCase(),
              logoUrl: reg.teamLogoUrl || reg.teamLogoBase64,
              group: groupsInformed ? reg.group : undefined,
              clanName: reg.clanName,
              showPlayerCards: !reg.hidePlayerCards,
              players: sanitizedPlayers,
            });
          }
        }
      }
    } catch (e) {
      console.error('Failed to load registered teams for directory', e);
    }
  }

  // 2. Add Official seeded tournament teams (if not already represented)
  for (const official of OFFICIAL_TEAMS) {
    if (!registeredTeamNames.has(official.name.toLowerCase())) {
      const roster = OFFICIAL_ROSTERS_SEED[official.id] || generateFallbackRoster(official.tag || 'WOW');
      result.push({
        id: official.id,
        name: official.name,
        tag: official.tag || official.initials || 'WOW',
        logoUrl: official.logoUrl,
        group: official.group,
        players: roster,
      });
    }
  }

  return result;
}

/**
 * Look up public team details by team ID or registration ID.
 */
export function getPublicTeamById(teamId: string): PublicTeam | undefined {
  const allTeams = getApprovedPublicTeams();
  return allTeams.find(
    (t) =>
      t.id.toLowerCase() === teamId.toLowerCase() ||
      t.name.toLowerCase() === teamId.toLowerCase()
  );
}
