import React from 'react';
import { Calendar, Clock, ChevronRight, Swords, Radio } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PREVIEW_MATCHES, PreviewMatch } from '@/lib/tournament';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SecondaryButton } from '@/components/ui/SecondaryButton';

export interface UpcomingMatchesPreviewProps {
  matches?: PreviewMatch[];
  onViewAllMatches?: () => void;
  className?: string;
}

export const UpcomingMatchesPreview: React.FC<UpcomingMatchesPreviewProps> = ({
  matches = PREVIEW_MATCHES,
  onViewAllMatches,
  className,
}) => {
  return (
    <div id="upcoming-matches-preview" className={cn('w-full flex flex-col gap-6', className)}>
      {/* Matches Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {matches.map((match) => {
          const isLive = match.status === 'LIVE';

          return (
            <div
              key={match.id}
              id={`match-card-${match.id}`}
              className={cn(
                'group relative flex flex-col justify-between p-5 rounded-xl bg-[#0B0B0B] border transition-all duration-200 hover:-translate-y-1',
                isLive
                  ? 'border-[#E63946] shadow-[0_0_25px_rgba(230,57,70,0.25)]'
                  : 'border-white/[0.08] hover:border-[#C1121F]/50 shadow-[0_4px_20px_rgba(0,0,0,0.4)]'
              )}
            >
              {/* Card Header: Match Number & Status */}
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <span className="font-display text-xs font-black uppercase tracking-wider text-white">
                    {match.matchNumber}
                  </span>
                  <span className="text-[10px] uppercase font-semibold text-[#A1A1AA] px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">
                    {match.format}
                  </span>
                </div>

                {isLive ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#E63946]/20 border border-[#E63946]/40 text-[10px] font-bold text-[#E63946] uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E63946] animate-ping" />
                    LIVE
                  </span>
                ) : (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                    {match.status}
                  </span>
                )}
              </div>

              {/* Stage Subtitle */}
              <p className="text-[10px] uppercase tracking-wider font-semibold text-[#A1A1AA] mb-4">
                {match.stage}
              </p>

              {/* Teams Matchup Block */}
              <div className="flex items-center justify-between gap-3 my-2">
                {/* Team A */}
                <div className="flex-1 flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-xl bg-[#121212] border border-white/10 group-hover:border-[#C1121F]/40 flex items-center justify-center mb-2 shadow-inner transition-colors">
                    <span className="font-display font-black text-sm text-white tracking-wider">
                      {match.teamA.initials}
                    </span>
                  </div>
                  <h5 className="font-bold text-xs sm:text-sm text-white line-clamp-1 leading-tight">
                    {match.teamA.name}
                  </h5>
                  <span className="text-[10px] font-mono text-[#A1A1AA] uppercase mt-0.5">
                    [{match.teamA.tag}]
                  </span>
                </div>

                {/* VS Badge */}
                <div className="flex flex-col items-center justify-center px-2">
                  <div className="w-8 h-8 rounded-full bg-[#160608] border border-[#C1121F]/40 flex items-center justify-center text-[#E63946] shadow-[0_0_12px_rgba(230,57,70,0.2)]">
                    <span className="font-display font-extrabold text-[11px]">VS</span>
                  </div>
                </div>

                {/* Team B */}
                <div className="flex-1 flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-xl bg-[#121212] border border-white/10 group-hover:border-[#C1121F]/40 flex items-center justify-center mb-2 shadow-inner transition-colors">
                    <span className="font-display font-black text-sm text-white tracking-wider">
                      {match.teamB.initials}
                    </span>
                  </div>
                  <h5 className="font-bold text-xs sm:text-sm text-white line-clamp-1 leading-tight">
                    {match.teamB.name}
                  </h5>
                  <span className="text-[10px] font-mono text-[#A1A1AA] uppercase mt-0.5">
                    [{match.teamB.tag}]
                  </span>
                </div>
              </div>

              {/* Match Timing Footer */}
              <div className="mt-5 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-[#A1A1AA]">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#C1121F]" />
                  <span>{match.date}</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium text-white/80">
                  <Clock className="w-3.5 h-3.5 text-[#E63946]" />
                  <span>{match.time}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Action & Sync Notice */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-[#080808] border border-white/[0.05]">
        <div className="flex items-center gap-2.5 text-xs text-[#A1A1AA]">
          <span className="w-2 h-2 rounded-full bg-[#E63946]" />
          <span>
            Scheduled matches are subject to tournament administration and live referee verification.
          </span>
        </div>

        {onViewAllMatches && (
          <SecondaryButton
            size="sm"
            onClick={onViewAllMatches}
            rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
          >
            VIEW ALL MATCHES
          </SecondaryButton>
        )}
      </div>
    </div>
  );
};
