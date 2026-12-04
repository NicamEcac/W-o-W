/**
 * WHISPERS OF WAR — RULES & CODE OF CONDUCT PAGE
 * Route: /rules
 * Clean expandable accordions for all 9 required regulatory sections:
 * 1. Tournament Format
 * 2. Roster Rules
 * 3. Match Rules
 * 4. Scoring System
 * 5. Walkover Rules
 * 6. Tie Breaker
 * 7. Player Eligibility
 * 8. Conduct
 * 9. Admin Decisions
 */

import React, { useState } from 'react';
import { PageContainer, SectionTitle } from '@/components/ui';
import {
  Trophy,
  Users,
  Swords,
  Calculator,
  ShieldAlert,
  GitFork,
  UserCheck,
  ShieldCheck,
  Scale,
  ChevronDown,
  ChevronUp,
  Search,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export interface RuleSectionItem {
  id: string;
  number: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  summary: string;
  content: {
    lead: string;
    clauses: Array<{ subtitle: string; text: string }>;
  };
}

export const RULES_DATA: RuleSectionItem[] = [
  {
    id: 'format',
    number: '01',
    title: 'Tournament Format',
    icon: Trophy,
    summary: '16 Teams • 4 Groups (A, B, C, D) • Single Round Robin • Top 2 Advance • BO3 Throughout',
    content: {
      lead: 'Whispers of War 2026 features a two-phase competitive framework structured to identify the preeminent Mobile Legends: Bang Bang squad in South Asia.',
      clauses: [
        {
          subtitle: 'Group Stage Structure',
          text: '16 invited and qualified squads are seeded across four distinct groups (Group A, Group B, Group C, Group D) with exactly four teams per group. Each team will compete against every other team in its designated group once in a single round-robin format.',
        },
        {
          subtitle: 'Match Series Format',
          text: 'Every single match throughout the entire Group Stage and Knockout Stage is conducted as a Best-of-3 (BO3) series using official Moonton tournament draft picks.',
        },
        {
          subtitle: 'Playoff Qualification',
          text: 'The top two (2) highest-ranked teams from each group at the conclusion of all round-robin fixtures automatically qualify for the 8-team Knockout Stage. Teams finishing 3rd and 4th are eliminated.',
        },
        {
          subtitle: 'Knockout Stage & Contenders for Finals',
          text: 'The top 2 squads from each group advance to the Knockout Stage (4 × BO3: A1 vs B2, B1 vs A2, C1 vs D2, D1 vs C2). Winning teams earn the official Contenders for Finals designation and advance to Double Elimination.',
        },
      ],
    },
  },
  {
    id: 'roster',
    number: '02',
    title: 'Roster Rules',
    icon: Users,
    summary: 'Exactly 7 Players (5 Starters + 2 Substitutes) • Captain Designation • Roster Lock Policy',
    content: {
      lead: 'Rosters must adhere to strict player registration guidelines to ensure roster stability and prevent unauthorized ringers.',
      clauses: [
        {
          subtitle: 'Roster Composition',
          text: 'Each registered squad must submit exactly seven (7) players: five (5) primary starting players and exactly two (2) designated substitutes. No squad may register fewer or more than 7 players.',
        },
        {
          subtitle: 'Single Team Representation',
          text: 'A player (and their verified MLBB Account ID) is strictly prohibited from participating on multiple rosters. Any player discovered competing under multiple squads will be immediately banned and both teams will forfeit all matches.',
        },
        {
          subtitle: 'Roster Locks & Emergency Swaps',
          text: 'Rosters are permanently locked 24 hours prior to the tournament opening ceremony. In-series substitutions may only utilize the two registered substitutes and must be communicated to the Head Referee at least 10 minutes prior to draft.',
        },
        {
          subtitle: 'Captain Responsibilities',
          text: 'The designated Captain is Player 1 and serves as the sole official liaison with tournament officials for check-ins, coin tosses, and dispute filings.',
        },
      ],
    },
  },
  {
    id: 'match-rules',
    number: '03',
    title: 'Match Rules',
    icon: Swords,
    summary: 'Draft Pick 5v5 Tournament Mode • Disconnect Protocol • 10-Minute Punctuality Grace Period',
    content: {
      lead: 'Standard competitive Mobile Legends: Bang Bang Tournament mode rules apply across all fixtures.',
      clauses: [
        {
          subtitle: 'Lobby Creation & Draft Mode',
          text: 'All matches are hosted in Custom Tournament Mode (5v5 Draft Pick) on the official live server. The latest meta hero bans and official client balance patches are enforced.',
        },
        {
          subtitle: 'Punctuality & Lobby Check-in',
          text: 'Captains must check into their designated Discord voice lobby 15 minutes before the scheduled match time. A strict 10-minute grace period is granted. Failure to present 5 players after the grace period results in a Game 1 forfeit; failure after 20 minutes results in a match walkover.',
        },
        {
          subtitle: 'Technical Pauses & Disconnections',
          text: 'Each squad is permitted up to five (5) minutes of cumulative technical pause per game for verified network outages or device crashes. Teams must immediately state the reason in all-chat upon pausing.',
        },
        {
          subtitle: 'Remakes & Client Crashes',
          text: 'A game remake may only be ordered by the Head Referee if a fatal client bug occurs before First Blood or before the 2:00 game clock mark. If a remake is granted, all picks, bans, and emblems must remain identical.',
        },
      ],
    },
  },
  {
    id: 'scoring-system',
    number: '04',
    title: 'Scoring System',
    icon: Calculator,
    summary: '2-0 Win = 3 PTS • 2-1 Win = 2 PTS / 1 PT • Walkover = 2 PTS / 0 PTS',
    content: {
      lead: 'Points are allocated strictly based on the series outcome in accordance with centralized competitive standards.',
      clauses: [
        {
          subtitle: '2-0 Clean Sweep',
          text: 'Winner receives 3 points (3 PTS). Loser receives 0 points (0 PTS). This rewards decisive series dominance.',
        },
        {
          subtitle: '2-1 Deciding Game Win',
          text: 'Winner receives 2 points (2 PTS). Loser receives 1 point (1 PT). A squad winning at least one game in a 3-game series receives credit for map competitiveness.',
        },
        {
          subtitle: 'Walkover Series Allocation',
          text: 'Winner by Walkover receives 2 points (2 PTS) and is credited with a 2-0 map score. The forfeiting team receives 0 points (0 PTS).',
        },
        {
          subtitle: 'Automatic System Recalculation',
          text: 'All group standings, win-loss records, and playoff qualifiers are calculated programmatically through the tournament engine immediately upon match conclusion.',
        },
      ],
    },
  },
  {
    id: 'walkover',
    number: '05',
    title: 'Walkover Rules',
    icon: ShieldAlert,
    summary: 'No-Show Conditions • 2-0 / 2 PTS Awarded • Sanctions Against Unsportsmanlike Forfeiture',
    content: {
      lead: 'Infinity LK Esports enforces rigorous standards to deter intentional match abandonment and uphold competitive integrity.',
      clauses: [
        {
          subtitle: 'Declaration of Walkover',
          text: 'A walkover is declared if a squad fails to report to the lobby within 20 minutes of scheduled start time, fields an unregistered player, refuses to play, or receives immediate disqualification for rule violations.',
        },
        {
          subtitle: 'Points & Score Recording',
          text: 'The non-offending team is awarded a 2-0 victory and exactly two (2) tournament standings points. The defaulting team is recorded as losing 0-2 with 0 points.',
        },
        {
          subtitle: 'Disciplinary Consequences',
          text: 'Any team committing an unexcused walkover forfeits all prize pool eligibility and will face a 1-year competitive suspension from all Infinity LK Esports leagues and invitational tournaments.',
        },
      ],
    },
  },
  {
    id: 'tie-breaker',
    number: '06',
    title: 'Tie Breaker',
    icon: GitFork,
    summary: '1st: Game Differential • 2nd: Total Game Wins • 3rd: Total Kills • 4th: Auditable Random Draw',
    content: {
      lead: 'In the event two or more teams finish with identical points at the conclusion of the group stage, ties are resolved using an auditable, four-tier tie-break algorithm.',
      clauses: [
        {
          subtitle: 'Tie-Breaker 1: Game Differential',
          text: 'Calculated as total game wins minus total game losses across all group stage matches (GW - GL). The team with the superior differential finishes higher.',
        },
        {
          subtitle: 'Tie-Breaker 2: Total Game Wins',
          text: 'If Game Differential is tied, the team with the higher total number of individual game wins across the group stage is awarded the higher rank.',
        },
        {
          subtitle: 'Tie-Breaker 3: Total Kills',
          text: 'If still tied, cumulative champion kills recorded in official tournament match scorecards are compared. The squad with more total kills takes precedence.',
        },
        {
          subtitle: 'Tie-Breaker 4: Auditable Random Draw',
          text: 'If still tied, an official deterministic random draw is generated and recorded with a unique audit seed (e.g. AUDIT-DRAW-A-...). Fastest match time is strictly prohibited to prevent arbitrary drafting bias.',
        },
      ],
    },
  },
  {
    id: 'eligibility',
    number: '07',
    title: 'Player Eligibility',
    icon: UserCheck,
    summary: 'Mobile Devices Only • Emulators Strictly Banned • Account Verification & Age Policy',
    content: {
      lead: 'Every participating competitor must satisfy standard age, hardware, and account ownership criteria.',
      clauses: [
        {
          subtitle: 'Approved Hardware',
          text: 'Only handheld smartphones or tablets running official iOS or Android Mobile Legends store builds are permitted. The use of PC emulators (such as LDPlayer, BlueStacks, Nox), controller adaptors, or keyboard/mouse peripherals is grounds for instant disqualification.',
        },
        {
          subtitle: 'Account Verification',
          text: 'Players must compete on their own verified personal accounts with the exact In-Game Name (IGN) and MLBB User/Zone ID submitted during registration. Account sharing or piloted accounts will be permanently blacklisted.',
        },
        {
          subtitle: 'Age & Region Compliance',
          text: 'Participants must be at least 16 years of age. Players between 16 and 18 must possess parental/guardian consent to receive tournament cash prize distributions.',
        },
      ],
    },
  },
  {
    id: 'conduct',
    number: '08',
    title: 'Conduct & Sportsmanship',
    icon: ShieldCheck,
    summary: 'Zero Tolerance Anti-Cheat • Anti-Toxicity Protocol • Match Fixing Bans',
    content: {
      lead: 'Esports excellence requires the highest degree of respect, fair play, and sportsmanship.',
      clauses: [
        {
          subtitle: 'Anti-Cheat Enforcement',
          text: 'Any use of third-party modifications, radar hacks, damage multipliers, map hacks, cooldown editors, or unauthorized background tools will incur an immediate lifetime ban and public reporting to Moonton security teams.',
        },
        {
          subtitle: 'Toxicity & Hate Speech',
          text: 'Trash-talking, profanity, derogatory racial slurs, or harassment in in-game chat, Discord lobbies, or social media will result in game forfeits and point deductions at the discretion of the referee.',
        },
        {
          subtitle: 'Match Fixing & Collusion',
          text: 'Intentionally throwing games, coordinating outcomes with other squads, or sharing strategic draft information between competitors is strictly prohibited and subject to legal and competitive sanctions.',
        },
      ],
    },
  },
  {
    id: 'admin-decisions',
    number: '09',
    title: 'Admin Decisions & Disputes',
    icon: Scale,
    summary: 'Head Referee Final Authority • 15-Minute Formal Protest Window • Evidence Submission',
    content: {
      lead: 'Infinity LK Esports administrators and Head Referees maintain ultimate regulatory authority throughout Whispers of War.',
      clauses: [
        {
          subtitle: 'Dispute Filing Window',
          text: 'Any formal match protest must be lodged by the team captain within 15 minutes of the match conclusion via the official Discord Referee Ticket channel.',
        },
        {
          subtitle: 'Evidence Requirement',
          text: 'Protests must be accompanied by time-stamped video screen recordings, official in-game replay files, or uncropped screenshots. Unsubstantiated claims will be dismissed.',
        },
        {
          subtitle: 'Final & Binding Authority',
          text: 'The ruling of the Infinity LK Esports Head Referee is final, definitive, and not subject to appeal. In unforeseen situations not explicitly outlined in this rulebook, the tournament director reserves the right to make fair and binding determinations.',
        },
      ],
    },
  },
];

export const RulesView: React.FC = () => {
  const [openSectionId, setOpenSectionId] = useState<string | null>('format');
  const [searchQuery, setSearchQuery] = useState('');

  const toggleSection = (id: string) => {
    setOpenSectionId((prev) => (prev === id ? null : id));
  };

  const expandAll = () => setOpenSectionId('ALL');
  const collapseAll = () => setOpenSectionId(null);

  const filteredRules = RULES_DATA.filter((rule) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const titleMatch = rule.title.toLowerCase().includes(q);
    const summaryMatch = rule.summary.toLowerCase().includes(q);
    const clauseMatch = rule.content.clauses.some(
      (c) => c.subtitle.toLowerCase().includes(q) || c.text.toLowerCase().includes(q)
    );
    return titleMatch || summaryMatch || clauseMatch;
  });

  return (
    <div className="w-full py-10 min-h-screen">
      <PageContainer>
        <SectionTitle
          badge="OFFICIAL REGULATORY STANDARD"
          title="WHISPERS OF WAR — OFFICIAL RULEBOOK"
          subtitle="Governing rules, competitive standards, scoring criteria, and codes of conduct for Whispers of War 2026. All registered squads and captains are legally bound by these terms."
        />

        {/* Toolbar: Search & Expand/Collapse */}
        <div className="mb-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#0E0E0E] border border-white/[0.08]">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search rules, tie-breakers, hardware..."
              className="w-full h-10 pl-10 pr-4 rounded-lg bg-[#070707] border border-white/[0.08] text-xs text-white placeholder:text-[#52525B] focus:border-[#C1121F] focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={expandAll}
              className="px-3 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-[#A1A1AA] hover:text-white transition-colors"
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="px-3 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-[#A1A1AA] hover:text-white transition-colors"
            >
              Collapse All
            </button>
          </div>
        </div>

        {/* Accordions List */}
        <div className="flex flex-col gap-4">
          {filteredRules.map((rule) => {
            const Icon = rule.icon;
            const isOpen = openSectionId === 'ALL' || openSectionId === rule.id;

            return (
              <div
                key={rule.id}
                id={`rule-accordion-${rule.id}`}
                className={cn(
                  'rounded-xl border transition-all duration-200 overflow-hidden bg-[#0B0B0B]',
                  isOpen
                    ? 'border-[#C1121F]/40 shadow-[0_4px_25px_rgba(0,0,0,0.6)]'
                    : 'border-white/[0.08] hover:border-white/[0.15]'
                )}
              >
                {/* Accordion Header */}
                <button
                  type="button"
                  onClick={() => toggleSection(rule.id)}
                  className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left transition-colors bg-[#0D0D0E] hover:bg-[#121214]"
                >
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border transition-colors',
                        isOpen
                          ? 'bg-[#C1121F]/20 border-[#C1121F]/40 text-[#E63946]'
                          : 'bg-white/[0.04] border-white/[0.08] text-[#A1A1AA]'
                      )}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-display font-black text-xs text-[#E63946]">
                          SECTION {rule.number}
                        </span>
                        <span className="text-white/20">•</span>
                        <h3 className="font-display font-bold text-sm sm:text-base text-white truncate">
                          {rule.title}
                        </h3>
                      </div>
                      <p className="text-xs text-[#71717A] truncate max-w-2xl">{rule.summary}</p>
                    </div>
                  </div>

                  <div className="shrink-0 w-8 h-8 rounded-lg bg-white/[0.03] border border-white/[0.08] flex items-center justify-center text-[#A1A1AA]">
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>

                {/* Accordion Content */}
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="content"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                      className="overflow-hidden border-t border-white/[0.06] bg-[#070707]"
                    >
                      <div className="p-5 sm:p-6 flex flex-col gap-6 text-xs text-[#D4D4D8]">
                        {/* Section Lead */}
                        <div className="p-3.5 rounded-lg bg-[#C1121F]/[0.06] border border-[#C1121F]/20 text-[#E4E4E7] font-medium leading-relaxed">
                          {rule.content.lead}
                        </div>

                        {/* Clauses Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {rule.content.clauses.map((clause, idx) => (
                            <div
                              key={idx}
                              className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] flex flex-col gap-1.5"
                            >
                              <div className="flex items-center gap-2">
                                <span className="w-5 h-5 rounded bg-white/[0.05] flex items-center justify-center text-[10px] font-mono font-bold text-[#E63946]">
                                  {idx + 1}
                                </span>
                                <h4 className="font-display font-bold text-xs text-white uppercase tracking-wider">
                                  {clause.subtitle}
                                </h4>
                              </div>
                              <p className="text-xs text-[#A1A1AA] leading-relaxed pl-7">
                                {clause.text}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Footer Support Notice */}
        <div className="mt-12 p-6 rounded-xl bg-[#0B0B0B] border border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-[#E63946] shrink-0" />
            <div>
              <h4 className="font-display font-bold text-sm text-white">
                Questions Regarding Tournament Rules?
              </h4>
              <p className="text-xs text-[#71717A]">
                Infinity LK Esports Head Referees are available 24/7 in the official tournament Discord.
              </p>
            </div>
          </div>

          <a
            href="https://discord.gg"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-lg bg-[#C1121F] hover:bg-[#E63946] text-white text-xs font-bold uppercase tracking-wider transition-colors shrink-0 shadow-[0_0_15px_rgba(193,18,31,0.4)]"
          >
            Join Discord Referee Desk
          </a>
        </div>
      </PageContainer>
    </div>
  );
};
