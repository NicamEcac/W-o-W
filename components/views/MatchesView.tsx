/**
 * WHISPERS OF WAR — OFFICIAL MATCHES PAGE (Extension Patch 12 Refactor)
 * Restructured into 4 distinct sections in exact tournament progression order:
 * 1. Group Stage (Groups A, B, C, D — 6 BO1 matches each)
 * 2. Knockout Stage (Exact 4 BO3 matches: A1 vs B2, B1 vs A2, C1 vs D2, D1 vs C2)
 * 3. Double Elimination (UB-01, UB-02, UB Final, LB-01, LB Final + Top Seed selection rule)
 * 4. Grand Final (1 BO5 match between two finalists only)
 */

import React, { useState, useMemo } from 'react';
import { PageContainer, SectionTitle } from '@/components/ui';
import { TournamentMatch, MatchStatus } from '@/types';
import { MatchCard } from '@/components/tournament/MatchCard';
import { MatchDetailsModal } from '@/components/tournament/MatchDetailsModal';
import { CreateMatchModal } from '@/components/tournament/CreateMatchModal';
import { useTournamentData } from '@/lib/tournament/store';
import { useAdminStore } from '@/lib/admin/adminStore';
import { saveBracketScore } from '@/lib/admin/bracketResult';
import { useDoubleEliminationBracket } from '@/lib/tournament/bracketStore';
import { BracketMatchCard } from '@/components/brackets/BracketMatchCard';
import { GrandFinalCard } from '@/components/brackets/GrandFinalCard';
import { BracketScoreModal } from '@/components/brackets/BracketScoreModal';
import { BracketMatch } from '@/types/bracket';
import {
  Calendar,
  Clock,
  Swords,
  Search,
  Filter,
  RotateCcw,
  CheckCircle2,
  Trophy,
  Crown,
  ChevronDown,
  ChevronUp,
  MapPin,
  Sparkles,
  Flame,
  Shield,
  Layers,
  Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export const MatchesView: React.FC = () => {
  const { matches, standings, updateMatchResult, resetMatches, isLoading } = useTournamentData();
  const { role, assignKnockoutMatch, updateMatchSchedule, resetTournament, deleteAllTeams, saveMatchResult } = useAdminStore();
  const { bracket, updateMatchScore, resetBracket } = useDoubleEliminationBracket();

  const [selectedMatch, setSelectedMatch] = useState<TournamentMatch | null>(null);
  const [selectedBracketMatch, setSelectedBracketMatch] = useState<BracketMatch | null>(null);
  const [isScoreModalOpen, setIsScoreModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [showResetScheduleModal, setShowResetScheduleModal] = useState(false);
  const [resetScheduleStep, setResetScheduleStep] = useState<1 | 2>(1);
  const [isResettingSchedule, setIsResettingSchedule] = useState(false);

  // Search and status filter
  const [searchQuery, setSearchQuery] = useState('');
  const [activeStatusFilter, setActiveStatusFilter] = useState<'ALL' | MatchStatus>('ALL');

  // Collapsible section toggles (default open)
  const [openSections, setOpenSections] = useState({
    groupStage: true,
    knockout: true,
    doubleElim: true,
    grandFinal: true,
  });

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const isAdmin = Boolean(role === 'SUPER_ADMIN' || role === 'MATCH_ADMIN');

  // Group Stage matches organized into Groups A, B, C, D (only published visible to public)
  const groupStageMatches = useMemo(() => {
    return matches.filter((m) => m.stage === 'GROUP_STAGE' && (isAdmin ? true : m.isPublished === true));
  }, [matches, isAdmin]);

  const groupMatchesByGroup = useMemo(() => {
    const res: Record<'A' | 'B' | 'C' | 'D', TournamentMatch[]> = {
      A: [],
      B: [],
      C: [],
      D: [],
    };

    groupStageMatches.forEach((m) => {
      const grp = (m.group as 'A' | 'B' | 'C' | 'D') || 'A';
      if (res[grp]) {
        res[grp].push(m);
      }
    });

    // Sort within each group by match number or date
    (['A', 'B', 'C', 'D'] as const).forEach((grp) => {
      res[grp].sort((a, b) => a.matchNumber - b.matchNumber);
    });

    return res;
  }, [groupStageMatches]);

  // Knockout Stage: returns only published knockout matches (or all for admin)
  const knockoutMatches = useMemo(() => {
    return matches.filter(
      (m) =>
        (m.stage === 'KNOCKOUT_STAGE' ||
          m.formattedMatchNumber?.startsWith('KO-') ||
          m.formattedMatchNumber?.startsWith('KN-') ||
          m.id?.startsWith('KNOCKOUT-')) &&
        (isAdmin ? true : m.isPublished === true)
    );
  }, [matches, isAdmin]);

  // Double Elimination Bracket matches: UB-01, UB-02, UB Final, LB-01, LB Final
  const ub1 = bracket.allMatches['UB-M1'];
  const ub2 = bracket.allMatches['UB-M2'];
  const ubFinal = bracket.allMatches['UB-M3'];
  const lb1 = bracket.allMatches['LB-M4'];
  const lbFinal = bracket.allMatches['LB-M5'];
  const grandFinalMatch = bracket.allMatches['GF-M6'];

  // Check if any Double Elimination matches are active/published with determined teams
  const hasDoubleElimMatches = useMemo(() => {
    const deList = [ub1, ub2, ubFinal, lb1, lbFinal];
    return deList.some(
      (m) =>
        m &&
        (isAdmin ? true : m.isPublished === true) &&
        Boolean(m.teamA?.isDetermined || m.teamB?.isDetermined)
    );
  }, [ub1, ub2, ubFinal, lb1, lbFinal, isAdmin]);

  // Check if Grand Final is active/published with determined teams
  const hasGrandFinalMatch = useMemo(() => {
    return Boolean(
      grandFinalMatch &&
        (isAdmin ? true : grandFinalMatch.isPublished === true) &&
        (grandFinalMatch.teamA?.isDetermined || grandFinalMatch.teamB?.isDetermined)
    );
  }, [grandFinalMatch, isAdmin]);

  // Dynamic scheduled matches count
  const totalScheduledCount = useMemo(() => {
    const groupCount = groupStageMatches.length;
    const koCount = knockoutMatches.length;
    const deCount = hasDoubleElimMatches ? 5 : 0;
    const gfCount = hasGrandFinalMatch ? 1 : 0;
    return groupCount + koCount + deCount + gfCount;
  }, [groupStageMatches.length, knockoutMatches.length, hasDoubleElimMatches, hasGrandFinalMatch]);

  const filterMatchByStatusAndSearch = (m: TournamentMatch) => {
    // Status filter
    if (activeStatusFilter !== 'ALL') {
      if (activeStatusFilter === 'WALKOVER') {
        if (m.status !== 'WALKOVER' && !m.isWalkover) return false;
      } else if (m.status !== activeStatusFilter) {
        return false;
      }
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchA = m.teamA?.name?.toLowerCase().includes(q) || m.teamA?.tag?.toLowerCase().includes(q);
      const matchB = m.teamB?.name?.toLowerCase().includes(q) || m.teamB?.tag?.toLowerCase().includes(q);
      const matchNum =
        m.formattedMatchNumber?.toLowerCase().includes(q) ||
        `match ${m.matchNumber}`.toLowerCase().includes(q);
      if (!matchA && !matchB && !matchNum) return false;
    }

    return true;
  };

  const handleOpenScoreModal = (match: BracketMatch) => {
    if (!isAdmin) return;
    setSelectedBracketMatch(match);
    setIsScoreModalOpen(true);
  };

  const openScoreModal = isAdmin ? handleOpenScoreModal : undefined;

  const completedCount = useMemo(() => {
    const regularCompleted = matches.filter((m) => m.status === 'COMPLETED' || m.status === 'WALKOVER').length;
    let deCompleted = 0;
    if (ub1?.status === 'COMPLETED') deCompleted++;
    if (ub2?.status === 'COMPLETED') deCompleted++;
    if (ubFinal?.status === 'COMPLETED') deCompleted++;
    if (lb1?.status === 'COMPLETED') deCompleted++;
    if (lbFinal?.status === 'COMPLETED') deCompleted++;
    if (grandFinalMatch?.status === 'COMPLETED') deCompleted++;
    return Math.max(regularCompleted, deCompleted);
  }, [matches, ub1, ub2, ubFinal, lb1, lbFinal, grandFinalMatch]);

  return (
    <div className="w-full py-10 min-h-screen">
      <PageContainer>
        <SectionTitle
          badge="OFFICIAL TOURNAMENT SCHEDULE"
          title="TOURNAMENT MATCH FIXTURES"
          subtitle="Complete 34-match tournament roadmap: Group Stage (24 BO1), Knockout Stage (4 BO3), Double Elimination (5 BO3), and Grand Final (1 BO5)."
        />

        {/* Global Tournament Overview Summary Bar */}
        <div className="relative mb-8 p-4 sm:p-5 bg-black/70 backdrop-blur border border-white/[0.09] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'w-2.5 h-2.5 rounded-full',
                  totalScheduledCount > 0 ? 'bg-[#E63946] animate-pulse' : 'bg-zinc-600'
                )}
              />
              <span className="text-white font-bold tracking-wider uppercase">
                {totalScheduledCount > 0 ? `${totalScheduledCount} SCHEDULED MATCHES` : '0 TOURNAMENT MATCHES SCHEDULED'}
              </span>
            </div>
            <span className="text-white/20 hidden sm:inline">•</span>
            <div className="flex items-center gap-2 text-[#A1A1AA]">
              {totalScheduledCount > 0 ? (
                <>
                  <span>{groupStageMatches.length} Group BO1</span>
                  <span>•</span>
                  <span>{knockoutMatches.length} Knockout BO3</span>
                  <span>•</span>
                  <span>{hasDoubleElimMatches ? '5' : '0'} Double Elim BO3</span>
                  <span>•</span>
                  <span>{hasGrandFinalMatch ? '1' : '0'} Grand Final BO5</span>
                </>
              ) : (
                <span>No tournament matches have been published yet • Fixtures will appear as stages are scheduled</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(role === 'SUPER_ADMIN' || role === 'MATCH_ADMIN') && (
              <>
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C1121F] hover:bg-[#D90429] text-xs text-white font-bold shadow-[0_0_12px_rgba(193,18,31,0.4)] transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Match</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResetScheduleStep(1);
                    setShowResetScheduleModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
                  title="Reset matches back to default schedule"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Matches</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Global Search and Status Filter */}
        <div className="mb-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search squad name or match ID..."
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#0B0B0B] border border-white/[0.08] text-xs text-white placeholder:text-[#52525B] focus:border-[#C1121F] focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <span className="text-[11px] font-bold text-[#71717A] uppercase tracking-wider flex items-center gap-1 shrink-0 mr-1">
              <Filter className="w-3 h-3" /> Status:
            </span>
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'UPCOMING', label: 'Upcoming' },
                { id: 'LIVE', label: 'Live' },
                { id: 'COMPLETED', label: 'Completed' },
                { id: 'WALKOVER', label: 'Walkovers' },
              ] as const
            ).map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setActiveStatusFilter(filter.id)}
                className={cn(
                  'px-3 py-1 rounded-[2px] border text-[11px] font-semibold tracking-wide transition-colors whitespace-nowrap',
                  activeStatusFilter === filter.id
                    ? 'bg-white/10 border-white/30 text-white font-bold'
                    : 'bg-transparent border-white/[0.06] text-[#71717A] hover:text-[#A1A1AA] hover:border-white/[0.1]'
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* =========================================================================
            SECTION 1: GROUP STAGE (Groups A, B, C, D — 6 BO1 Matches Each)
            ========================================================================= */}
        <section className="mb-12">
          {/* Section Header */}
          <div
            onClick={() => toggleSection('groupStage')}
            className="relative overflow-hidden p-4 sm:p-5 bg-[#0A0A0A] border border-white/[0.08] border-l-2 border-l-[#E11D2E] hover:border-white/[0.16] hover:border-l-[#E11D2E] flex items-center justify-between cursor-pointer transition-all mb-6"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-11 bg-[#E11D2E] flex items-center justify-center font-impact text-2xl text-white clip-slant-sm shrink-0">
                1
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-impact text-2xl sm:text-3xl uppercase tracking-wide text-white leading-none">
                    GROUP STAGE
                  </h2>
                  <span className="px-2 py-0.5 rounded-[2px] bg-[#C1121F]/20 text-[#E63946] border border-[#E63946]/30 text-[10px] font-black uppercase">
                    24 BO1 MATCHES
                  </span>
                </div>
                <p className="text-xs text-[#A1A1AA]">
                  16 Teams divided into Groups A–D • 6 BO1 fixtures per group • Top 2 qualify to Knockouts
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#71717A]">
              <span className="text-xs font-semibold hidden sm:inline">
                {openSections.groupStage ? 'Collapse' : 'Expand'}
              </span>
              {openSections.groupStage ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </div>
          </div>

          {openSections.groupStage && (
            groupStageMatches.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-[#090909] border border-white/[0.06] flex flex-col items-center justify-center gap-2">
                <Clock className="w-7 h-7 text-amber-400 opacity-80 mb-1" />
                <h4 className="text-sm font-bold text-white uppercase font-display">
                  No Group Stage Fixtures Scheduled
                </h4>
                <p className="text-xs text-[#A1A1AA] max-w-lg font-mono">
                  Group Stage fixtures will appear once teams are officially drawn into Groups A–D and published by tournament administrators.
                </p>
              </div>
            ) : (
            <div className="flex flex-col gap-8">
              {(['A', 'B', 'C', 'D'] as const).map((grp) => {
                const rawMatches = groupMatchesByGroup[grp] || [];
                const filteredGroupMatches = rawMatches.filter(filterMatchByStatusAndSearch);

                return (
                  <div
                    key={`group-matches-section-${grp}`}
                    className="p-5 bg-[#080808] border border-white/[0.06]"
                  >
                    {/* Group Header */}
                    <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/[0.08]">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 bg-[#E11D2E] text-white flex items-center justify-center font-impact text-lg leading-none clip-slant-sm shrink-0">
                          {grp}
                        </span>
                        <div>
                          <h3 className="font-impact text-xl sm:text-2xl text-white uppercase tracking-wide leading-none">
                            GROUP {grp} FIXTURES
                          </h3>
                          <span className="text-[11px] text-[#71717A]">
                            6 Best-of-1 Matches • Winner 1 PT, Loser 0 PTS
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-mono text-[#A1A1AA]">
                        {rawMatches.filter((m) => m.status === 'COMPLETED' || m.status === 'WALKOVER').length} / 6 Played
                      </span>
                    </div>

                    {/* Group Match Cards Grid */}
                    {filteredGroupMatches.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredGroupMatches.map((match) => (
                          <MatchCard
                            key={`gm-${match.id}`}
                            match={match}
                            onClick={(m) => setSelectedMatch(m)}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="p-8 text-center rounded-xl bg-black/40 border border-white/[0.04]">
                        <p className="text-xs text-[#71717A]">
                          No fixtures matching the current search/status in Group {grp}.
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            )
          )}
        </section>

        {/* =========================================================================
            SECTION 2: KNOCKOUT STAGE (Exact 4 BO3 Matches)
            ========================================================================= */}
        <section className="mb-12">
          <div
            onClick={() => toggleSection('knockout')}
            className="relative overflow-hidden p-4 sm:p-5 bg-[#0A0A0A] border border-white/[0.08] border-l-2 border-l-[#E11D2E] hover:border-white/[0.16] hover:border-l-[#E11D2E] flex items-center justify-between cursor-pointer transition-all mb-6"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-11 bg-[#E11D2E] flex items-center justify-center font-impact text-2xl text-white clip-slant-sm shrink-0">
                2
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-impact text-2xl sm:text-3xl uppercase tracking-wide text-white leading-none">
                    KNOCKOUT STAGE
                  </h2>
                  <span className="px-2 py-0.5 rounded-[2px] bg-[#C1121F]/20 text-[#E63946] border border-[#E63946]/30 text-[10px] font-black uppercase">
                    4 BO3 MATCHES
                  </span>
                </div>
                <p className="text-xs text-[#A1A1AA]">
                  Top 8 teams • Automatic pairings (A1 vs B2, B1 vs A2, C1 vs D2, D1 vs C2) • Winners become Contenders for Finals
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#71717A]">
              <span className="text-xs font-semibold hidden sm:inline">
                {openSections.knockout ? 'Collapse' : 'Expand'}
              </span>
              {openSections.knockout ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </div>
          </div>

          {openSections.knockout && (
            <div className="p-5 bg-[#080808] border border-white/[0.06] space-y-6">
              {/* Automatic Pairings Rule Banner */}
              <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#170A0C] to-[#0D0D0D] border border-[#C1121F]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#E63946]" />
                  <span className="text-white font-bold">
                    Automatic Seed Pairings:
                  </span>
                  <span className="text-[#A1A1AA]">
                    KO-01 (A1 × B2) • KO-02 (B1 × A2) • KO-03 (C1 × D2) • KO-04 (D1 × C2)
                  </span>
                </div>
                <span className="text-[11px] text-[#71717A]">
                  Fetched live from Group Stage Standings
                </span>
              </div>

              {/* 4 BO3 Knockout Match Cards */}
              {knockoutMatches.filter(filterMatchByStatusAndSearch).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                  {knockoutMatches.filter(filterMatchByStatusAndSearch).map((match) => (
                    <div key={match.id} className="flex flex-col gap-2">
                      <MatchCard
                        match={match}
                        onClick={(m) => setSelectedMatch(m)}
                      />
                      {/* Super Admin Quick Date & Time Editor */}
                      {(role === 'SUPER_ADMIN' || role === 'MATCH_ADMIN') && (
                        <div className="p-2.5 rounded-xl bg-[#121212] border border-white/[0.06] flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono text-[#71717A] uppercase font-bold">Admin:</span>
                          <div className="flex items-center gap-2 flex-wrap">
                            <input
                              type="date"
                              value={match.date || ''}
                              onChange={(e) => updateMatchSchedule(match.id, { date: e.target.value })}
                              className="px-2 py-0.5 rounded bg-black/60 border border-white/10 text-white font-mono text-[10px]"
                              title="Edit Match Date"
                            />
                            <input
                              type="time"
                              value={match.time || ''}
                              onChange={(e) => updateMatchSchedule(match.id, { time: e.target.value })}
                              className="px-2 py-0.5 rounded bg-black/60 border border-white/10 text-white font-mono text-[10px]"
                              title="Edit Match Time"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center rounded-2xl bg-[#0B0B0B] border border-white/[0.06] flex flex-col items-center justify-center gap-2">
                  <Clock className="w-7 h-7 text-amber-400 opacity-80 mb-1" />
                  <h4 className="text-sm font-bold text-white uppercase font-display">
                    Knockout Stage Fixtures Awaiting Group Stage Qualification
                  </h4>
                  <p className="text-xs text-[#A1A1AA] max-w-lg">
                    No knockout matches are currently scheduled. Top 2 squads from each group (A1 vs B2, B1 vs A2, C1 vs D2, D1 vs C2) will qualify and be scheduled once Group Stage fixtures are concluded.
                  </p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* =========================================================================
            SECTION 3: DOUBLE ELIMINATION (5 BO3 Matches)
            ========================================================================= */}
        <section className="mb-12">
          <div
            onClick={() => toggleSection('doubleElim')}
            className="relative overflow-hidden p-4 sm:p-5 bg-[#0A0A0A] border border-white/[0.08] border-l-2 border-l-[#E11D2E] hover:border-white/[0.16] hover:border-l-[#E11D2E] flex items-center justify-between cursor-pointer transition-all mb-6"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-11 bg-[#E11D2E] flex items-center justify-center font-impact text-2xl text-white clip-slant-sm shrink-0">
                3
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-impact text-2xl sm:text-3xl uppercase tracking-wide text-white leading-none">
                    DOUBLE ELIMINATION
                  </h2>
                  <span className="px-2 py-0.5 rounded-[2px] bg-[#C1121F]/20 text-[#E63946] border border-[#E63946]/30 text-[10px] font-black uppercase">
                    5 BO3 MATCHES
                  </span>
                </div>
                <p className="text-xs text-[#A1A1AA]">
                  Contenders for Finals • Upper Bracket (UB-01, UB-02, UB Final) • Lower Bracket (LB-01, LB Final)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#71717A]">
              <span className="text-xs font-semibold hidden sm:inline">
                {openSections.doubleElim ? 'Collapse' : 'Expand'}
              </span>
              {openSections.doubleElim ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </div>
          </div>

          {openSections.doubleElim && (
            <div className="p-5 sm:p-6 bg-[#080808] border border-white/[0.06] space-y-6">
              {/* Tournament Rule Visual Notice */}
              <div className="w-full p-4 rounded-xl bg-gradient-to-r from-[#1A0A0D] via-[#0E0E0E] to-[#0A0A0A] border border-[#E63946]/30 shadow-md">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#C1121F]/20 border border-[#E63946]/40 flex items-center justify-center text-[#E63946] shrink-0">
                    <Crown className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-mono font-black text-[#E63946] uppercase tracking-wider">
                        TOURNAMENT RULE
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#C1121F]/20 text-[#E63946] text-[10px] font-bold">
                        TOP SEED SELECTION ADVANTAGE
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-white font-bold mt-0.5">
                      Highest Overall Points Team chooses their Upper Bracket opponent before the Double Elimination begins.
                    </p>
                    <p className="text-[11px] text-[#A1A1AA] mt-0.5">
                      The Top Seed chooses which opponent they will face before UB-01 begins.
                    </p>
                  </div>
                </div>
              </div>

              {/* Upper & Lower Bracket Cards or Empty State */}
              {hasDoubleElimMatches ? (
                <>
                  {/* Upper Bracket Cards */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#E63946]" />
                        <h3 className="font-impact text-xl tracking-wide text-white uppercase leading-none">
                          UPPER BRACKET
                        </h3>
                      </div>
                      <span className="text-[11px] text-[#71717A]">
                        UB-01 • UB-02 • UB Final (BO3)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {ub1 && (isAdmin || ub1.isPublished) && (
                        <BracketMatchCard
                          match={ub1}
                          onOpenScoreModal={openScoreModal}
                        />
                      )}
                      {ub2 && (isAdmin || ub2.isPublished) && (
                        <BracketMatchCard
                          match={ub2}
                          onOpenScoreModal={openScoreModal}
                        />
                      )}
                      {ubFinal && (isAdmin || ubFinal.isPublished) && (
                        <BracketMatchCard
                          match={ubFinal}
                          onOpenScoreModal={openScoreModal}
                        />
                      )}
                    </div>
                  </div>

                  {/* Lower Bracket Cards */}
                  <div className="space-y-4 pt-4 border-t border-white/[0.06]">
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                        <h3 className="font-impact text-xl tracking-wide text-white uppercase leading-none">
                          LOWER BRACKET
                        </h3>
                      </div>
                      <span className="text-[11px] text-[#71717A]">
                        LB-01 • LB Final (BO3)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
                      {lb1 && (isAdmin || lb1.isPublished) && (
                        <BracketMatchCard
                          match={lb1}
                          onOpenScoreModal={openScoreModal}
                        />
                      )}
                      {lbFinal && (isAdmin || lbFinal.isPublished) && (
                        <BracketMatchCard
                          match={lbFinal}
                          onOpenScoreModal={openScoreModal}
                        />
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-8 text-center rounded-2xl bg-[#090909] border border-white/[0.06] flex flex-col items-center justify-center gap-2">
                  <Clock className="w-7 h-7 text-amber-400 opacity-80 mb-1" />
                  <h4 className="text-sm font-bold text-white uppercase font-display">
                    Double Elimination Fixtures Awaiting Contenders for Finals
                  </h4>
                  <p className="text-xs text-[#A1A1AA] max-w-lg">
                    No double elimination playoff matches are currently published. Playoff matchups will appear once the 4 Contenders for Finals are decided from the Knockout Stage and the Super Admin publishes the Upper and Lower Bracket schedule.
                  </p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* =========================================================================
            SECTION 4: GRAND FINAL (1 BO5 Match — Two Finalists Only)
            ========================================================================= */}
        <section className="mb-12">
          <div
            onClick={() => toggleSection('grandFinal')}
            className="relative overflow-hidden p-4 sm:p-5 bg-gradient-to-r from-[#1A1205] to-[#0A0A0A] border border-amber-500/30 border-l-2 border-l-amber-400 hover:border-amber-500/50 flex items-center justify-between cursor-pointer transition-all mb-6"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-11 bg-amber-400 flex items-center justify-center font-impact text-2xl text-black clip-slant-sm shrink-0">
                4
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-impact text-2xl sm:text-3xl uppercase tracking-wide text-white leading-none">
                    GRAND FINAL
                  </h2>
                  <span className="px-2 py-0.5 rounded-[2px] bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-black uppercase">
                    1 BO5 MATCH
                  </span>
                </div>
                <p className="text-xs text-[#A1A1AA]">
                  The Pinnacle Decider • Two finalists only • Champion crowned in Best-of-5
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#71717A]">
              <span className="text-xs font-semibold hidden sm:inline">
                {openSections.grandFinal ? 'Collapse' : 'Expand'}
              </span>
              {openSections.grandFinal ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </div>
          </div>

          {openSections.grandFinal && (
            hasGrandFinalMatch && grandFinalMatch ? (
              <div className="p-5 sm:p-8 rounded-2xl bg-gradient-to-b from-[#140A0C] via-[#090909] to-[#090909] border border-amber-500/30 shadow-2xl flex flex-col items-center">
                <GrandFinalCard
                  match={grandFinalMatch}
                  onOpenScoreModal={openScoreModal}
                />
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl bg-[#090909] border border-amber-500/20 flex flex-col items-center justify-center gap-2">
                <Trophy className="w-8 h-8 text-amber-400 opacity-80 mb-1" />
                <h4 className="text-sm font-bold text-white uppercase font-display">
                  Grand Final Fixture Awaiting Playoff Champions
                </h4>
                <p className="text-xs text-[#A1A1AA] max-w-lg">
                  The Grand Final (Best-of-5) match has not been scheduled or published yet. The Upper Bracket Champion and Lower Bracket Champion will contest the ultimate title once the Double Elimination stage concludes.
                </p>
              </div>
            )
          )}
        </section>

        {/* Match Details Modal for Group & Knockout fixtures */}
        <MatchDetailsModal
          match={selectedMatch}
          isOpen={!!selectedMatch}
          onClose={() => setSelectedMatch(null)}
          onUpdateMatch={(updated) => {
            updateMatchResult(updated);
            setSelectedMatch(updated);
          }}
        />

        {/* Double Elimination Bracket Score Modal (Admins only) */}
        {isAdmin && selectedBracketMatch && (
          <BracketScoreModal
            isOpen={isScoreModalOpen}
            onClose={() => {
              setIsScoreModalOpen(false);
              setSelectedBracketMatch(null);
            }}
            match={selectedBracketMatch}
            onSaveResult={(matchId, scoreA, scoreB, status, isWalkover, walkoverWinnerId) => {
              saveBracketScore({ updateMatchScore, saveMatchResult }, matchId, scoreA, scoreB, status, isWalkover, walkoverWinnerId);
              setIsScoreModalOpen(false);
              setSelectedBracketMatch(null);
            }}
            onSaveSchedule={(matchId, date, time) => {
              updateMatchSchedule(matchId, { date, time });
            }}
          />
        )}

        {/* =========================================================================
            RESET ALL MATCHES CONFIRMATION MODAL (Asks Twice)
            ========================================================================= */}
        {isAdmin && showResetScheduleModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-[#0E0E0E] border border-red-500/40 rounded-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
              <div className="flex items-center gap-3 border-b border-white/[0.08] pb-3">
                <div className="w-9 h-9 rounded-xl bg-red-500/20 text-red-400 border border-red-500/40 flex items-center justify-center">
                  <RotateCcw className="w-4 h-4 text-red-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white uppercase font-display">
                    {resetScheduleStep === 1 ? 'Reset All Tournament Matches?' : 'Final Confirmation: Reset Matches'}
                  </h3>
                  <span className="text-[10px] text-[#A1A1AA]">
                    Step {resetScheduleStep} of 2 confirmation
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                {resetScheduleStep === 1
                  ? 'Are you sure you want to reset all tournament matches? This will clear all matches across all stages (Group Stage, Knockout Stage, Double Elimination, Grand Final), unassign groups, and clear contenders as if no matches have happened yet. Teams and registrations will be preserved.'
                  : 'FINAL WARNING: Are you ABSOLUTELY sure? All matches will be removed, groups unassigned, and contenders wiped. Teams and player rosters will remain intact. Click Yes, Reset All Matches Now to proceed.'}
              </p>

              <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowResetScheduleModal(false);
                    setResetScheduleStep(1);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                {resetScheduleStep === 1 ? (
                  <button
                    type="button"
                    onClick={() => setResetScheduleStep(2)}
                    className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Continue to Step 2
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      resetTournament();
                      resetBracket();
                      resetMatches();
                      setShowResetScheduleModal(false);
                      setResetScheduleStep(1);
                    }}
                    className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-black uppercase tracking-wider shadow-[0_0_20px_rgba(220,38,38,0.7)] transition-all animate-pulse cursor-pointer"
                  >
                    Yes, Reset All Matches Now
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Superadmin Match Creation Modal */}
        <CreateMatchModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          defaultStage="GROUP_STAGE"
          defaultGroup="A"
        />
      </PageContainer>
    </div>
  );
};
