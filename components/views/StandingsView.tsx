/**
 * WHISPERS OF WAR — OFFICIAL STANDINGS PAGE (Extension Patch 12 Refactor)
 * Route: /standings
 * Single overall tournament table with all 16 teams.
 * Columns: Rank, Team, Matches Played, Wins, Losses, Total Kills, Points.
 * Automatically sorted. Does not separate by groups.
 * Eliminated teams appear with lower opacity, while active teams remain fully highlighted.
 */

import React, { useState } from 'react';
import { PageContainer, SectionTitle } from '@/components/ui';
import { useTournamentData } from '@/lib/tournament/store';
import { useAdminStore } from '@/lib/admin/adminStore';
import { ResolveTieModal, EditStandingsModal } from '@/components/tournament';
import {
  Trophy,
  ShieldCheck,
  Crown,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Swords,
  Coins,
  AlertTriangle,
  Info,
  Sliders,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export const StandingsView: React.FC = () => {
  const { overallStandings, resetMatches } = useTournamentData();
  const { role } = useAdminStore();
  const isAdmin = Boolean(role === 'SUPER_ADMIN' || role === 'MATCH_ADMIN');
  const [showTieBreakDetails, setShowTieBreakDetails] = useState(false);
  const [isResolveTieModalOpen, setIsResolveTieModalOpen] = useState(false);
  const [isEditStandingsModalOpen, setIsEditStandingsModalOpen] = useState(false);

  const hasChampion = overallStandings.some((t) => t.finalPlace === 1);
  const activeTeamsCount = overallStandings.filter((t) => !t.isEliminated).length;
  const eliminatedTeamsCount = overallStandings.filter((t) => t.isEliminated).length;

  return (
    <div className="w-full py-10 min-h-screen">
      <PageContainer>
        <SectionTitle
          badge="GLOBAL LEADERBOARD"
          title="OVERALL TOURNAMENT STANDINGS"
          subtitle="Unified 16-team leaderboard. Real-time statistics across all tournament fixtures with automatic qualification and active contender tracking."
        />

        {/* Scoring & Rules Summary Banner */}
        <div className="mb-8 p-4 sm:p-5 rounded-2xl bg-[#0E0E0E] border border-white/[0.08] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs">
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-[2px] bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/30 font-bold uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5" />
              16-TEAM OVERALL STANDINGS
            </span>
            <span className="text-white/20 hidden sm:inline">•</span>
            <span className="text-[#A1A1AA]">
              <strong>BO3:</strong> 2-0 (3 PTS), 2-1 (2 PTS / 1 PT), Walkover (2 PTS) • <strong>BO1:</strong> Winner (1 PT) • <strong>Grand Final:</strong> Winner (3 PTS)
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setIsEditStandingsModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-xs text-amber-300 font-bold transition-all shadow-[0_0_12px_rgba(245,158,11,0.2)]"
                  title="Super Admin: Manually adjust points, kills, or match stats"
                >
                  <Sliders className="w-3.5 h-3.5 text-amber-400" />
                  <span>Edit Points Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsResolveTieModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C1121F]/20 hover:bg-[#C1121F]/30 border border-[#E63946]/40 text-xs text-white font-bold transition-all shadow-[0_0_12px_rgba(230,57,70,0.25)]"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span>Resolve Tie</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setShowTieBreakDetails(!showTieBreakDetails)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-[#A1A1AA] hover:text-white transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#E63946]" />
              <span>Tie-Breaker Rules</span>
            </button>
          </div>
        </div>

        {/* Expandable Official Tie-Breaker Protocol */}
        {showTieBreakDetails && (
          <div className="mb-8 p-5 rounded-2xl bg-[#0B0B0B] border border-[#C1121F]/30 flex flex-col gap-3 text-xs animate-in fade-in duration-200">
            <div className="flex items-center gap-2 text-white font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-[#E63946]" />
              <span>Official Whispers of War Tie Break Procedure</span>
            </div>
            <p className="text-[#A1A1AA] leading-relaxed">
              If two or more teams finish with identical points and qualification/seeding cannot be decided:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <div className="p-3.5 rounded-xl bg-[#141414] border border-white/[0.06] space-y-1.5">
                <span className="font-bold text-[#E63946] uppercase flex items-center gap-1.5">
                  <Swords className="w-3.5 h-3.5" />
                  Option 1 — Sudden Death Match (Preferred)
                </span>
                <p className="text-[#A1A1AA] text-[11px] leading-relaxed">
                  A single BO1 tiebreaker match is played. The winner advances or receives the higher seed. Marked as TIEBREAKER — does not award tournament points, kills, or alter statistics.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#141414] border border-white/[0.06] space-y-1.5">
                <span className="font-bold text-amber-400 uppercase flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5" />
                  Option 2 — Coin Toss (Mutual Team Agreement)
                </span>
                <p className="text-[#A1A1AA] text-[11px] leading-relaxed">
                  If both team captains request and agree, the Super Admin resolves the tie via a verified coin toss. Recorded in audit log as &quot;Resolved by Coin Toss&quot; without awarding points or kills.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Contender Status Overview Pill */}
        <div className="mb-6 flex items-center justify-between text-xs px-2 text-[#71717A]">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
              <span className="text-white font-bold">{hasChampion ? 'Tournament finished' : `${activeTeamsCount} Active Teams`}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#52525B]" />
              <span>{eliminatedTeamsCount} Eliminated</span>
            </div>
          </div>
          <span className="text-[11px] text-[#A1A1AA] hidden sm:inline">
            Counts every stage, from the groups to the Grand Final
          </span>
        </div>

        {/* Single Overall Standings Table for All 16 Teams */}
        <div className="relative bg-[#080808] border border-white/[0.08] border-t-2 border-t-[#E11D2E] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#111111] border-b border-white/[0.06] text-[10px] font-mono uppercase text-[#71717A]">
                  <th className="py-3.5 px-4 w-12 text-center">Rank</th>
                  <th className="py-3.5 px-4 min-w-[200px]">Team</th>
                  <th className="py-3.5 px-3 text-center w-28">Matches Played</th>
                  <th className="py-3.5 px-3 text-center w-20">Wins</th>
                  <th className="py-3.5 px-3 text-center w-20">Losses</th>
                  <th className="py-3.5 px-3 text-center w-24">Total Kills</th>
                  <th className="py-3.5 px-4 text-right w-24">Points</th>
                  <th className="py-3.5 px-4 text-center w-36">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {overallStandings.length > 0 ? (
                  overallStandings.map((team, idx) => {
                    const isChampion = team.finalPlace === 1;
                    // Highlighted row: the top seed during the finals, then the champion
                    const isTopSeed = hasChampion ? isChampion : team.isTopSeed && !team.isEliminated;
                    // The final four stay fully visible after they are knocked out
                    const isEliminated = team.isEliminated && !team.finalPlace;

                    return (
                      <tr
                        key={`overall-row-${team.teamId}-${idx}`}
                        className={cn(
                          'transition-all duration-200',
                          // Eliminated teams appear with lower opacity (Rule 3)
                          isEliminated
                            ? 'opacity-40 grayscale-[40%] bg-black/40 hover:opacity-75 hover:grayscale-0'
                            : isTopSeed
                            ? 'bg-gradient-to-r from-[#E11D2E]/25 via-[#E11D2E]/8 to-transparent font-bold border-l-4 border-l-[#E11D2E]'
                            : 'hover:bg-white/[0.02] border-l-4 border-l-transparent text-white'
                        )}
                      >
                        {/* Rank */}
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={cn(
                              'inline-flex items-center justify-center w-9 h-8 font-impact text-lg leading-none clip-slant-sm',
                              isTopSeed
                                ? 'bg-[#E11D2E] text-white'
                                : idx < 4 && !isEliminated
                                ? 'bg-white text-black'
                                : 'bg-white/5 text-[#71717A]'
                            )}
                          >
                            {team.rank}
                          </span>
                        </td>

                        {/* Team Name, Tag & Logo */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-[#111] border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                              {team.logoUrl ? (
                                <img
                                  src={team.logoUrl}
                                  alt={team.teamName}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="font-display font-bold text-xs text-white/80">
                                  {team.initials || team.teamTag}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className={cn(
                                    'font-tech font-bold uppercase tracking-wide text-[13px] truncate leading-tight',
                                    isEliminated ? 'text-[#A1A1AA]' : 'text-white'
                                  )}
                                >
                                  {team.teamName}
                                </span>
                                {isTopSeed && (
                                  <span className="px-2 py-0.5 rounded-[2px] bg-[#E63946] text-white font-mono text-[9px] font-black uppercase flex items-center gap-1 shadow-[0_0_8px_rgba(230,57,70,0.8)]">
                                    <Crown className="w-2.5 h-2.5" />
                                    {isChampion ? 'CHAMPION' : 'TOP SEED'}
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-[#71717A] uppercase font-mono block">
                                [{team.teamTag}] {team.group ? `• Group ${team.group}` : ''}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Matches Played */}
                        <td className="py-3.5 px-3 text-center font-mono font-medium text-white/80">
                          {team.matchesPlayed}
                        </td>

                        {/* Wins */}
                        <td className="py-3.5 px-3 text-center font-mono font-bold text-emerald-400">
                          {team.wins}
                        </td>

                        {/* Losses */}
                        <td className="py-3.5 px-3 text-center font-mono font-bold text-rose-400">
                          {team.losses}
                        </td>

                        {/* Total Kills */}
                        <td className="py-3.5 px-3 text-center font-mono font-bold text-amber-400">
                          {team.totalKills}
                        </td>

                        {/* Points */}
                        <td className="py-3.5 px-4 text-right font-mono font-black text-sm text-white">
                          <span className={cn(isTopSeed ? 'text-[#E63946] text-base' : '')}>
                            {team.points}
                          </span>
                        </td>

                        {/* Status (Active vs Eliminated) */}
                        <td className="py-3.5 px-4 text-center">
                          {team.finalPlace ? (
                            <span
                              className={cn(
                                'px-2.5 py-0.5 rounded-[2px] border text-[10px] font-mono font-bold uppercase whitespace-nowrap',
                                isChampion
                                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                                  : 'bg-white/[0.06] text-white border-white/20'
                              )}
                            >
                              {isChampion ? 'Champion' : team.eliminationStage}
                            </span>
                          ) : isEliminated ? (
                            <span className="px-2.5 py-0.5 rounded-[2px] bg-white/[0.04] text-[#71717A] border border-white/[0.06] text-[10px] font-mono font-bold uppercase">
                              {team.eliminationStage ? `Out (${team.eliminationStage})` : 'Eliminated'}
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-[2px] bg-emerald-950/40 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold uppercase">
                              Active
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-[#71717A]">
                      No teams registered yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Superadmin Tie Break Resolution Modal */}
        <ResolveTieModal
          isOpen={isResolveTieModalOpen}
          onClose={() => setIsResolveTieModalOpen(false)}
        />

        {/* Superadmin Points & Standings Manual Override Modal */}
        <EditStandingsModal
          isOpen={isEditStandingsModalOpen}
          onClose={() => setIsEditStandingsModalOpen(false)}
        />
      </PageContainer>
    </div>
  );
};
