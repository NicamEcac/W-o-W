/**
 * WHISPERS OF WAR — OFFICIAL 15 COMPLETE DUMMY TEAMS
 * Saved directly to persistent tournament database storage ('wow_registered_teams').
 * Contains full, authentic registration information matching live tournament submissions:
 * - Exactly 7 players per squad: 1 Captain, 4 Members (5 starters), and 2 Substitutes
 * - Real names, In-Game Names (IGNs), Mobile Legends IDs with server zones, and assigned lanes
 * - Captain WhatsApp & alternate phone contacts
 * - Official team emblems / SVG logos
 * - Status: 'UNDER_REVIEW' so admins can test Approval, Grouping, Notification, and Disqualification workflows.
 */

import { RegisteredTeamRecord } from '@/types/admin';
import { safeSetItem, safeGetItem } from '@/lib/storage/quotaManager';

function createTeamLogoSvg(tag: string, bg: string, textCol: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
    <defs>
      <linearGradient id="g_${tag}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bg}" stop-opacity="1" />
        <stop offset="100%" stop-color="#0a0a0c" stop-opacity="1" />
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="24" fill="url(#g_${tag})" />
    <rect x="4" y="4" width="112" height="112" rx="20" fill="none" stroke="${textCol}" stroke-width="2" stroke-opacity="0.4" />
    <path d="M60 14 L102 38 L102 82 L60 106 L18 82 L18 38 Z" fill="none" stroke="${textCol}" stroke-width="1.5" stroke-opacity="0.3" />
    <text x="60" y="68" fill="${textCol}" font-family="system-ui, sans-serif" font-weight="900" font-size="28" text-anchor="middle" letter-spacing="1">${tag}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DUMMY_TEAMS_15: RegisteredTeamRecord[] = [
  {
    registrationId: 'WOW-2026-001',
    teamName: 'Apex Predators LK',
    clanName: 'APX',
    captainName: 'Kasun Bandara',
    captainEmail: 'kasun.apx@gmail.com',
    captainPhone: '+94 77 123 4567',
    captainAltPhone: '+94 71 987 6543',
    teamLogoUrl: createTeamLogoSvg('APX', '#831843', '#f43f5e'),
    teamLogoBase64: createTeamLogoSvg('APX', '#831843', '#f43f5e'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T08:30:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Kasun Bandara', ign: 'APX·Shadow', mlbbId: '82716352 (2194)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Dilshan Silva', ign: 'APX·Viper', mlbbId: '91827364 (2194)', lane: 'EXP Lane' },
      { role: 'MEMBER', realName: 'Nuwan Perera', ign: 'APX·Mystic', mlbbId: '10293847 (2194)', lane: 'Mid Lane' },
      { role: 'MEMBER', realName: 'Chathura Fernando', ign: 'APX·Titan', mlbbId: '56473829 (2194)', lane: 'Roamer' },
      { role: 'MEMBER', realName: 'Sahan Wickrama', ign: 'APX·Phantom', mlbbId: '47382910 (2194)', lane: 'Gold Lane' },
      { role: 'SUBSTITUTE', realName: 'Isuru Jayawardena', ign: 'APX·Blaze', mlbbId: '65748392 (2194)', lane: 'Mid Lane' },
      { role: 'SUBSTITUTE', realName: 'Lakshan Gamage', ign: 'APX·Frost', mlbbId: '74839201 (2194)', lane: 'Gold Lane' },
    ],
  },
  {
    registrationId: 'WOW-2026-002',
    teamName: 'Venomous Gaming',
    clanName: 'VNM',
    captainName: 'Malik Rahim',
    captainEmail: 'malik.venom@gmail.com',
    captainPhone: '+94 77 234 5678',
    captainAltPhone: '+94 72 876 5432',
    teamLogoUrl: createTeamLogoSvg('VNM', '#064e3b', '#10b981'),
    teamLogoBase64: createTeamLogoSvg('VNM', '#064e3b', '#10b981'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T09:15:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Malik Rahim', ign: 'VNM·Cobra', mlbbId: '39485726 (3012)', lane: 'Gold Lane' },
      { role: 'MEMBER', realName: 'Arshad Khan', ign: 'VNM·Basilisk', mlbbId: '48596037 (3012)', lane: 'EXP Lane' },
      { role: 'MEMBER', realName: 'Zaid Ahamed', ign: 'VNM·Venom', mlbbId: '59607148 (3012)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Farhan Mohideen', ign: 'VNM·Toxin', mlbbId: '60718259 (3012)', lane: 'Mid Lane' },
      { role: 'MEMBER', realName: 'Rifky Nazeer', ign: 'VNM·Hydra', mlbbId: '71829360 (3012)', lane: 'Roamer' },
      { role: 'SUBSTITUTE', realName: 'Shamil Razik', ign: 'VNM·Fang', mlbbId: '82930471 (3012)', lane: 'Roamer' },
      { role: 'SUBSTITUTE', realName: 'Nadeem Farook', ign: 'VNM·Spitfire', mlbbId: '93041582 (3012)', lane: 'Jungler' },
    ],
  },
  {
    registrationId: 'WOW-2026-003',
    teamName: 'Colombo Reapers',
    clanName: 'CRP',
    captainName: 'Dinuka Senaratne',
    captainEmail: 'dinuka.reaper@gmail.com',
    captainPhone: '+94 77 345 6789',
    captainAltPhone: '+94 76 765 4321',
    teamLogoUrl: createTeamLogoSvg('CRP', '#4c0519', '#e11d48'),
    teamLogoBase64: createTeamLogoSvg('CRP', '#4c0519', '#e11d48'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T10:00:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Dinuka Senaratne', ign: 'CRP·Scythe', mlbbId: '19283746 (4108)', lane: 'Mid Lane' },
      { role: 'MEMBER', realName: 'Tharindu Gamage', ign: 'CRP·Grim', mlbbId: '28374650 (4108)', lane: 'EXP Lane' },
      { role: 'MEMBER', realName: 'Praveen Karunaratne', ign: 'CRP·Mortis', mlbbId: '37465019 (4108)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Kavinda Abeysekara', ign: 'CRP·Wraith', mlbbId: '46501928 (4108)', lane: 'Gold Lane' },
      { role: 'MEMBER', realName: 'Ashen Rathnayake', ign: 'CRP·Gargoyle', mlbbId: '50192837 (4108)', lane: 'Roamer' },
      { role: 'SUBSTITUTE', realName: 'Dhanushka Alwis', ign: 'CRP·Ghost', mlbbId: '61283940 (4108)', lane: 'EXP Lane' },
      { role: 'SUBSTITUTE', realName: 'Harsha Weerakkody', ign: 'CRP·Bane', mlbbId: '72394051 (4108)', lane: 'Mid Lane' },
    ],
  },
  {
    registrationId: 'WOW-2026-004',
    teamName: 'Kandy Knights',
    clanName: 'KK',
    captainName: 'Ruwan Wijesinghe',
    captainEmail: 'ruwan.knights@gmail.com',
    captainPhone: '+94 77 456 7890',
    captainAltPhone: '+94 70 654 3210',
    teamLogoUrl: createTeamLogoSvg('KK', '#1e1b4b', '#6366f1'),
    teamLogoBase64: createTeamLogoSvg('KK', '#1e1b4b', '#6366f1'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T10:45:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Ruwan Wijesinghe', ign: 'KK·Lancelot', mlbbId: '72819034 (5211)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Danushka Dissanayake', ign: 'KK·Galahad', mlbbId: '83920145 (5211)', lane: 'EXP Lane' },
      { role: 'MEMBER', realName: 'Roshan Kumara', ign: 'KK·Arthur', mlbbId: '94031256 (5211)', lane: 'Roamer' },
      { role: 'MEMBER', realName: 'Bhanuka Ranasinghe', ign: 'KK·Merlin', mlbbId: '05142367 (5211)', lane: 'Mid Lane' },
      { role: 'MEMBER', realName: 'Heshan Gunawardena', ign: 'KK·Percival', mlbbId: '16253478 (5211)', lane: 'Gold Lane' },
      { role: 'SUBSTITUTE', realName: 'Suranga Fonseka', ign: 'KK·Bedivere', mlbbId: '27364589 (5211)', lane: 'Gold Lane' },
      { role: 'SUBSTITUTE', realName: 'Amila Prasanna', ign: 'KK·Gawain', mlbbId: '38475690 (5211)', lane: 'Roamer' },
    ],
  },
  {
    registrationId: 'WOW-2026-005',
    teamName: 'Galle Gladiators ML',
    clanName: 'GGM',
    captainName: 'Akalanka Mendis',
    captainEmail: 'akalanka.galle@gmail.com',
    captainPhone: '+94 77 567 8901',
    captainAltPhone: '+94 75 543 2109',
    teamLogoUrl: createTeamLogoSvg('GGM', '#451a03', '#f59e0b'),
    teamLogoBase64: createTeamLogoSvg('GGM', '#451a03', '#f59e0b'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T11:30:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Akalanka Mendis', ign: 'GGM·Spartan', mlbbId: '38475610 (6320)', lane: 'EXP Lane' },
      { role: 'MEMBER', realName: 'Sanath Jayasuriya', ign: 'GGM·Centurion', mlbbId: '49586721 (6320)', lane: 'Gold Lane' },
      { role: 'MEMBER', realName: 'Charith Asalanka', ign: 'GGM·Maximus', mlbbId: '50697832 (6320)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Niroshan Dickwella', ign: 'GGM·Ares', mlbbId: '61708943 (6320)', lane: 'Mid Lane' },
      { role: 'MEMBER', realName: 'Lahiru Kumara', ign: 'GGM·Titanus', mlbbId: '72819054 (6320)', lane: 'Roamer' },
      { role: 'SUBSTITUTE', realName: 'Pramod Madushan', ign: 'GGM·Colossus', mlbbId: '83920165 (6320)', lane: 'Roamer' },
      { role: 'SUBSTITUTE', realName: 'Kasun Rajitha', ign: 'GGM·Vanguard', mlbbId: '94031276 (6320)', lane: 'EXP Lane' },
    ],
  },
  {
    registrationId: 'WOW-2026-006',
    teamName: 'Ruhuna Royals',
    clanName: 'RHR',
    captainName: 'Lasith Samarawickrama',
    captainEmail: 'lasith.royals@gmail.com',
    captainPhone: '+94 77 678 9012',
    captainAltPhone: '+94 78 432 1098',
    teamLogoUrl: createTeamLogoSvg('RHR', '#3b0764', '#a855f7'),
    teamLogoBase64: createTeamLogoSvg('RHR', '#3b0764', '#a855f7'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T12:15:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Lasith Samarawickrama', ign: 'RHR·Monarch', mlbbId: '94031276 (7432)', lane: 'Mid Lane' },
      { role: 'MEMBER', realName: 'Dinesh Chandimal', ign: 'RHR·Prince', mlbbId: '05142387 (7432)', lane: 'Gold Lane' },
      { role: 'MEMBER', realName: 'Chamika Karunaratne', ign: 'RHR·Knight', mlbbId: '16253498 (7432)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Wanindu Hasaranga', ign: 'RHR·Baron', mlbbId: '27364509 (7432)', lane: 'Roamer' },
      { role: 'MEMBER', realName: 'Kusal Perera', ign: 'RHR·Emperor', mlbbId: '38475619 (7432)', lane: 'EXP Lane' },
      { role: 'SUBSTITUTE', realName: 'Binura Fernando', ign: 'RHR·Vassal', mlbbId: '49586720 (7432)', lane: 'Jungler' },
      { role: 'SUBSTITUTE', realName: 'Dananjaya Lakshan', ign: 'RHR·Duke', mlbbId: '50697831 (7432)', lane: 'Mid Lane' },
    ],
  },
  {
    registrationId: 'WOW-2026-007',
    teamName: 'Jaffna Juggernauts',
    clanName: 'JJ',
    captainName: 'Sivaram Thangarajah',
    captainEmail: 'siva.jaffna@gmail.com',
    captainPhone: '+94 77 789 0123',
    captainAltPhone: '+94 71 321 0987',
    teamLogoUrl: createTeamLogoSvg('JJ', '#172554', '#3b82f6'),
    teamLogoBase64: createTeamLogoSvg('JJ', '#172554', '#3b82f6'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T13:00:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Sivaram Thangarajah', ign: 'JJ·Colossus', mlbbId: '50697841 (8543)', lane: 'Roamer' },
      { role: 'MEMBER', realName: 'Prashanth Selvam', ign: 'JJ·Behemoth', mlbbId: '61708952 (8543)', lane: 'EXP Lane' },
      { role: 'MEMBER', realName: 'Karthik Nathan', ign: 'JJ·Titan', mlbbId: '72819063 (8543)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Dushyant Vimal', ign: 'JJ·Mammoth', mlbbId: '83920174 (8543)', lane: 'Gold Lane' },
      { role: 'MEMBER', realName: 'Senthil Kumaran', ign: 'JJ·Goliath', mlbbId: '94031285 (8543)', lane: 'Mid Lane' },
      { role: 'SUBSTITUTE', realName: 'Bala Chandran', ign: 'JJ·Crusher', mlbbId: '05142396 (8543)', lane: 'Mid Lane' },
      { role: 'SUBSTITUTE', realName: 'Vijay Anand', ign: 'JJ·Brawler', mlbbId: '16253407 (8543)', lane: 'Roamer' },
    ],
  },
  {
    registrationId: 'WOW-2026-008',
    teamName: 'Negombo Ninjas',
    clanName: 'NN',
    captainName: 'Romesh Fernando',
    captainEmail: 'romesh.ninjas@gmail.com',
    captainPhone: '+94 77 890 1234',
    captainAltPhone: '+94 77 210 9876',
    teamLogoUrl: createTeamLogoSvg('NN', '#18181b', '#a1a1aa'),
    teamLogoBase64: createTeamLogoSvg('NN', '#18181b', '#a1a1aa'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T13:45:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Romesh Fernando', ign: 'NN·Hayabusa', mlbbId: '16253407 (9654)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Shenal Croos', ign: 'NN·Shinobi', mlbbId: '27364518 (9654)', lane: 'EXP Lane' },
      { role: 'MEMBER', realName: 'Gihan Rodrigo', ign: 'NN·Kunoichi', mlbbId: '38475629 (9654)', lane: 'Mid Lane' },
      { role: 'MEMBER', realName: 'Melroy Miranda', ign: 'NN·Shadow', mlbbId: '49586730 (9654)', lane: 'Gold Lane' },
      { role: 'MEMBER', realName: 'Stefan Tissera', ign: 'NN·Ronin', mlbbId: '50697842 (9654)', lane: 'Roamer' },
      { role: 'SUBSTITUTE', realName: 'Jude Cooray', ign: 'NN·Kunai', mlbbId: '61708953 (9654)', lane: 'Gold Lane' },
      { role: 'SUBSTITUTE', realName: 'Anton Fernando', ign: 'NN·Katana', mlbbId: '72819064 (9654)', lane: 'Jungler' },
    ],
  },
  {
    registrationId: 'WOW-2026-009',
    teamName: 'Moratuwa Mayhem',
    clanName: 'MM',
    captainName: 'Sachin Peiris',
    captainEmail: 'sachin.mayhem@gmail.com',
    captainPhone: '+94 77 901 2345',
    captainAltPhone: '+94 76 109 8765',
    teamLogoUrl: createTeamLogoSvg('MM', '#7f1d1d', '#ef4444'),
    teamLogoBase64: createTeamLogoSvg('MM', '#7f1d1d', '#ef4444'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T14:30:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Sachin Peiris', ign: 'MM·Havoc', mlbbId: '72819064 (1765)', lane: 'Gold Lane' },
      { role: 'MEMBER', realName: 'Ravindu De Silva', ign: 'MM·Ruckus', mlbbId: '83920175 (1765)', lane: 'Mid Lane' },
      { role: 'MEMBER', realName: 'Kanishka Mendis', ign: 'MM·Chaos', mlbbId: '94031286 (1765)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Maneesha Fernando', ign: 'MM·Rampage', mlbbId: '05142397 (1765)', lane: 'EXP Lane' },
      { role: 'MEMBER', realName: 'Sithum Warnakula', ign: 'MM·Pandemonium', mlbbId: '16253408 (1765)', lane: 'Roamer' },
      { role: 'SUBSTITUTE', realName: 'Dilantha Rodrigo', ign: 'MM·Frenzy', mlbbId: '27364519 (1765)', lane: 'EXP Lane' },
      { role: 'SUBSTITUTE', realName: 'Nuwantha Peiris', ign: 'MM·Disaster', mlbbId: '38475620 (1765)', lane: 'Mid Lane' },
    ],
  },
  {
    registrationId: 'WOW-2026-010',
    teamName: 'Trinco Titans',
    clanName: 'TT',
    captainName: 'Subramaniam Vasanth',
    captainEmail: 'vasanth.trinco@gmail.com',
    captainPhone: '+94 77 012 3456',
    captainAltPhone: '+94 75 098 7654',
    teamLogoUrl: createTeamLogoSvg('TT', '#083344', '#06b6d4'),
    teamLogoBase64: createTeamLogoSvg('TT', '#083344', '#06b6d4'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T15:15:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Subramaniam Vasanth', ign: 'TT·Atlas', mlbbId: '38475620 (2876)', lane: 'Roamer' },
      { role: 'MEMBER', realName: 'Kumaralingam Ajay', ign: 'TT·Prometheus', mlbbId: '49586731 (2876)', lane: 'Mid Lane' },
      { role: 'MEMBER', realName: 'Devanathan Logi', ign: 'TT·Hyperion', mlbbId: '50697843 (2876)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Mohamed Rizwan', ign: 'TT·Chronos', mlbbId: '61708954 (2876)', lane: 'Gold Lane' },
      { role: 'MEMBER', realName: 'Abdul Hameed', ign: 'TT·Oceanus', mlbbId: '72819065 (2876)', lane: 'EXP Lane' },
      { role: 'SUBSTITUTE', realName: 'Raveendran Kavi', ign: 'TT·Crios', mlbbId: '83920176 (2876)', lane: 'Jungler' },
      { role: 'SUBSTITUTE', realName: 'Yogaraj Mathan', ign: 'TT·Coeus', mlbbId: '94031287 (2876)', lane: 'Gold Lane' },
    ],
  },
  {
    registrationId: 'WOW-2026-011',
    teamName: 'Badulla Berserkers',
    clanName: 'BB',
    captainName: 'Gayan Weerasinghe',
    captainEmail: 'gayan.badulla@gmail.com',
    captainPhone: '+94 77 111 2233',
    captainAltPhone: '+94 78 987 1234',
    teamLogoUrl: createTeamLogoSvg('BB', '#701a75', '#d946ef'),
    teamLogoBase64: createTeamLogoSvg('BB', '#701a75', '#d946ef'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T16:00:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Gayan Weerasinghe', ign: 'BB·Viking', mlbbId: '94031287 (3987)', lane: 'EXP Lane' },
      { role: 'MEMBER', realName: 'Oshada Rambukwella', ign: 'BB·Ragnar', mlbbId: '05142398 (3987)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Chamikara Jayalath', ign: 'BB·Bjorn', mlbbId: '16253409 (3987)', lane: 'Roamer' },
      { role: 'MEMBER', realName: 'Anjana Wickramasinghe', ign: 'BB·Ivar', mlbbId: '27364520 (3987)', lane: 'Gold Lane' },
      { role: 'MEMBER', realName: 'Lahiru Madhushanka', ign: 'BB·Floki', mlbbId: '38475631 (3987)', lane: 'Mid Lane' },
      { role: 'SUBSTITUTE', realName: 'Kasun Dananjaya', ign: 'BB·Ubbe', mlbbId: '49586742 (3987)', lane: 'Roamer' },
      { role: 'SUBSTITUTE', realName: 'Dhanushka Priyashan', ign: 'BB·Rollo', mlbbId: '50697853 (3987)', lane: 'Jungler' },
    ],
  },
  {
    registrationId: 'WOW-2026-012',
    teamName: 'Kurunegala Kings',
    clanName: 'KNK',
    captainName: 'Thilina Ekanayake',
    captainEmail: 'thilina.kings@gmail.com',
    captainPhone: '+94 77 222 3344',
    captainAltPhone: '+94 72 876 2345',
    teamLogoUrl: createTeamLogoSvg('KNK', '#78350f', '#fbbf24'),
    teamLogoBase64: createTeamLogoSvg('KNK', '#78350f', '#fbbf24'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T16:45:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Thilina Ekanayake', ign: 'KNK·Crown', mlbbId: '50697844 (4098)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Sachithra Senanayake', ign: 'KNK·Sovereign', mlbbId: '61708955 (4098)', lane: 'Mid Lane' },
      { role: 'MEMBER', realName: 'Jehan Mubarak', ign: 'KNK·Regal', mlbbId: '72819066 (4098)', lane: 'Gold Lane' },
      { role: 'MEMBER', realName: 'Nuwan Zoysa', ign: 'KNK·Empire', mlbbId: '83920177 (4098)', lane: 'EXP Lane' },
      { role: 'MEMBER', realName: 'Chaminda Vaas', ign: 'KNK·Majesty', mlbbId: '94031288 (4098)', lane: 'Roamer' },
      { role: 'SUBSTITUTE', realName: 'Upul Chandana', ign: 'KNK·Dynasty', mlbbId: '05142399 (4098)', lane: 'EXP Lane' },
      { role: 'SUBSTITUTE', realName: 'Praveen Jayawickrama', ign: 'KNK·Imperial', mlbbId: '16253410 (4098)', lane: 'Mid Lane' },
    ],
  },
  {
    registrationId: 'WOW-2026-013',
    teamName: 'Matara Marauders',
    clanName: 'MTM',
    captainName: 'Avishka Dilshan',
    captainEmail: 'avishka.marauders@gmail.com',
    captainPhone: '+94 77 333 4455',
    captainAltPhone: '+94 71 765 3456',
    teamLogoUrl: createTeamLogoSvg('MTM', '#14532d', '#22c55e'),
    teamLogoBase64: createTeamLogoSvg('MTM', '#14532d', '#22c55e'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T17:30:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Avishka Dilshan', ign: 'MTM·Corsair', mlbbId: '16253410 (5109)', lane: 'Gold Lane' },
      { role: 'MEMBER', realName: 'Dhananjaya Lakshan', ign: 'MTM·Pirate', mlbbId: '27364521 (5109)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Sithara Gimhana', ign: 'MTM·Buccaneer', mlbbId: '38475632 (5109)', lane: 'Mid Lane' },
      { role: 'MEMBER', realName: 'Ramesh Mendis', ign: 'MTM·Raider', mlbbId: '49586743 (5109)', lane: 'EXP Lane' },
      { role: 'MEMBER', realName: 'Jeffrey Vandersay', ign: 'MTM·Plunderer', mlbbId: '50697854 (5109)', lane: 'Roamer' },
      { role: 'SUBSTITUTE', realName: 'Minod Bhanuka', ign: 'MTM·Swashbuckler', mlbbId: '61708965 (5109)', lane: 'Gold Lane' },
      { role: 'SUBSTITUTE', realName: 'Malinda Pushpakumara', ign: 'MTM·Scourge', mlbbId: '72819076 (5109)', lane: 'EXP Lane' },
    ],
  },
  {
    registrationId: 'WOW-2026-014',
    teamName: 'Anuradhapura Aces',
    clanName: 'ACE',
    captainName: 'Supun Jayasundara',
    captainEmail: 'supun.aces@gmail.com',
    captainPhone: '+94 77 444 5566',
    captainAltPhone: '+94 70 654 4567',
    teamLogoUrl: createTeamLogoSvg('ACE', '#2e1065', '#8b5cf6'),
    teamLogoBase64: createTeamLogoSvg('ACE', '#2e1065', '#8b5cf6'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T18:15:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Supun Jayasundara', ign: 'ACE·Deadeye', mlbbId: '72819077 (6210)', lane: 'Mid Lane' },
      { role: 'MEMBER', realName: 'Janith Liyanage', ign: 'ACE·Sniper', mlbbId: '83920188 (6210)', lane: 'Gold Lane' },
      { role: 'MEMBER', realName: 'Charith Sudaraka', ign: 'ACE·Bullseye', mlbbId: '94031299 (6210)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Nimesh Vimukthi', ign: 'ACE·Marksman', mlbbId: '05142400 (6210)', lane: 'EXP Lane' },
      { role: 'MEMBER', realName: 'Dushan Hemantha', ign: 'ACE·Vanguard', mlbbId: '16253511 (6210)', lane: 'Roamer' },
      { role: 'SUBSTITUTE', realName: 'Muditha Lakshan', ign: 'ACE·Trigger', mlbbId: '27364622 (6210)', lane: 'Mid Lane' },
      { role: 'SUBSTITUTE', realName: 'Nipun Malinga', ign: 'ACE·Sharpshooter', mlbbId: '38475733 (6210)', lane: 'Gold Lane' },
    ],
  },
  {
    registrationId: 'WOW-2026-015',
    teamName: 'Batticaloa Blitz',
    clanName: 'BCB',
    captainName: 'Mohamed Fazil',
    captainEmail: 'fazil.blitz@gmail.com',
    captainPhone: '+94 77 555 6677',
    captainAltPhone: '+94 77 543 5678',
    teamLogoUrl: createTeamLogoSvg('BCB', '#1c1917', '#e7e5e4'),
    teamLogoBase64: createTeamLogoSvg('BCB', '#1c1917', '#e7e5e4'),
    status: 'UNDER_REVIEW',
    submittedAt: '2026-09-20T19:00:00.000Z',
    players: [
      { role: 'CAPTAIN', realName: 'Mohamed Fazil', ign: 'BCB·Lightning', mlbbId: '38475733 (7321)', lane: 'Jungler' },
      { role: 'MEMBER', realName: 'Ahamed Shafik', ign: 'BCB·Thunder', mlbbId: '49586844 (7321)', lane: 'EXP Lane' },
      { role: 'MEMBER', realName: 'Thurairajah Senthil', ign: 'BCB·Bolt', mlbbId: '50697955 (7321)', lane: 'Mid Lane' },
      { role: 'MEMBER', realName: 'Mohamed Nabeel', ign: 'BCB·Storm', mlbbId: '61709066 (7321)', lane: 'Gold Lane' },
      { role: 'MEMBER', realName: 'Abdul Kareem', ign: 'BCB·Tempest', mlbbId: '72819177 (7321)', lane: 'Roamer' },
      { role: 'SUBSTITUTE', realName: 'Jeyakumar Prabu', ign: 'BCB·Shock', mlbbId: '83920288 (7321)', lane: 'Roamer' },
      { role: 'SUBSTITUTE', realName: 'Rameez Raja', ign: 'BCB·Flash', mlbbId: '94031399 (7321)', lane: 'Mid Lane' },
    ],
  },
];

export const LS_REGISTRATIONS_KEY = 'wow_registered_teams';
export const LS_DB_VERSION_KEY = 'wow_db_seeded_15_v5';

/**
 * Ensures the persistent database contains the 15 complete dummy teams.
 * If force is true, or if version tag is missing, completely resets existing records
 * with the 15 complete realistic dummy teams.
 */
export function seed15DummyTeamsToDatabase(force = false): RegisteredTeamRecord[] {
  if (typeof window === 'undefined') return DUMMY_TEAMS_15;

  try {
    const alreadySeeded = safeGetItem(LS_DB_VERSION_KEY);
    const existingRaw = safeGetItem(LS_REGISTRATIONS_KEY);

    if (force || (!alreadySeeded && existingRaw === null)) {
      console.info('[Database] Cleansing database and saving 15 complete dummy teams to persistent storage...');
      safeSetItem(LS_REGISTRATIONS_KEY, JSON.stringify(DUMMY_TEAMS_15));
      safeSetItem(LS_DB_VERSION_KEY, 'true');

      // Clear any outdated matches from previous runs
      safeSetItem('wow_tournament_matches_v1', JSON.stringify([]));

      // Reset group informed setting so admin can test the full workflow from scratch
      try {
        const settingsRaw = safeGetItem('wow_tournament_settings_v1');
        const settings = settingsRaw ? JSON.parse(settingsRaw) : {};
        settings.groupsInformed = false;
        settings.groupsInformedAt = undefined;
        safeSetItem('wow_tournament_settings_v1', JSON.stringify(settings));
      } catch {
        // ignore
      }

      if (typeof window !== 'undefined') {
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('wow_registrations_updated'));
          window.dispatchEvent(new CustomEvent('wow_admin_state_changed'));
          window.dispatchEvent(new CustomEvent('wow_matches_updated', { detail: [] }));
        }, 0);
      }

      return DUMMY_TEAMS_15;
    }

    if (existingRaw !== null) {
      try {
        const parsed: RegisteredTeamRecord[] = JSON.parse(existingRaw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    return [];
  } catch (err) {
    console.error('Failed to seed dummy teams to database:', err);
    return DUMMY_TEAMS_15;
  }
}
