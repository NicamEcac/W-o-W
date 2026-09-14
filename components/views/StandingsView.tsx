/**
 * WHISPERS OF WAR — STANDINGS PAGE
 * Route: /standings
 * Professional table featuring 4 Groups (A, B, C, D), automatic standings calculation,
 * strict tie-breaker handling, and live qualification mapping for the Knockout Stage.
 */

import React, { useState } from 'react';
import { PageContainer, SectionTitle, GlassCard } from '@/components/ui';
import { useTournamentData } from '@/lib/tournament/store';
import { GroupStanding, KnockoutMatchPairing } from '@/types';
import {
  Trophy,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Swords,
  ChevronRight,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  Calendar,
  Clock,
  Layers,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export const StandingsView: React.FC = () => {
  const { standings, knockoutPairings, resetMatches } = useTournamentData();
  const [activeTab, setActiveTab] = useState<'ALL' | 'A' | 'B' | 'C' | 'D' | 'KNOCKOUT'>('ALL');
  const [showTieBreakDetails, setShowTieBreakDetails] = useState(false);

  const groups: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];

  return (
    <div className="w-full py-10 min-h-screen">
      <PageContainer>
        <SectionTitle
          badge="LEADERBOARD"
          title="TOURNAMENT STANDINGS & RANKINGS"
          subtitle="Official Group Stage standings derived strictly from verified match results. Top 2 squads from each group advance to the Knockout Stage."
        />

        {/* Scoring & Qualification Rules Summary Banner */}
        <div className="mb-8 p-4 rounded-xl bg-[#0E0E0E] border border-white/[0.08] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/30 font-bold uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5" />
              TOP 2 ADVANCE TO KNOCKOUTS
            </span>
            <span className="text-white/20 hidden sm:inline">•</span>
            <span className="text-[#A1A1AA]">
              <strong>2-0 Win:</strong> 3 PTS | <strong>2-1 Win:</strong> 2 PTS / 1 PT | <strong>Walkover:</strong> 2 PTS
            </span>
          </div>

          <div className="flex items-center gap-2">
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

        {/* Expandable Tie-Breaker Explanation */}
        {showTieBreakDetails && (
          <div className="mb-8 p-5 rounded-xl bg-[#0B0B0B] border border-[#C1121F]/30 flex flex-col gap-3 text-xs animate-in fade-in duration-200">
            <div className="flex items-center gap-2 text-white font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-[#E63946]" />
              <span>Official Whispers of War Tie-Breaker Protocol</span>
            </div>
            <p className="text-[#A1A1AA] leading-relaxed">
              If two or more teams finish with equal points in the Group Stage, ties are broken strictly in the following sequence:
            </p>
            <ol className="list-decimal list-inside space-y-1 text-white/90 font-medium">
              <li>
                <span className="font-bold text-white">Game Differential:</span> Total games won minus total games lost.
              </li>
              <li>
                <span className="font-bold text-white">Total Game Wins:</span> Total individual game maps won.
              </li>
              <li>
                <span className="font-bold text-white">Total Kills:</span> Cumulative in-game kills recorded across all group matches.
              </li>
              <li>
                <span className="font-bold text-white">Official Auditable Random Draw:</span> Deterministic auditable draw seed logged in the tournament record (Fastest match time is strictly NOT used).
              </li>
            </ol>
          </div>
        )}

        {/* Group Selector Navigation */}
        <div className="mb-8 flex items-center overflow-x-auto pb-1 gap-2 p-1.5 rounded-xl bg-[#0B0B0B] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setActiveTab('ALL')}
            className={cn(
              'px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap',
              activeTab === 'ALL'
                ? 'bg-[#C1121F] text-white shadow-[0_0_15px_rgba(193,18,31,0.5)]'
                : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]'
            )}
          >
            All Groups
          </button>
          {groups.map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setActiveTab(group)}
              className={cn(
                'px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap',
                activeTab === group
                  ? 'bg-[#C1121F] text-white shadow-[0_0_15px_rgba(193,18,31,0.5)]'
                  : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]'
              )}
            >
              Group {group}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setActiveTab('KNOCKOUT')}
            className={cn(
              'px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5',
              activeTab === 'KNOCKOUT'
                ? 'bg-[#C1121F] text-white shadow-[0_0_15px_rgba(193,18,31,0.5)]'
                : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]'
            )}
          >
            <Swords className="w-3.5 h-3.5 text-[#E63946]" />
            Knockout Stage (Quarterfinals)
          </button>
        </div>

        {/* Group Tables */}
        {activeTab !== 'KNOCKOUT' && (
          <div className="flex flex-col gap-10">
            {groups
              .filter((g) => activeTab === 'ALL' || activeTab === g)
              .map((group) => {
                const groupRows = standings[group] || [];
                return (
                  <div
                    key={group}
                    id={`standings-group-${group}`}
                    className="flex flex-col gap-4 rounded-2xl bg-[#0B0B0B] border border-white/[0.08] overflow-hidden shadow-[0_4px_30px_rgba(0,0,0,0.5)]"
                  >
                    {/* Group Header */}
                    <div className="flex items-center justify-between p-4 sm:p-5 bg-[#0E0E0E] border-b border-white/[0.06]">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[#C1121F]/20 border border-[#C1121F]/40 flex items-center justify-center font-display font-black text-sm text-[#E63946]">
                          {group}
                        </div>
                        <div>
                          <h3 className="font-display text-base font-black uppercase tracking-wider text-white">
                            GROUP {group} STANDINGS
                          </h3>
                          <span className="text-xs text-[#71717A]">
                            4 Squads • Single Round Robin (BO3)
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-500/40 hidden sm:inline-block">
                          Top 2 Qualify
                        </span>
                      </div>
                    </div>

                    {/* Table Container - Mobile Horizontally Scrollable without breaking layout */}
                    <div className="w-full overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[700px]">
                        <thead>
                          <tr className="border-b border-white/[0.06] bg-[#070707] text-[11px] font-black text-[#A1A1AA] uppercase tracking-wider">
                            <th className="py-3 px-4 w-16 text-center">Rank</th>
                            <th className="py-3 px-4">Team</th>
                            <th className="py-3 px-4 text-center w-20" title="Matches Played">
                              Played
                            </th>
                            <th className="py-3 px-4 text-center w-20 text-emerald-400" title="Matches Won">
                              Wins
                            </th>
                            <th className="py-3 px-4 text-center w-20 text-rose-400" title="Matches Lost">
                              Losses
                            </th>
                            <th className="py-3 px-4 text-center w-24" title="Individual Game Map Wins">
                              Game Wins
                            </th>
                            <th className="py-3 px-4 text-center w-24" title="Individual Game Map Losses">
                              Game Losses
                            </th>
                            <th className="py-3 px-4 text-center w-28 text-white" title="Game Differential (Wins - Losses)">
                              Game Diff
                            </th>
                            <th className="py-3 px-4 text-center w-20" title="Total In-game Kills">
                              Kills
                            </th>
                            <th className="py-3 px-4 text-center w-24 text-[#E63946] font-black" title="Total Standings Points">
                              Points
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.04] text-xs">
                          {groupRows.map((row) => {
                            const isFirst = row.rank === 1;
                            const isSecond = row.rank === 2;
                            const isAdvancing = row.isQualified;

                            return (
                              <tr
                                key={row.teamId}
                                className={cn(
                                  'transition-colors hover:bg-white/[0.02]',
                                  isAdvancing && 'bg-[#C1121F]/[0.02]'
                                )}
                              >
                                {/* Rank */}
                                <td className="py-4 px-4 text-center font-display font-black text-sm">
                                  <div className="flex items-center justify-center gap-1.5">
                                    <span
                                      className={cn(
                                        'w-6 h-6 rounded-md flex items-center justify-center text-xs',
                                        isFirst
                                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                          : isSecond
                                          ? 'bg-zinc-400/20 text-zinc-300 border border-zinc-400/40'
                                          : 'text-[#71717A]'
                                      )}
                                    >
                                      {row.rank}
                                    </span>
                                  </div>
                                </td>

                                {/* Team */}
                                <td className="py-4 px-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-[#141414] border border-white/[0.1] flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                                      {row.logoUrl ? (
                                        <img
                                          src={row.logoUrl}
                                          alt={row.teamName}
                                          referrerPolicy="no-referrer"
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        <span className="font-display font-black text-[10px] text-white">
                                          {row.initials || row.teamTag}
                                        </span>
                                      )}
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-display font-bold text-white text-sm">
                                          {row.teamName}
                                        </span>
                                        {isAdvancing && (
                                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-950/60 text-emerald-400 border border-emerald-500/30">
                                            {isFirst ? `${group}1 SEED` : `${group}2 SEED`}
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-2 text-[11px] text-[#71717A]">
                                        <span>[{row.teamTag}]</span>
                                        {row.tieBreakReason && (
                                          <span
                                            className="text-[10px] text-[#A1A1AA] italic truncate max-w-[200px]"
                                            title={`Tie broken by: ${row.tieBreakReason}`}
                                          >
                                            • {row.tieBreakReason}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                {/* Played */}
                                <td className="py-4 px-4 text-center font-bold text-white/90">
                                  {row.played}
                                </td>

                                {/* Wins */}
                                <td className="py-4 px-4 text-center font-bold text-emerald-400">
                                  {row.wins}
                                </td>

                                {/* Losses */}
                                <td className="py-4 px-4 text-center font-bold text-rose-400">
                                  {row.losses}
                                </td>

                                {/* Game Wins */}
                                <td className="py-4 px-4 text-center text-[#A1A1AA] font-mono">
                                  {row.gameWins}
                                </td>

                                {/* Game Losses */}
                                <td className="py-4 px-4 text-center text-[#A1A1AA] font-mono">
                                  {row.gameLosses}
                                </td>

                                {/* Game Differential */}
                                <td className="py-4 px-4 text-center font-mono font-bold">
                                  <span
                                    className={cn(
                                      'px-2 py-0.5 rounded',
                                      row.gameDifferential > 0
                                        ? 'text-emerald-400 bg-emerald-950/30'
                                        : row.gameDifferential < 0
                                        ? 'text-rose-400 bg-rose-950/30'
                                        : 'text-[#A1A1AA]'
                                    )}
                                  >
                                    {row.gameDifferential > 0 ? `+${row.gameDifferential}` : row.gameDifferential}
                                  </span>
                                </td>

                                {/* Total Kills */}
                                <td className="py-4 px-4 text-center font-mono font-bold text-[#D4D4D8]">
                                  {row.kills}
                                </td>

                                {/* Points */}
                                <td className="py-4 px-4 text-center font-display font-black text-base text-white">
                                  <span className="px-2.5 py-1 rounded-lg bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/30">
                                    {row.points}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Table Footer Qualification Legend */}
                    <div className="p-3 bg-[#080808] border-t border-white/[0.04] flex items-center justify-between text-[11px] text-[#71717A] px-5">
                      <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1.5 text-emerald-400">
                          <span className="w-2 h-2 rounded-full bg-emerald-400" />
                          Ranks 1 & 2: Advance to Knockout Stage
                        </span>
                        <span className="flex items-center gap-1.5 text-[#71717A]">
                          <span className="w-2 h-2 rounded-full bg-[#3F3F46]" />
                          Ranks 3 & 4: Eliminated
                        </span>
                      </div>

                      <span className="hidden sm:inline text-[#52525B]">
                        Live derived standings
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        {/* Knockout Stage Pairing Section (Specification Section 9: QF1: A1 vs B2, QF2: B1 vs A2, QF3: C1 vs D2, QF4: D1 vs C2) */}
        {(activeTab === 'ALL' || activeTab === 'KNOCKOUT') && (
          <div className="mt-12 flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-white/[0.08] gap-2">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#C1121F]/20 border border-[#C1121F]/40 flex items-center justify-center text-[#E63946]">
                  <Swords className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-black uppercase tracking-wider text-white">
                    KNOCKOUT STAGE — QUARTERFINAL PAIRINGS
                  </h3>
                  <span className="text-xs text-[#71717A]">
                    Official seeds mapped dynamically from Group Stage rankings (All matches BO3)
                  </span>
                </div>
              </div>

              <span className="text-[11px] font-bold text-[#E63946] uppercase px-2.5 py-1 rounded bg-[#C1121F]/15 border border-[#C1121F]/30">
                8 SQUADS QUALIFIED
              </span>
            </div>

            {/* Quarterfinal Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {knockoutPairings.map((pairing) => (
                <div
                  key={pairing.id}
                  className="p-5 rounded-xl bg-[#0B0B0B] border border-white/[0.08] flex flex-col justify-between hover:border-[#C1121F]/50 transition-all shadow-[0_4px_20px_rgba(0,0,0,0.5)]"
                >
                  {/* Pairing Header */}
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-xs font-black uppercase tracking-wider text-white">
                        {pairing.title}
                      </span>
                      <span className="text-[10px] font-bold text-[#A1A1AA] uppercase px-1.5 py-0.5 rounded bg-white/[0.04]">
                        {pairing.format}
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-[#E63946]">
                      {pairing.winnerAdvancementText}
                    </span>
                  </div>

                  {/* Seeded Teams Matchup */}
                  <div className="flex items-center justify-between py-3 gap-3">
                    {/* Team A (Seed 1) */}
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-[#18181B] border border-white/[0.1] flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                        {pairing.teamA?.logoUrl ? (
                          <img
                            src={pairing.teamA.logoUrl}
                            alt={pairing.teamA.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-display font-black text-xs text-white">
                            {pairing.teamA?.initials || 'TBD'}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-bold text-[#E63946] uppercase block">
                          {pairing.teamASeedText}
                        </span>
                        <h4 className="font-display text-sm font-bold text-white truncate">
                          {pairing.teamA ? pairing.teamA.name : 'Awaiting Seed'}
                        </h4>
                      </div>
                    </div>

                    {/* VS */}
                    <div className="w-8 h-8 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[10px] font-black text-[#71717A] uppercase shrink-0">
                      VS
                    </div>

                    {/* Team B (Seed 2) */}
                    <div className="flex items-center justify-end gap-3 flex-1 min-w-0 text-right">
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-bold text-[#A1A1AA] uppercase block">
                          {pairing.teamBSeedText}
                        </span>
                        <h4 className="font-display text-sm font-bold text-white truncate">
                          {pairing.teamB ? pairing.teamB.name : 'Awaiting Seed'}
                        </h4>
                      </div>
                      <div className="w-10 h-10 rounded-lg bg-[#18181B] border border-white/[0.1] flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                        {pairing.teamB?.logoUrl ? (
                          <img
                            src={pairing.teamB.logoUrl}
                            alt={pairing.teamB.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-display font-black text-xs text-white">
                            {pairing.teamB?.initials || 'TBD'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Date & Time footer */}
                  <div className="flex items-center justify-between pt-3 mt-2 border-t border-white/[0.06] text-xs text-[#71717A]">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-[#A1A1AA]" />
                      {pairing.scheduledDate}
                    </span>
                    <span className="flex items-center gap-1 font-medium text-white/80">
                      <Clock className="w-3 h-3 text-[#E63946]" />
                      {pairing.scheduledTime}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </PageContainer>
    </div>
  );
};
