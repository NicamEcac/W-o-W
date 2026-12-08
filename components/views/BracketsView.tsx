/**
 * WHISPERS OF WAR — OFFICIAL BRACKETS VIEW (Stage-Based Navigation Architecture)
 * Interactive Stage Navigation using the TOURNAMENT PROGRESSION ARCHITECTURE:
 * 1. Stage 1: Group Stage (4 standings tables with Top 2 crimson highlight)
 * 2. Stage 2: Knockout Stage (Qualified Teams Top 8 + 4 BO3 Matches: A1×B2, B1×A2, C1×D2, D1×C2)
 * 3. Stage 3: Contenders for Finals (Last 4 Teams + TOP SEED calculation)
 * 4. Stage 4: Double Elimination (UB-01, UB-02, UB Final, LB-01, LB Final + Rule Banner)
 * 5. Stage 5: Grand Final (1 BO5 Match between two finalists + Champion Trophy)
 * Also includes an "All Stages (Full Flow)" overview option.
 */

import React, { useState, useMemo } from 'react';
import { PageContainer, SectionTitle } from '@/components/ui';
import { DoubleEliminationBracket } from '@/components/brackets';
import { GrandFinalCard } from '@/components/brackets/GrandFinalCard';
import { BracketScoreModal } from '@/components/brackets/BracketScoreModal';
import { BracketMatch } from '@/types/bracket';
import { useTournamentData } from '@/lib/tournament/store';
import { useAdminStore } from '@/lib/admin/adminStore';
import { saveBracketScore } from '@/lib/admin/bracketResult';
import { publishWithNotice } from '@/lib/admin/publishNotice';
import { useDoubleEliminationBracket } from '@/lib/tournament/bracketStore';
import {
  Swords,
  ShieldCheck,
  Trophy,
  Crown,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Layers,
  ChevronRight,
  Eye,
  CheckCircle2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type BracketStageTab =
  | 'GROUP_STAGE'
  | 'KNOCKOUT'
  | 'CONTENDERS'
  | 'DOUBLE_ELIM'
  | 'GRAND_FINAL'
  | 'ALL';

export const BracketsView: React.FC = () => {
  const { standings, matches, knockoutPairings, overallStandings } = useTournamentData();
  const { role, saveMatchResult, publishMatch } = useAdminStore();
  const isAdmin = Boolean(role === 'SUPER_ADMIN' || role === 'MATCH_ADMIN');
  const {
    bracket,
    updateMatchScore,
    updateMatchSchedule,
    contenders,
    topSeed,
    manualTopSeedId,
    setManualTopSeed,
    isManualTopSeed,
  } = useDoubleEliminationBracket();

  const [publishingKnockoutCode, setPublishingKnockoutCode] = useState<string | null>(null);
  const handlePublishKnockout = async (code: string) => {
    if (!isAdmin) return;
    setPublishingKnockoutCode(code);
    await publishWithNotice(publishMatch, `KNOCKOUT-${code}`);
    setPublishingKnockoutCode(null);
  };

  const [activeStageTab, setActiveStageTab] = useState<BracketStageTab>(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.toLowerCase();
      if (hash.includes('group')) return 'GROUP_STAGE';
      if (hash.includes('knockout')) return 'KNOCKOUT';
      if (hash.includes('contender')) return 'CONTENDERS';
      if (hash.includes('double') || hash.includes('elim')) return 'DOUBLE_ELIM';
      if (hash.includes('grand') || hash.includes('final')) return 'GRAND_FINAL';
      if (hash.includes('all')) return 'ALL';
    }
    return 'GROUP_STAGE';
  });

  const handleSelectStage = (stg: BracketStageTab) => {
    setActiveStageTab(stg);
    if (typeof window !== 'undefined') {
      const hashMap: Record<BracketStageTab, string> = {
        GROUP_STAGE: '#group-stage',
        KNOCKOUT: '#knockout',
        CONTENDERS: '#contenders',
        DOUBLE_ELIM: '#double-elimination',
        GRAND_FINAL: '#grand-final',
        ALL: '#all-stages',
      };
      if (hashMap[stg]) {
        window.history.replaceState(null, '', hashMap[stg]);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const [selectedBracketMatch, setSelectedBracketMatch] = useState<BracketMatch | null>(null);
  const [isScoreModalOpen, setIsScoreModalOpen] = useState(false);

  // 1. Group Stage Standings Top 2 Highlight
  const groups: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];

  // 2. Qualified Teams (Top 8 from Group Stage)
  const qualifiedTeams = useMemo(() => {
    // If no matches have been completed in group stage, no teams have qualified yet
    const groupMatchesCompleted = matches.filter(
      (m) => m.stage === 'GROUP_STAGE' && (m.status === 'COMPLETED' || m.status === 'WALKOVER')
    ).length;

    if (groupMatchesCompleted === 0) {
      return [];
    }

    const list: Array<{
      teamId: string;
      teamName: string;
      teamTag: string;
      logoUrl?: string;
      group: 'A' | 'B' | 'C' | 'D';
      seed: string;
      rank: number;
    }> = [];

    groups.forEach((grp) => {
      const rows = standings[grp] || [];
      const qualRows = rows.filter((r) => r.isQualified || (r.played > 0 && r.rank <= 2));
      qualRows.forEach((r) => {
        if (r.teamId) {
          list.push({
            teamId: r.teamId,
            teamName: r.teamName,
            teamTag: r.teamTag,
            logoUrl: r.logoUrl,
            group: grp,
            seed: `${grp}${r.rank}`,
            rank: r.rank,
          });
        }
      });
    });

    return list;
  }, [standings, matches]);

  // 3. Knockout Matches: KO-01 to KO-04
  const knockoutMatchesList = useMemo(() => {
    return knockoutPairings.map((pairing) => {
      const stored = matches.find(
        (m) =>
          m.stage === 'KNOCKOUT_STAGE' &&
          (m.formattedMatchNumber === pairing.matchCode ||
            m.id === `KNOCKOUT-${pairing.matchCode}` ||
            m.id === pairing.matchCode)
      );

      const isCompleted = stored?.status === 'COMPLETED' || stored?.status === 'WALKOVER';
      const scoreA = stored?.seriesScoreA ?? 0;
      const scoreB = stored?.seriesScoreB ?? 0;
      const winnerId =
        stored?.winnerId ||
        (isCompleted && scoreA > scoreB
          ? stored?.teamA?.id
          : isCompleted && scoreB > scoreA
          ? stored?.teamB?.id
          : undefined);

      return {
        ...pairing,
        storedMatch: stored,
        isCompleted,
        scoreA,
        scoreB,
        winnerId,
        date: stored?.date || pairing.scheduledDate,
        time: stored?.time || pairing.scheduledTime,
        venue: stored?.venue && stored.venue.trim() ? stored.venue.trim() : 'Online / TBA',
      };
    });
  }, [knockoutPairings, matches]);

  // 4. Contenders for Finals: The remaining 4 teams (synced directly with bracket store & standings table)
  const contendersForFinals = useMemo(() => {
    return contenders.map((c) => ({
      teamId: c.teamId,
      teamName: c.name,
      teamTag: c.tag,
      logoUrl: c.logoUrl,
      overallPoints: c.points,
      totalKills: c.totalKills,
      isTopSeed: Boolean(c.isTopSeed || (topSeed && c.teamId === topSeed.teamId)),
      sourceMatch: (c as any).standingRank ? `Standings #${(c as any).standingRank}` : (c.sourceCode || 'Knockout Winner'),
      standingRank: (c as any).standingRank,
    }));
  }, [contenders, topSeed]);

  // Grand Final match from Double Elimination bracket
  const grandFinalMatch = bracket.allMatches['GF-M6'];

  const handleOpenScoreModal = (match: BracketMatch) => {
    setSelectedBracketMatch(match);
    setIsScoreModalOpen(true);
  };

  // Stage configuration for stepper & tabs
  const STAGES = [
    {
      id: 'GROUP_STAGE' as const,
      num: 1,
      title: 'Group Stage',
      subtitle: '4 Groups • 16 Teams',
      badge: '24 BO1',
      activeColor: 'text-[#E63946]',
    },
    {
      id: 'KNOCKOUT' as const,
      num: 2,
      title: 'Knockout Stage',
      subtitle: 'Top 8 • 4 Matches',
      badge: '4 BO3',
      activeColor: 'text-[#E63946]',
    },
    {
      id: 'CONTENDERS' as const,
      num: 3,
      title: 'Contenders for Finals',
      subtitle: 'Last 4 Teams • Top Seed',
      badge: 'Final 4',
      activeColor: 'text-amber-400',
    },
    {
      id: 'DOUBLE_ELIM' as const,
      num: 4,
      title: 'Double Elimination',
      subtitle: 'Upper & Lower Brackets',
      badge: '5 BO3',
      activeColor: 'text-[#E63946]',
    },
    {
      id: 'GRAND_FINAL' as const,
      num: 5,
      title: 'Grand Final',
      subtitle: 'Pinnacle Decider',
      badge: '1 BO5',
      activeColor: 'text-amber-400',
    },
  ];

  return (
    <div className="w-full py-10 min-h-screen">
      <PageContainer>
        <SectionTitle
          badge="OFFICIAL PLAYOFF PATH"
          title="TOURNAMENT BRACKET & PROGRESSION"
          subtitle="Navigate easily through each official stage: Group Stage → Knockout Stage → Contenders for Finals → Double Elimination → Grand Final."
        />

        {/* =========================================================================
            INTERACTIVE TOURNAMENT PROGRESSION ARCHITECTURE (STAGE NAVIGATOR)
            ========================================================================= */}
        <div className="mb-10 p-4 sm:p-5 rounded-2xl bg-[#0D0D0D] border border-white/[0.08] shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-white/[0.06] text-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#E63946]" />
              <span className="font-bold text-white uppercase tracking-wider">
                TOURNAMENT PROGRESSION ARCHITECTURE
              </span>
              <span className="text-[10px] text-[#71717A] hidden sm:inline">
                • Click any stage to navigate directly
              </span>
            </div>

            {/* Quick View Mode Toggle: Single Stage vs All Stages */}
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => handleSelectStage('ALL')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all',
                  activeStageTab === 'ALL'
                    ? 'bg-[#C1121F] text-white shadow-[0_0_12px_rgba(230,57,70,0.5)]'
                    : 'bg-white/[0.04] text-[#A1A1AA] hover:text-white hover:bg-white/[0.08] border border-white/[0.08]'
                )}
                title="View all tournament stages in one continuous flow"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>All Stages (Overview)</span>
              </button>
            </div>
          </div>

          {/* 5 Interactive Clickable Stage Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
            {STAGES.map((stg) => {
              const isActive = activeStageTab === stg.id;
              const isGrandFinal = stg.id === 'GRAND_FINAL';

              return (
                <button
                  key={stg.id}
                  type="button"
                  onClick={() => handleSelectStage(stg.id)}
                  className={cn(
                    'p-4 border flex flex-col justify-between gap-3 text-left transition-all duration-200 cursor-pointer relative overflow-hidden group select-none',
                    isActive
                      ? isGrandFinal
                        ? 'bg-gradient-to-br from-[#3A2606] to-[#0A0A0A] border-amber-400 shadow-[0_0_30px_-6px_rgba(245,158,11,0.5)]'
                        : 'bg-gradient-to-br from-[#E11D2E] to-[#7F0E18] border-[#FF4D5A] shadow-[0_0_30px_-6px_rgba(225,29,46,0.7)]'
                      : 'bg-[#0A0A0A] border-white/[0.08] hover:border-[#E11D2E]/60 hover:bg-[#120607]'
                  )}
                >
                  {/* Top Row: Number & Badge */}
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={cn(
                        'font-impact text-3xl leading-none transition-colors',
                        isActive
                          ? isGrandFinal
                            ? 'text-amber-300'
                            : 'text-white'
                          : 'text-white/30 group-hover:text-white/70'
                      )}
                    >
                      {stg.num}
                    </span>

                    <span
                      className={cn(
                        'px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase transition-colors',
                        isActive
                          ? isGrandFinal
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/40'
                          : 'bg-white/[0.04] text-[#71717A] border border-white/[0.04]'
                      )}
                    >
                      {stg.badge}
                    </span>
                  </div>

                  {/* Bottom Row: Title & Subtitle */}
                  <div className="w-full min-w-0">
                    <span
                      className={cn(
                        'font-tech font-bold uppercase tracking-[0.12em] text-[13px] block truncate leading-tight transition-colors',
                        isActive ? 'text-white' : 'text-[#E4E4E7] group-hover:text-white'
                      )}
                    >
                      {stg.title}
                    </span>
                    <span className={cn('text-[10px] block truncate mt-1 tracking-wide', isActive && !isGrandFinal ? 'text-white/75' : 'text-[#71717A]')}>
                      {stg.subtitle}
                    </span>
                  </div>

                  {/* Active Bottom Glow Indicator */}
                  {isActive && (
                    <div
                      className={cn(
                        'absolute bottom-0 left-0 right-0 h-[2px]',
                        isGrandFinal
                          ? 'bg-gradient-to-r from-transparent via-amber-400 to-transparent'
                          : 'bg-gradient-to-r from-transparent via-[#E63946] to-transparent'
                      )}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* =========================================================================
            STAGE 1: GROUP STAGE TABLES
            ========================================================================= */}
        {(activeStageTab === 'GROUP_STAGE' || activeStageTab === 'ALL') && (
          <section className="mb-14 animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-3 mb-6 border-b border-white/[0.08]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#E11D2E] text-white flex items-center justify-center font-impact text-lg leading-none clip-slant-sm shrink-0">
                  1
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-impact text-2xl sm:text-3xl uppercase tracking-wide leading-none text-white">
                      GROUP STAGE TABLES
                    </h2>
                    <span className="px-2 py-0.5 rounded-[2px] bg-[#C1121F]/20 text-[#E63946] border border-[#E63946]/30 text-[10px] font-black uppercase">
                      4 STANDINGS TABLES
                    </span>
                  </div>
                  <p className="text-xs text-[#A1A1AA]">
                    Top 2 teams highlighted with crimson tournament accent advance automatically to the Knockout Stage
                  </p>
                </div>
              </div>
            </div>

            {/* 4 Group Tables Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {groups.map((grp) => {
                const rows = standings[grp] || [];
                return (
                  <div
                    key={`bracket-group-table-${grp}`}
                    className="rounded-2xl bg-[#090909] border border-white/[0.08] overflow-hidden shadow-lg flex flex-col justify-between"
                  >
                    {/* Table Header */}
                    <div className="p-4 bg-[#0E0E0E] border-b border-white/[0.06] flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 bg-[#E11D2E] text-white flex items-center justify-center font-impact text-lg leading-none clip-slant-sm shrink-0">
                          {grp}
                        </span>
                        <h3 className="font-tech text-[13px] font-bold text-white uppercase tracking-[0.16em]">
                          GROUP {grp} STANDINGS
                        </h3>
                      </div>
                      <span className="text-[11px] font-bold text-[#E63946] bg-[#C1121F]/15 px-2 py-0.5 rounded border border-[#C1121F]/30 uppercase">
                        Top 2 Qualify
                      </span>
                    </div>

                    {/* Table Body */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-[#121212] border-b border-white/[0.04] text-[10px] font-mono uppercase text-[#71717A]">
                            <th className="py-2.5 px-3 w-10 text-center">Rank</th>
                            <th className="py-2.5 px-3">Team</th>
                            <th className="py-2.5 px-2 text-center w-12">Played</th>
                            <th className="py-2.5 px-2 text-center w-10">Wins</th>
                            <th className="py-2.5 px-2 text-center w-10">Losses</th>
                            <th className="py-2.5 px-2 text-center w-12">Kills</th>
                            <th className="py-2.5 px-3 text-right w-14">Points</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.03]">
                          {rows.length > 0 ? (
                            rows.map((row, idx) => {
                              const isTop2 = idx < 2;
                              return (
                                <tr
                                  key={`row-${grp}-${row.teamId}-${idx}`}
                                  className={cn(
                                    'transition-colors',
                                    isTop2
                                      ? 'bg-[#C1121F]/10 font-bold border-l-4 border-l-[#E63946] text-white hover:bg-[#C1121F]/15'
                                      : 'text-[#A1A1AA] hover:bg-white/[0.02] border-l-4 border-l-transparent'
                                  )}
                                >
                                  <td className="py-2.5 px-3 text-center">
                                    <span
                                      className={cn(
                                        'inline-flex items-center justify-center w-5 h-5 rounded-md text-[10px] font-mono font-bold',
                                        isTop2
                                          ? 'bg-[#E63946] text-white shadow-[0_0_8px_rgba(230,57,70,0.5)]'
                                          : 'bg-white/5 text-[#71717A]'
                                      )}
                                    >
                                      {idx + 1}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <div className="flex items-center gap-2">
                                      <div className="w-5 h-5 rounded bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden shrink-0 text-[9px] font-bold">
                                        {row.logoUrl ? (
                                          <img
                                            src={row.logoUrl}
                                            alt={row.teamName}
                                            referrerPolicy="no-referrer"
                                            className="w-full h-full object-cover"
                                          />
                                        ) : (
                                          row.initials || row.teamTag
                                        )}
                                      </div>
                                      <span className="truncate max-w-[140px] sm:max-w-[180px] font-medium text-white">
                                        {row.teamName}
                                      </span>
                                      {isTop2 && (
                                        <span className="text-[9px] font-mono px-1 rounded bg-[#E63946]/20 text-[#E63946] border border-[#E63946]/40 uppercase shrink-0">
                                          Q
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-2 text-center font-mono">{row.matchesPlayed}</td>
                                  <td className="py-2.5 px-2 text-center font-mono text-emerald-400">{row.wins}</td>
                                  <td className="py-2.5 px-2 text-center font-mono text-rose-400">{row.losses}</td>
                                  <td className="py-2.5 px-2 text-center font-mono text-amber-400">{row.kills}</td>
                                  <td className="py-2.5 px-3 text-right font-mono font-bold text-white">
                                    <span className={cn(isTop2 ? 'text-[#E63946] font-black' : '')}>
                                      {row.points}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td colSpan={7} className="py-6 text-center text-[#71717A]">
                                Awaiting Group {grp} fixtures.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Stage Step Navigation Footer */}
            {activeStageTab !== 'ALL' && (
              <div className="mt-8 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleSelectStage('KNOCKOUT')}
                  className="px-5 py-2.5 rounded-xl bg-[#C1121F] hover:bg-[#D90429] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-[0_0_15px_rgba(230,57,70,0.35)] transition-all cursor-pointer"
                >
                  <span>Next: Knockout Stage</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </section>
        )}

        {/* =========================================================================
            STAGE 2: KNOCKOUT STAGE (Qualified Teams + 4 BO3 Matches)
            ========================================================================= */}
        {(activeStageTab === 'KNOCKOUT' || activeStageTab === 'ALL') && (
          <section className="mb-14 animate-in fade-in duration-200">
            {/* Stage Header */}
            <div className="flex items-center justify-between pb-3 mb-6 border-b border-white/[0.08]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#E11D2E] text-white flex items-center justify-center font-impact text-lg leading-none clip-slant-sm shrink-0">
                  2
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-impact text-2xl sm:text-3xl uppercase tracking-wide leading-none text-white">
                      KNOCKOUT STAGE
                    </h2>
                    <span className="px-2 py-0.5 rounded-[2px] bg-[#C1121F]/20 text-[#E63946] border border-[#E63946]/30 text-[10px] font-black uppercase">
                      4 BO3 MATCHES
                    </span>
                  </div>
                  <p className="text-xs text-[#A1A1AA]">
                    Top 8 Qualified Squads • Strict pairings: A1 vs B2, B1 vs A2, C1 vs D2, D1 vs C2 • 4 winners advance to Contenders
                  </p>
                </div>
              </div>
            </div>

            {/* Subsection 1: Qualified Teams (Top 8) */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-3 text-xs">
                <span className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span>Qualified Teams (Top 8 from Group Stage)</span>
                </span>
                <span className="text-[11px] font-mono text-emerald-400">
                  {qualifiedTeams.length} / 8 Qualified
                </span>
              </div>

              {qualifiedTeams.length === 0 ? (
                <div className="p-6 text-center rounded-xl bg-black/40 border border-white/[0.06] text-xs text-[#A1A1AA]">
                  <Clock className="w-5 h-5 text-amber-400 mx-auto mb-2 opacity-80" />
                  <p className="font-semibold text-white">Awaiting Group Stage Qualification</p>
                  <p className="text-[11px] text-[#71717A] mt-1 max-w-md mx-auto">
                    No matches have been completed yet. The Top 2 squads from each group (A1, A2, B1, B2, C1, C2, D1, D2) will qualify automatically as match results are recorded.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                  {qualifiedTeams.map((team, idx) => (
                    <div
                      key={`qual-card-${team.teamId}-${idx}`}
                      className="p-3 rounded-xl bg-[#0B0B0B] border border-white/[0.08] hover:border-[#E63946]/50 flex flex-col items-center text-center gap-2 transition-all shadow-md group"
                    >
                      <span className="px-2 py-0.5 rounded bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/40 font-mono text-[11px] font-black tracking-wider">
                        {team.seed}
                      </span>

                      <div className="w-12 h-12 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center overflow-hidden shadow-inner group-hover:border-[#E63946]/40 transition-colors">
                        {team.logoUrl ? (
                          <img
                            src={team.logoUrl}
                            alt={team.teamName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-display font-bold text-xs text-white/80">
                            {team.teamTag}
                          </span>
                        )}
                      </div>

                      <div className="w-full min-w-0">
                        <h4 className="font-display text-xs font-bold text-white truncate leading-tight">
                          {team.teamName}
                        </h4>
                        <span className="text-[10px] text-[#71717A] uppercase block mt-0.5">
                          Group {team.group}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Subsection 2: 4 BO3 Knockout Match Cards */}
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Swords className="w-4 h-4 text-[#E63946]" />
                  <span>Knockout Showdowns (4 × BO3)</span>
                </span>
                <span className="text-[11px] text-[#A1A1AA]">
                  KO-01 (A1 × B2) • KO-02 (B1 × A2) • KO-03 (C1 × D2) • KO-04 (D1 × C2)
                </span>
              </div>

              {!isAdmin && !knockoutMatchesList.some((k) => k.storedMatch?.isPublished === true) ? (
                <div className="p-8 text-center rounded-2xl bg-[#090909] border border-white/[0.06] flex flex-col items-center justify-center gap-2">
                  <Clock className="w-6 h-6 text-amber-400 opacity-80 mb-1" />
                  <p className="font-semibold text-white text-xs">Knockout Stage Schedule Pending</p>
                  <p className="text-[11px] text-[#71717A] max-w-md mx-auto">
                    Knockout matches (KO-01 to KO-04) have not been published yet. The official schedule and bracket matchups will be announced once group qualifications conclude.
                  </p>
                </div>
              ) : qualifiedTeams.length > 0 || knockoutMatchesList.some((k) => k.storedMatch) ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {knockoutMatchesList
                    .filter((ko) => (isAdmin ? true : ko.storedMatch?.isPublished === true))
                    .map((ko) => {
                    const isMatchPublished = Boolean(ko.storedMatch?.isPublished);
                  return (
                    <div
                      key={ko.id}
                      className="p-5 rounded-2xl bg-[#090909] border border-white/[0.08] hover:border-[#E63946]/40 transition-all shadow-md flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5 text-xs">
                        <div className="flex items-center gap-2">
                          <Swords className="w-4 h-4 text-[#E63946]" />
                          <span className="font-display font-black text-white text-sm">
                            {ko.matchCode}
                          </span>
                          <span className="px-1.5 py-0.2 rounded bg-white/[0.06] text-[#A1A1AA] font-mono text-[10px] font-bold">
                            BO3
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {ko.isCompleted ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold font-mono">
                              FINAL
                            </span>
                          ) : isMatchPublished ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-950/30 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold font-mono">
                              PUBLISHED
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-white/[0.04] text-[#A1A1AA] border border-white/[0.08] text-[10px] font-bold font-mono flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5 text-amber-400" />
                              {isAdmin ? 'UNPUBLISHED (DRAFT)' : 'SCHEDULE PENDING'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div
                          className={cn(
                            'p-2.5 rounded-xl border flex items-center justify-between text-xs transition-all',
                            ko.winnerId === ko.teamA?.id
                              ? 'bg-[#C1121F]/20 border-[#E63946] text-white font-bold'
                              : 'bg-black/40 border-white/[0.04] text-[#A1A1AA]'
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-[10px] font-mono text-[#71717A] w-14 shrink-0">
                              {ko.teamASeedText}
                            </span>
                            <div className="w-6 h-6 rounded bg-white/5 border border-white/10 flex items-center justify-center text-[10px] shrink-0 font-bold">
                              {ko.teamA?.logoUrl ? (
                                <img
                                  src={ko.teamA.logoUrl}
                                  alt={ko.teamA.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover rounded"
                                />
                              ) : (
                                ko.teamA?.initials || 'A'
                              )}
                            </div>
                            <span className="font-bold text-white truncate">
                              {ko.teamA?.name || ko.teamASeedText}
                            </span>
                          </div>
                          <span className="font-mono text-sm font-black px-2">
                            {ko.isCompleted ? ko.scoreA : '-'}
                          </span>
                        </div>

                        <div
                          className={cn(
                            'p-2.5 rounded-xl border flex items-center justify-between text-xs transition-all',
                            ko.winnerId === ko.teamB?.id
                              ? 'bg-[#C1121F]/20 border-[#E63946] text-white font-bold'
                              : 'bg-black/40 border-white/[0.04] text-[#A1A1AA]'
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-[10px] font-mono text-[#71717A] w-14 shrink-0">
                              {ko.teamBSeedText}
                            </span>
                            <div className="w-6 h-6 rounded bg-white/5 border border-white/10 flex items-center justify-center text-[10px] shrink-0 font-bold">
                              {ko.teamB?.logoUrl ? (
                                <img
                                  src={ko.teamB.logoUrl}
                                  alt={ko.teamB.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover rounded"
                                />
                              ) : (
                                ko.teamB?.initials || 'B'
                              )}
                            </div>
                            <span className="font-bold text-white truncate">
                              {ko.teamB?.name || ko.teamBSeedText}
                            </span>
                          </div>
                          <span className="font-mono text-sm font-black px-2">
                            {ko.isCompleted ? ko.scoreB : '-'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-white/[0.04] text-[11px] text-[#71717A]">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#E63946]" />
                          {isMatchPublished ? `${ko.date} • ${ko.time}` : 'TBD (Schedule Pending)'}
                        </span>
                        {isAdmin && !isMatchPublished ? (
                          <button
                            type="button"
                            disabled={publishingKnockoutCode === ko.matchCode}
                            onClick={() => handlePublishKnockout(ko.matchCode)}
                            className="px-2.5 py-1 rounded bg-[#C1121F] hover:bg-[#D90429] text-white text-[10px] font-bold uppercase transition-all shadow-sm cursor-pointer disabled:opacity-50"
                          >
                            {publishingKnockoutCode === ko.matchCode ? 'Publishing...' : 'Publish Match'}
                          </button>
                        ) : (
                          <span className="text-[#A1A1AA] italic">
                            Winner → Contenders for Finals
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl bg-[#090909] border border-white/[0.06] flex flex-col items-center justify-center gap-2">
                <Clock className="w-6 h-6 text-amber-400 opacity-80 mb-1" />
                <p className="font-semibold text-white text-xs">Knockout Matchups Locked</p>
                <p className="text-[11px] text-[#71717A] max-w-md mx-auto">
                  Knockout showdowns (KO-01 to KO-04) will be paired and scheduled automatically once group stage matches conclude.
                </p>
              </div>
            )}
          </div>

            {/* Stage Step Navigation Footer */}
            {activeStageTab !== 'ALL' && (
              <div className="mt-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => handleSelectStage('GROUP_STAGE')}
                  className="px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Group Stage</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectStage('CONTENDERS')}
                  className="px-5 py-2.5 rounded-xl bg-[#C1121F] hover:bg-[#D90429] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-[0_0_15px_rgba(230,57,70,0.35)] transition-all cursor-pointer"
                >
                  <span>Next: Contenders for Finals</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </section>
        )}

        {/* =========================================================================
            STAGE 3: CONTENDERS FOR FINALS (Last 4 Teams + TOP SEED Advantage)
            ========================================================================= */}
        {(activeStageTab === 'CONTENDERS' || activeStageTab === 'ALL') && (
          <section className="mb-14 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-6 border-b border-white/[0.08]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center justify-center font-display font-black text-sm">
                  3
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-impact text-2xl sm:text-3xl uppercase tracking-wide leading-none text-white">
                      CONTENDERS FOR FINALS
                    </h2>
                    <span className="px-2 py-0.5 rounded-[2px] bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-black uppercase">
                      LAST 4 TEAMS
                    </span>
                    {isManualTopSeed ? (
                      <span className="px-2 py-0.5 rounded-[2px] bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[10px] font-mono font-bold uppercase">
                        Admin Top Seed Override
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-[2px] bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-mono uppercase">
                        Standings Table #1 Top Seed
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#A1A1AA]">
                    The 4 Knockout Stage victors • Top Seed fetched dynamically from Standings Table #1 • Receives UB-01 opponent selection advantage
                  </p>
                </div>
              </div>

              {/* Super Admin Top Seed Chooser */}
              {role === 'SUPER_ADMIN' && contenders.length > 0 && (
                <div className="flex items-center gap-2 bg-[#141414] px-3 py-1.5 rounded-xl border border-white/10 text-xs shrink-0">
                  <span className="text-[#A1A1AA] text-[11px] font-semibold whitespace-nowrap">
                    Top Seed:
                  </span>
                  <select
                    value={manualTopSeedId || ''}
                    onChange={(e) => setManualTopSeed(e.target.value ? e.target.value : null)}
                    className="px-2 py-1 rounded bg-[#202020] border border-white/20 text-white text-[11px] font-semibold focus:outline-none"
                  >
                    <option value="">Auto: #1 Standings ({contenders[0]?.name || 'Top Rank'})</option>
                    {contenders.map((c) => (
                      <option key={`bview-ts-${c.teamId}`} value={c.teamId}>
                        {c.name} {c.standingRank ? `(#${c.standingRank})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Contenders Cards Grid */}
            {contendersForFinals.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {contendersForFinals.map((contender, idx) => (
                  <div
                    key={`contender-${contender.teamId}-${idx}`}
                    className={cn(
                      'p-5 rounded-2xl border transition-all flex flex-col justify-between gap-4 shadow-lg',
                      contender.isTopSeed
                        ? 'bg-gradient-to-b from-[#1C0D0F] via-[#0E0E0E] to-[#0A0A0A] border-[#E63946] ring-1 ring-[#E63946]/40 shadow-[0_0_25px_rgba(230,57,70,0.25)]'
                        : 'bg-[#090909] border-white/[0.08] hover:border-white/[0.15]'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      {contender.isTopSeed ? (
                        <span className="px-2.5 py-1 rounded-[2px] bg-[#E63946] text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-[0_0_12px_rgba(230,57,70,0.8)]">
                          <Crown className="w-3.5 h-3.5" />
                          TOP SEED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-white/5 text-[#A1A1AA] border border-white/10 text-[10px] font-bold uppercase font-mono">
                          Contender #{idx + 1}
                        </span>
                      )}
                      <span className="text-[10px] font-mono text-[#71717A]">
                        {contender.sourceMatch}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                        {contender.logoUrl ? (
                          <img
                            src={contender.logoUrl}
                            alt={contender.teamName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-display font-bold text-xs text-white/80">
                            {contender.teamTag}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-display text-sm font-bold text-white truncate">
                          {contender.teamName}
                        </h4>
                        <span className="text-[11px] text-[#71717A] uppercase font-mono">
                          [{contender.teamTag}]
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/[0.06] text-center text-xs">
                      <div className="p-2 rounded-lg bg-black/40 border border-white/[0.04]">
                        <span className="text-[10px] text-[#71717A] block uppercase font-mono">
                          Tournament PTS
                        </span>
                        <span className="font-display font-black text-white text-base">
                          {contender.overallPoints}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-black/40 border border-white/[0.04]">
                        <span className="text-[10px] text-[#71717A] block uppercase font-mono">
                          Total Kills
                        </span>
                        <span className="font-display font-black text-amber-400 text-base">
                          {contender.totalKills}
                        </span>
                      </div>
                    </div>

                    {contender.isTopSeed && (
                      <div className="p-2 rounded-lg bg-[#C1121F]/15 border border-[#E63946]/30 text-center text-[10px] text-white/90 font-medium">
                        Chooses Upper Bracket opponent before UB-01 begins
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl bg-[#090909] border border-white/[0.06] flex flex-col items-center justify-center gap-2">
                <Clock className="w-6 h-6 text-amber-400 opacity-80 mb-1" />
                <p className="font-semibold text-white text-xs">Contenders Not Chosen Yet</p>
                <p className="text-[11px] text-[#71717A] max-w-md mx-auto">
                  The 4 Contenders for Finals will be chosen automatically once Knockout Stage matches (KO-01 to KO-04) conclude.
                </p>
              </div>
            )}

            {/* Stage Step Navigation Footer */}
            {activeStageTab !== 'ALL' && (
              <div className="mt-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => handleSelectStage('KNOCKOUT')}
                  className="px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Knockout Stage</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectStage('DOUBLE_ELIM')}
                  className="px-5 py-2.5 rounded-xl bg-[#C1121F] hover:bg-[#D90429] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-[0_0_15px_rgba(230,57,70,0.35)] transition-all cursor-pointer"
                >
                  <span>Next: Double Elimination</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </section>
        )}

        {/* =========================================================================
            STAGE 4: DOUBLE ELIMINATION BRACKET
            ========================================================================= */}
        {(activeStageTab === 'DOUBLE_ELIM' || activeStageTab === 'ALL') && (
          <section className="mb-14 animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-3 mb-6 border-b border-white/[0.08]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#E11D2E] text-white flex items-center justify-center font-impact text-lg leading-none clip-slant-sm shrink-0">
                  4
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-impact text-2xl sm:text-3xl uppercase tracking-wide leading-none text-white">
                      DOUBLE ELIMINATION BRACKET
                    </h2>
                    <span className="px-2 py-0.5 rounded-[2px] bg-[#C1121F]/20 text-[#E63946] border border-[#E63946]/30 text-[10px] font-black uppercase">
                      5 BO3 MATCHES
                    </span>
                  </div>
                  <p className="text-xs text-[#A1A1AA]">
                    Upper Bracket (UB-01, UB-02, UB Final) • Lower Bracket (LB-01, LB Final) • Top Seed choice applied
                  </p>
                </div>
              </div>
            </div>

            {/* Double Elimination Component with Rule Banner */}
            <DoubleEliminationBracket />

            {/* Stage Step Navigation Footer */}
            {activeStageTab !== 'ALL' && (
              <div className="mt-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => handleSelectStage('CONTENDERS')}
                  className="px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Contenders</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectStage('GRAND_FINAL')}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-[0_0_15px_rgba(245,158,11,0.35)] transition-all cursor-pointer"
                >
                  <span>Next: Grand Final</span>
                  <ArrowRight className="w-4 h-4 text-black" />
                </button>
              </div>
            )}
          </section>
        )}

        {/* =========================================================================
            STAGE 5: GRAND FINAL
            ========================================================================= */}
        {(activeStageTab === 'GRAND_FINAL' || activeStageTab === 'ALL') && (
          <section className="mb-14 animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-3 mb-6 border-b border-white/[0.08]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-black flex items-center justify-center font-display font-black text-sm">
                  <Trophy className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-impact text-2xl sm:text-3xl uppercase tracking-wide leading-none text-amber-300">
                      GRAND FINAL
                    </h2>
                    <span className="px-2 py-0.5 rounded-[2px] bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-black uppercase">
                      1 BO5 MATCH
                    </span>
                  </div>
                  <p className="text-xs text-[#A1A1AA]">
                    Two finalists only • Upper Bracket Champion vs Lower Bracket Champion • Best-of-5 Pinnacle Decider
                  </p>
                </div>
              </div>
            </div>

            {/* Grand Final Presentation Card */}
            {grandFinalMatch && (
              <div className="p-6 sm:p-10 rounded-2xl bg-gradient-to-b from-[#1A0A0D] via-[#0A0A0A] to-[#0A0A0A] border border-amber-500/40 shadow-2xl flex flex-col items-center">
                <GrandFinalCard
                  match={grandFinalMatch}
                  onOpenScoreModal={isAdmin ? handleOpenScoreModal : undefined}
                  onPublishMatch={isAdmin ? (id) => publishWithNotice(publishMatch, id) : undefined}
                />
              </div>
            )}

            {/* Stage Step Navigation Footer */}
            {activeStageTab !== 'ALL' && (
              <div className="mt-8 flex justify-start">
                <button
                  type="button"
                  onClick={() => handleSelectStage('DOUBLE_ELIM')}
                  className="px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Double Elimination</span>
                </button>
              </div>
            )}
          </section>
        )}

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
              updateMatchSchedule(matchId, date, time);
            }}
          />
        )}
        {/* Floating Quick Stage Navigation Switcher */}
        {activeStageTab !== 'ALL' && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#0E0E0E]/95 backdrop-blur-md border border-white/10 rounded-full px-3 py-1.5 shadow-[0_10px_35px_rgba(0,0,0,0.85)] flex items-center gap-1.5 animate-in fade-in slide-in-from-bottom-3">
            {STAGES.map((stg) => {
              const isActive = activeStageTab === stg.id;
              return (
                <button
                  key={`float-stg-${stg.id}`}
                  type="button"
                  onClick={() => handleSelectStage(stg.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-[2px] text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer',
                    isActive
                      ? stg.id === 'GRAND_FINAL'
                        ? 'bg-amber-500 text-black shadow-[0_0_12px_rgba(245,158,11,0.5)]'
                        : 'bg-[#E63946] text-white shadow-[0_0_12px_rgba(230,57,70,0.5)]'
                      : 'text-[#A1A1AA] hover:text-white hover:bg-white/10'
                  )}
                  title={stg.title}
                >
                  <span className="w-4 h-4 rounded-full bg-black/30 flex items-center justify-center text-[9px] font-mono font-bold">
                    {stg.num}
                  </span>
                  <span className="hidden sm:inline">{stg.title}</span>
                </button>
              );
            })}
          </div>
        )}
      </PageContainer>
    </div>
  );
};
