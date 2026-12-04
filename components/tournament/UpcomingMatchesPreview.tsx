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
  matches = [],
  onViewAllMatches,
  className,
}) => {
  if (!matches || matches.length === 0) {
    return (
      <div id="upcoming-matches-preview" className={cn('w-full p-8 rounded-2xl bg-[#0B0B0B] border border-white/[0.08] text-center flex flex-col items-center justify-center gap-3', className)}>
        <Swords className="w-8 h-8 text-[#E63946] opacity-75 mb-1" />
        <h4 className="font-display text-base font-bold text-white uppercase tracking-wider">
          Official Match Schedule Pending
        </h4>
        <p className="text-xs text-[#A1A1AA] max-w-md">
          Matches will appear here as soon as official tournament fixtures are published by the administration.
        </p>
      </div>
    );
  }

  return (
    <div id="upcoming-matches-preview" className={cn('w-full flex flex-col gap-6', className)}>
      {/* Matches Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {matches.map((match, idx) => {
          const isLive = match.status === 'LIVE';

          return (
            <div
              key={`preview-match-${match.id}-${idx}`}
              id={`match-card-${match.id}`}
              className={cn(
                'group relative flex flex-col justify-between overflow-hidden bg-[#0A0A0A] border transition-all duration-200 hover:-translate-y-0.5',
                isLive
                  ? 'border-[#E11D2E] shadow-[0_0_30px_-6px_rgba(225,29,46,0.6)]'
                  : 'border-white/[0.08] hover:border-[#E11D2E]/60'
              )}
            >
              {/* Card Header: Match Number & Status */}
              <div className="flex items-stretch justify-between bg-black/40 border-b border-white/[0.07]">
                <div className="flex items-center gap-3 pl-4 py-2.5">
                  <span className="font-impact text-base tracking-wide uppercase text-white leading-none">
                    {match.matchNumber}
                  </span>
                  <span className="font-tech text-[10px] uppercase font-bold tracking-[0.2em] text-[#E63946]">
                    {match.format}
                  </span>
                </div>

                {isLive ? (
                  <span className="inline-flex items-center gap-1.5 pl-5 pr-4 bg-[#E11D2E] font-tech text-[10px] font-bold tracking-[0.22em] text-white uppercase clip-slant-l">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    LIVE
                  </span>
                ) : (
                  <span className="inline-flex items-center pl-5 pr-4 bg-black/60 border-l border-white/10 font-tech text-[10px] font-bold uppercase tracking-[0.22em] text-[#D4D4D8] clip-slant-l">
                    {match.status}
                  </span>
                )}
              </div>

              {/* Stage Subtitle */}
              <p className="px-4 pt-3 font-tech text-[10px] uppercase tracking-[0.2em] font-bold text-[#71717A]">
                {match.stage}
              </p>

              {/* Teams Matchup Block */}
              <div className="flex items-center justify-between gap-3 px-4 py-4">
                {/* Team A */}
                <div className="flex-1 flex flex-col items-center text-center">
                  <div className="w-14 h-14 bg-gradient-to-br from-[#1A1A1C] to-[#0A0A0A] border border-white/10 group-hover:border-white/25 flex items-center justify-center mb-2.5 transition-colors" style={{ clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)' }}>
                    <span className="font-impact text-xl text-white/90 uppercase">
                      {match.teamA.initials}
                    </span>
                  </div>
                  <h5 className="font-tech font-bold uppercase tracking-wide text-[13px] text-white line-clamp-2 leading-tight">
                    {match.teamA.name}
                  </h5>
                  <span className="text-[10px] font-mono text-[#A1A1AA] uppercase mt-0.5">
                    [{match.teamA.tag}]
                  </span>
                </div>

                {/* VS Badge */}
                <div className="flex flex-col items-center justify-center px-2">
                  <span className="font-impact text-xl leading-none text-white bg-[#E11D2E] px-3 py-1.5 clip-slant-sm">VS</span>
                </div>

                {/* Team B */}
                <div className="flex-1 flex flex-col items-center text-center">
                  <div className="w-14 h-14 bg-gradient-to-br from-[#1A1A1C] to-[#0A0A0A] border border-white/10 group-hover:border-white/25 flex items-center justify-center mb-2.5 transition-colors" style={{ clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)' }}>
                    <span className="font-impact text-xl text-white/90 uppercase">
                      {match.teamB.initials}
                    </span>
                  </div>
                  <h5 className="font-tech font-bold uppercase tracking-wide text-[13px] text-white line-clamp-2 leading-tight">
                    {match.teamB.name}
                  </h5>
                  <span className="text-[10px] font-mono text-[#A1A1AA] uppercase mt-0.5">
                    [{match.teamB.tag}]
                  </span>
                </div>
              </div>

              {/* Match Timing Footer */}
              <div className="px-4 py-3 border-t border-white/[0.07] flex items-center justify-between font-tech text-[11px] tracking-wide text-[#A1A1AA]">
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
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-[#080808] border border-white/[0.06] border-l-2 border-l-[#E11D2E]">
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
