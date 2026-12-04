import React from 'react';
import { GitFork, Trophy, ChevronRight, Crown, ShieldAlert, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SecondaryButton } from '@/components/ui/SecondaryButton';
import { useDoubleEliminationBracket } from '@/lib/tournament/bracketStore';

export interface BracketPreviewProps {
  onViewAllBrackets?: () => void;
  className?: string;
}

export const BracketPreview: React.FC<BracketPreviewProps> = ({
  onViewAllBrackets,
  className,
}) => {
  const { bracket } = useDoubleEliminationBracket();
  const m1 = bracket.allMatches['UB-M1'];
  const m2 = bracket.allMatches['UB-M2'];
  const m3 = bracket.allMatches['UB-M3'];
  const m6 = bracket.allMatches['GF-M6'];

  const getScoreNum = (val: any) => {
    if (typeof val === 'number') return val;
    if (typeof val === 'object' && val !== null) {
      return typeof val.scoreA === 'number' ? val.scoreA : typeof val.scoreB === 'number' ? val.scoreB : 0;
    }
    return Number(val) || 0;
  };

  return (
    <div id="bracket-preview" className={cn('w-full flex flex-col gap-4', className)}>
      {/* Visual Bracket Preview Card */}
      <div className="w-full rounded-2xl bg-[#0B0B0B] border border-white/[0.08] p-5 sm:p-7 relative overflow-hidden shadow-[0_10px_35px_rgba(0,0,0,0.5)]">
        {/* Subtle Ambient Glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#C1121F]/10 rounded-full blur-3xl pointer-events-none" />

        {/* Card Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 mb-5 border-b border-white/[0.06] gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <GitFork className="w-4 h-4 text-[#E63946]" />
              <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#A1A1AA]">
                PLAYOFF ARCHITECTURE
              </span>
            </div>
            <h4 className="text-xl sm:text-2xl font-bold font-display uppercase tracking-wide text-white">
              DOUBLE ELIMINATION PLAYOFFS
            </h4>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-[2px] bg-[#C1121F]/20 border border-[#E63946]/30 text-[#E63946] text-xs font-bold uppercase tracking-wider">
              FINAL FOUR DOUBLE ELIMINATION (BO3)
            </span>
          </div>
        </div>

        {/* TOP TEAM CAN CHOOSE RULE BANNER */}
        <div className="mb-5 p-3.5 sm:p-4 rounded-xl bg-gradient-to-r from-[#1E080B] via-[#120B0C] to-[#0A0A0A] border border-[#E63946]/40 flex items-start sm:items-center gap-3.5 shadow-md">
          <div className="w-9 h-9 rounded-xl bg-[#C1121F]/25 border border-[#E63946]/50 flex items-center justify-center text-[#E63946] shrink-0 shadow-[0_0_10px_rgba(230,57,70,0.3)]">
            <Crown className="w-4 h-4 text-[#E63946]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-mono font-black text-[#E63946] uppercase tracking-wider">
                OFFICIAL TOURNAMENT RULE
              </span>
              <span className="px-2 py-0.5 rounded bg-[#C1121F]/20 text-[#E63946] text-[10px] font-black uppercase tracking-wide border border-[#E63946]/30">
                TOP TEAM CHOOSES OPPONENT
              </span>
            </div>
            <p className="text-xs sm:text-sm text-white font-bold mt-0.5">
              The #1 overall points squad chooses their opening Upper Bracket playoff opponent before UB-01 begins.
            </p>
            <p className="text-[11px] text-[#A1A1AA] mt-0.5">
              Highest overall points leader earns strategic matchup selection rights for the Double Elimination bracket.
            </p>
          </div>
        </div>

        {/* Small Bracket Visualization Flow */}
        <div className="overflow-x-auto pb-4">
          <div className="min-w-[650px] flex items-center justify-between gap-6 py-2">
            {/* Column 1: Upper Bracket UB-01 & UB-02 */}
            <div className="flex-1 flex flex-col gap-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA] text-center pb-1 border-b border-white/[0.06]">
                UPPER BRACKET — UB-01 & UB-02 (BO3)
              </span>

              {/* Match 1 */}
              <div className="p-3 rounded-lg bg-[#121212] border border-white/[0.06] flex flex-col gap-1.5 shadow-sm">
                <div className="flex items-center justify-between text-xs py-1 px-2 rounded bg-white/[0.02]">
                  <span className="text-white/90 font-medium truncate pr-2">{m1?.teamA.name || 'Top Seed (Choice)'}</span>
                  <span className="font-mono text-[#A1A1AA] text-[11px]">{m1?.status === 'COMPLETED' ? getScoreNum(m1.scoreA) : '-'}</span>
                </div>
                <div className="flex items-center justify-between text-xs py-1 px-2 rounded bg-white/[0.02]">
                  <span className="text-white/60 font-medium truncate pr-2">{m1?.teamB.name || 'Chosen Opponent'}</span>
                  <span className="font-mono text-[#A1A1AA] text-[11px]">{m1?.status === 'COMPLETED' ? getScoreNum(m1.scoreB) : '-'}</span>
                </div>
              </div>

              {/* Match 2 */}
              <div className="p-3 rounded-lg bg-[#121212] border border-white/[0.06] flex flex-col gap-1.5 shadow-sm">
                <div className="flex items-center justify-between text-xs py-1 px-2 rounded bg-white/[0.02]">
                  <span className="text-white/90 font-medium truncate pr-2">{m2?.teamA.name || 'Contender Seed 2'}</span>
                  <span className="font-mono text-[#A1A1AA] text-[11px]">{m2?.status === 'COMPLETED' ? getScoreNum(m2.scoreA) : '-'}</span>
                </div>
                <div className="flex items-center justify-between text-xs py-1 px-2 rounded bg-white/[0.02]">
                  <span className="text-white/60 font-medium truncate pr-2">{m2?.teamB.name || 'Contender Seed 3'}</span>
                  <span className="font-mono text-[#A1A1AA] text-[11px]">{m2?.status === 'COMPLETED' ? getScoreNum(m2.scoreB) : '-'}</span>
                </div>
              </div>
            </div>

            {/* Visual Divider / Connector */}
            <div className="flex flex-col items-center justify-center text-[#C1121F]/60">
              <div className="w-8 h-[2px] bg-[#C1121F]/50" />
            </div>

            {/* Column 2: Upper Finals */}
            <div className="flex-1 flex flex-col gap-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA] text-center pb-1 border-b border-white/[0.06]">
                UPPER FINAL (BO3)
              </span>

              <div className="p-3.5 rounded-lg bg-[#140608] border border-[#C1121F]/40 flex flex-col gap-2 my-auto shadow-md">
                <div className="flex items-center justify-between text-xs py-1 px-2 rounded bg-black/40">
                  <span className="text-white font-medium truncate pr-2">{m3?.teamA.name || 'Winner UB-01'}</span>
                  <span className="font-mono text-[#E63946] text-[11px]">{m3?.status === 'COMPLETED' ? getScoreNum(m3.scoreA) : '-'}</span>
                </div>
                <div className="flex items-center justify-between text-xs py-1 px-2 rounded bg-black/40">
                  <span className="text-white font-medium truncate pr-2">{m3?.teamB.name || 'Winner UB-02'}</span>
                  <span className="font-mono text-[#E63946] text-[11px]">{m3?.status === 'COMPLETED' ? getScoreNum(m3.scoreB) : '-'}</span>
                </div>
              </div>

              <div className="p-2 rounded bg-white/[0.03] text-center text-[10px] text-[#A1A1AA]">
                Losers drop to Lower Bracket
              </div>
            </div>

            {/* Visual Divider / Connector */}
            <div className="flex flex-col items-center justify-center text-[#C1121F]/60">
              <div className="w-8 h-[2px] bg-[#C1121F]/50" />
            </div>

            {/* Column 3: Grand Final */}
            <div className="flex-1 flex flex-col gap-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#E63946] text-center pb-1 border-b border-[#E63946]/40 flex items-center justify-center gap-1">
                <Trophy className="w-3.5 h-3.5" />
                GRAND FINAL (BO5)
              </span>

              <div className="p-4 rounded-xl bg-gradient-to-b from-[#1E060A] to-[#100405] border border-[#E63946] flex flex-col gap-2.5 my-auto shadow-[0_0_20px_rgba(230,57,70,0.25)]">
                <div className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded bg-black/50 border border-white/10">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E63946] shrink-0" />
                    <span className="text-white font-bold truncate">{m6?.teamA.name || 'Upper Bracket Winner'}</span>
                  </div>
                  <span className="font-mono text-white text-xs font-black shrink-0">{m6?.status === 'COMPLETED' ? getScoreNum(m6.scoreA) : '-'}</span>
                </div>
                <div className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded bg-black/50 border border-white/10">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                    <span className="text-white/80 font-bold truncate">{m6?.teamB.name || 'Lower Bracket Winner'}</span>
                  </div>
                  <span className="font-mono text-white text-xs font-black shrink-0">{m6?.status === 'COMPLETED' ? getScoreNum(m6.scoreB) : '-'}</span>
                </div>
                <div className="mt-1 text-center">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#E63946]">
                    {bracket.champion ? `CHAMPION: ${bracket.champion.name}` : 'CHAMPIONSHIP TROPHY'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Helper text & Button */}
        <div className="mt-4 pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-[#A1A1AA] text-center sm:text-left">
            Interactive Double Elimination Playoff bracket with Upper Bracket, Lower Bracket, and Grand Final progression.
          </p>

          {onViewAllBrackets && (
            <SecondaryButton
              size="sm"
              onClick={onViewAllBrackets}
              rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
            >
              EXPLORE FULL BRACKET
            </SecondaryButton>
          )}
        </div>
      </div>
    </div>
  );
};
