import React from 'react';
import { CheckCircle2, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TOURNAMENT_TIMELINE, TournamentTimelineStage } from '@/lib/tournament';

export interface TournamentFormatTimelineProps {
  stages?: TournamentTimelineStage[];
  className?: string;
}

export const TournamentFormatTimeline: React.FC<TournamentFormatTimelineProps> = ({
  stages = TOURNAMENT_TIMELINE,
  className,
}) => {
  return (
    <div id="tournament-format-timeline" className={cn('w-full', className)}>
      {/* Desktop & Tablet: Horizontal Flow */}
      <div className="hidden lg:grid grid-cols-6 gap-3 relative">
        {stages.map((stage, idx) => {
          const isLast = idx === stages.length - 1;
          const isGrandFinal = stage.title === 'GRAND FINAL';
          const isCurrent = stage.status === 'IN_PROGRESS';
          const isDone = stage.status === 'COMPLETED';

          return (
            <div key={stage.id} className="relative flex flex-col">
              {/* Connector line between steps */}
              {!isLast && (
                <div
                  aria-hidden="true"
                  className="absolute top-7 left-1/2 w-full h-px bg-gradient-to-r from-[#E11D2E] to-white/10 z-0 pointer-events-none"
                />
              )}

              {/* Node Indicator */}
              <div className="relative z-10 flex items-center justify-center mb-4">
                <div
                  className={cn(
                    'w-10 h-10 rounded-xl flex items-center justify-center font-display text-xs font-bold transition-all duration-300',
                    isGrandFinal
                      ? 'bg-[#C1121F] text-white shadow-[0_0_20px_rgba(230,57,70,0.5)] border border-[#E63946]'
                      : isCurrent
                      ? 'bg-[#121212] border-2 border-[#E63946] text-[#E63946] shadow-[0_0_15px_rgba(230,57,70,0.3)]'
                      : 'bg-[#0B0B0B] border border-white/10 text-[#A1A1AA]'
                  )}
                >
                  {isGrandFinal ? (
                    <Trophy className="w-5 h-5 text-white" />
                  ) : (
                    <span>{stage.stepNumber}</span>
                  )}
                </div>
              </div>

              {/* Card */}
              <div
                className={cn(
                  'flex-1 flex flex-col justify-between p-4 rounded-xl border transition-all duration-200',
                  isGrandFinal
                    ? 'bg-gradient-to-b from-[#170608] to-[#0B0B0B] border-[#C1121F]/60 shadow-[0_4px_25px_rgba(193,18,31,0.2)]'
                    : isCurrent
                    ? 'bg-[#0E0E0E] border-[#C1121F]/50 shadow-[0_4px_20px_rgba(193,18,31,0.15)]'
                    : 'bg-[#0B0B0B] border-white/[0.07] hover:border-white/20'
                )}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                      {stage.phaseName}
                    </span>
                    {isDone && (
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold text-white/60 uppercase">
                        <CheckCircle2 className="w-3 h-3" />
                        DONE
                      </span>
                    )}
                    {isCurrent && (
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#E63946] uppercase">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#E63946] animate-pulse" />
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <h4 className="font-impact text-2xl text-white tracking-wide uppercase leading-[0.95]">
                    {stage.title}
                  </h4>
                  <p className="mt-2 text-[11px] text-[#A1A1AA] leading-relaxed">
                    {stage.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-white/[0.06] text-[10px] text-white/70 font-medium leading-tight">
                  {stage.details}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile & Small Tablet: Vertical Connected Timeline */}
      <div className="lg:hidden flex flex-col relative pl-6 border-l-2 border-[#C1121F]/30 space-y-4">
        {stages.map((stage) => {
          const isGrandFinal = stage.title === 'GRAND FINAL';
          const isCurrent = stage.status === 'IN_PROGRESS';
          const isDone = stage.status === 'COMPLETED';

          return (
            <div key={stage.id} className="relative group">
              {/* Timeline dot node */}
              <div
                className={cn(
                  'absolute -left-[31px] top-4 w-4 h-4 rounded-full border-2 transition-colors flex items-center justify-center',
                  isGrandFinal
                    ? 'bg-[#E63946] border-white shadow-[0_0_10px_#E63946]'
                    : isCurrent
                    ? 'bg-[#E63946] border-[#050505]'
                    : 'bg-[#121212] border-white/30'
                )}
              />

              {/* Stage Card */}
              <div
                className={cn(
                  'p-4 rounded-xl border transition-all',
                  isGrandFinal
                    ? 'bg-[#140507] border-[#C1121F]/60'
                    : isCurrent
                    ? 'bg-[#0E0E0E] border-[#C1121F]/50'
                    : 'bg-[#0B0B0B] border-white/[0.07]'
                )}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-[#E63946]">
                      {stage.stepNumber}
                    </span>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-[#A1A1AA]">
                      {stage.phaseName}
                    </span>
                  </div>
                  {isDone && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white/60 uppercase">
                      <CheckCircle2 className="w-3 h-3" />
                      DONE
                    </span>
                  )}
                  {isCurrent && (
                    <span className="text-[10px] font-bold text-[#E63946] uppercase flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E63946] animate-pulse" />
                      ACTIVE
                    </span>
                  )}
                </div>

                <h4 className="font-impact text-2xl uppercase text-white leading-none">
                  {stage.title}
                </h4>

                <p className="mt-1 text-xs text-[#A1A1AA] leading-relaxed">
                  {stage.description}
                </p>

                <div className="mt-3 pt-2.5 border-t border-white/[0.06] text-[11px] text-white/80">
                  {stage.details}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
