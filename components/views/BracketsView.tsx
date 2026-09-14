/**
 * WHISPERS OF WAR — BRACKETS VIEW (Part 5)
 * Features the Official Double Elimination Bracket for the Final Four squads:
 * - Upper Bracket
 * - Lower Bracket with loser progression
 * - Grand Final Championship Match
 * - Real-time referee score entry and progression calculations
 * - Optional tab to view the 8-Team Playoff Seeding Matrix
 */

import React, { useState } from 'react';
import { PageContainer, SectionTitle } from '@/components/ui';
import { DoubleEliminationBracket } from '@/components/brackets';
import { useTournamentData } from '@/lib/tournament/store';
import { Swords, Trophy, ShieldCheck, GitBranch, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';

export const BracketsView: React.FC = () => {
  const { knockoutPairings } = useTournamentData();
  const [activeTab, setActiveTab] = useState<'DOUBLE_ELIM' | 'SEED_MATRIX'>('DOUBLE_ELIM');

  return (
    <div className="w-full py-10 min-h-screen">
      <PageContainer>
        <SectionTitle
          badge="CHAMPIONSHIP BRACKET SYSTEM"
          title="DOUBLE ELIMINATION PLAYOFFS"
          subtitle="The tournament climax: Upper Bracket, Lower Bracket, and Grand Final. All matches are Best-of-3 (BO3) with automatic bracket progression."
        />

        {/* Bracket Format Selector Tabs */}
        <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center rounded-xl bg-[#0E0E0E] border border-white/[0.08] p-1.5 gap-1 shadow-md">
            <button
              type="button"
              onClick={() => setActiveTab('DOUBLE_ELIM')}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all',
                activeTab === 'DOUBLE_ELIM'
                  ? 'bg-[#C1121F] text-white shadow-[0_0_15px_rgba(193,18,31,0.4)]'
                  : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]'
              )}
            >
              <GitBranch className="w-4 h-4" />
              <span>Double Elimination Bracket</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/20 text-white font-black">
                PART 5
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('SEED_MATRIX')}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all',
                activeTab === 'SEED_MATRIX'
                  ? 'bg-[#C1121F] text-white shadow-[0_0_15px_rgba(193,18,31,0.4)]'
                  : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]'
              )}
            >
              <Layers className="w-4 h-4" />
              <span>Group Seed Pairings (8 Teams)</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
            <span className="w-2 h-2 rounded-full bg-[#E63946] animate-pulse" />
            <span className="font-mono text-white/90 font-bold">Timezone: Asia/Colombo</span>
          </div>
        </div>

        {activeTab === 'DOUBLE_ELIM' ? (
          /* Main Part 5 Double Elimination Bracket Component */
          <DoubleEliminationBracket />
        ) : (
          /* Playoff Seed Matchup Matrix (Preserved from earlier parts) */
          <div className="flex flex-col gap-6">
            <div className="p-4 rounded-xl bg-[#0E0E0E] border border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-[#E63946] shrink-0" />
                <div className="text-xs">
                  <span className="font-bold text-white uppercase block">
                    Official Seed Matchup Matrix
                  </span>
                  <span className="text-[#A1A1AA]">
                    Quarterfinal 1: Group A #1 vs Group B #2 • Quarterfinal 2: Group B #1 vs Group A #2 • Quarterfinal 3: Group C #1 vs Group D #2 • Quarterfinal 4: Group D #1 vs Group C #2
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-bold text-[#E63946] px-2.5 py-1 rounded bg-[#C1121F]/15 border border-[#C1121F]/30 uppercase shrink-0">
                ALL MATCHES BO3
              </span>
            </div>

            <div className="w-full overflow-x-auto pb-6">
              <div className="min-w-[840px] grid grid-cols-3 gap-8 items-center">
                {/* Column 1: Quarterfinals */}
                <div className="flex flex-col gap-6">
                  <div className="flex items-center gap-2 pb-2 border-b border-white/[0.08]">
                    <Swords className="w-4 h-4 text-[#E63946]" />
                    <span className="font-display text-xs font-black uppercase tracking-wider text-white">
                      QUARTERFINALS (BO3)
                    </span>
                  </div>

                  {knockoutPairings.map((qf) => (
                    <div
                      key={qf.id}
                      className="rounded-xl bg-[#0B0B0B] border border-white/[0.08] p-4 flex flex-col gap-2.5 shadow-md hover:border-[#C1121F]/50 transition-all"
                    >
                      <div className="flex items-center justify-between text-[10px] text-[#71717A] border-b border-white/[0.04] pb-2">
                        <span className="font-bold text-white uppercase">{qf.title}</span>
                        <span className="text-[#E63946] font-semibold">{qf.scheduledDate}</span>
                      </div>

                      <div className="flex items-center justify-between py-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] font-bold text-[#E63946] px-1.5 py-0.5 rounded bg-[#C1121F]/10 border border-[#C1121F]/20">
                            {qf.teamASeedText}
                          </span>
                          <span className="font-display text-xs font-bold text-white truncate">
                            {qf.teamA?.name || 'Awaiting Seed'}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#71717A]">-</span>
                      </div>

                      <div className="flex items-center justify-between py-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] font-bold text-[#A1A1AA] px-1.5 py-0.5 rounded bg-white/[0.05]">
                            {qf.teamBSeedText}
                          </span>
                          <span className="font-display text-xs font-bold text-white truncate">
                            {qf.teamB?.name || 'Awaiting Seed'}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#71717A]">-</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Column 2: Semifinals */}
                <div className="flex flex-col gap-24">
                  <div className="flex items-center gap-2 pb-2 border-b border-white/[0.08]">
                    <Swords className="w-4 h-4 text-[#E63946]" />
                    <span className="font-display text-xs font-black uppercase tracking-wider text-white">
                      SEMIFINALS (BO3)
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#0B0B0B] border border-white/[0.08] p-4 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between text-[10px] text-[#71717A] border-b border-white/[0.04] pb-2">
                      <span className="font-bold text-white uppercase">SEMIFINAL 1</span>
                      <span className="text-[#E63946] font-semibold">OCT 01</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="font-display text-xs font-bold text-white/70">
                        Winner of QF 1
                      </span>
                      <span className="font-mono text-xs font-bold text-[#71717A]">-</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="font-display text-xs font-bold text-white/70">
                        Winner of QF 2
                      </span>
                      <span className="font-mono text-xs font-bold text-[#71717A]">-</span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#0B0B0B] border border-white/[0.08] p-4 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between text-[10px] text-[#71717A] border-b border-white/[0.04] pb-2">
                      <span className="font-bold text-white uppercase">SEMIFINAL 2</span>
                      <span className="text-[#E63946] font-semibold">OCT 01</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="font-display text-xs font-bold text-white/70">
                        Winner of QF 3
                      </span>
                      <span className="font-mono text-xs font-bold text-[#71717A]">-</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="font-display text-xs font-bold text-white/70">
                        Winner of QF 4
                      </span>
                      <span className="font-mono text-xs font-bold text-[#71717A]">-</span>
                    </div>
                  </div>
                </div>

                {/* Column 3: Championship */}
                <div className="flex flex-col gap-6">
                  <div className="flex items-center gap-2 pb-2 border-b border-white/[0.08]">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span className="font-display text-xs font-black uppercase tracking-wider text-amber-400">
                      GRAND FINALS (BO3)
                    </span>
                  </div>

                  <div className="rounded-2xl bg-gradient-to-b from-[#180d0f] to-[#0A0A0A] border border-[#C1121F]/40 p-6 flex flex-col gap-4 shadow-xl">
                    <div className="flex items-center justify-between text-xs border-b border-white/[0.08] pb-3">
                      <div className="flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-amber-400" />
                        <span className="font-display font-black text-white uppercase">
                          CHAMPIONSHIP MATCH
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold text-[10px] uppercase">
                        OCT 02 • 19:00
                      </span>
                    </div>

                    <div className="flex items-center justify-between py-2">
                      <span className="font-display text-sm font-bold text-white">
                        Winner of Semifinal 1
                      </span>
                      <span className="font-mono text-sm font-black text-white/60">-</span>
                    </div>

                    <div className="flex items-center justify-between py-2">
                      <span className="font-display text-sm font-bold text-white">
                        Winner of Semifinal 2
                      </span>
                      <span className="font-mono text-sm font-black text-white/60">-</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </PageContainer>
    </div>
  );
};
