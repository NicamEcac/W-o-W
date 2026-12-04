/**
 * WHISPERS OF WAR — MATCH CARD COMPONENT
 * Displays: Match Number, Date, Time, Team A, Team B, Team logos, BO3, Status
 * Statuses: UPCOMING, LIVE, COMPLETED, POSTPONED, WALKOVER
 */

import React from 'react';
import { TournamentMatch } from '@/types';
import { Calendar, Clock, ArrowUpRight, ShieldAlert, Crown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MatchCardProps {
  match: TournamentMatch;
  onClick?: (match: TournamentMatch) => void;
  className?: string;
}

const TeamLogo: React.FC<{ logoUrl?: string; label: string; name: string; winner: boolean }> = ({
  logoUrl,
  label,
  name,
  winner,
}) => (
  <div
    className={cn(
      'relative w-10 h-10 sm:w-11 sm:h-11 shrink-0 overflow-hidden border bg-gradient-to-br from-[#1A1A1C] to-[#0A0A0A] flex items-center justify-center transition-colors',
      winner ? 'border-[#E63946]' : 'border-white/10 group-hover:border-white/25'
    )}
    style={{ clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)' }}
  >
    {logoUrl ? (
      <img src={logoUrl} alt={name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
    ) : (
      <span className="font-impact text-base text-white/85 uppercase">{label}</span>
    )}
  </div>
);

export const MatchCard: React.FC<MatchCardProps> = ({ match, onClick, className }) => {
  const isLive = match.status === 'LIVE';
  const isCompleted = match.status === 'COMPLETED';
  const isWalkover = match.status === 'WALKOVER' || match.isWalkover;
  const isPostponed = match.status === 'POSTPONED';
  const isDraft = match.status === 'DRAFT';
  const isPublished = match.status === 'PUBLISHED';
  const isArchived = match.status === 'ARCHIVED';

  const isTeamAWinner = Boolean(
    (isCompleted || isWalkover) &&
      ((match.winnerId && match.winnerId === match.teamA.id) ||
        match.seriesScoreA > match.seriesScoreB ||
        (isWalkover && match.walkoverWinnerId === match.teamA.id))
  );

  const isTeamBWinner = Boolean(
    (isCompleted || isWalkover) &&
      ((match.winnerId && match.winnerId === match.teamB.id) ||
        match.seriesScoreB > match.seriesScoreA ||
        (isWalkover && match.walkoverWinnerId === match.teamB.id))
  );

  const status = isLive
    ? { label: 'LIVE', cls: 'bg-[#E11D2E] text-white', dot: true }
    : isWalkover
    ? { label: 'WALKOVER', cls: 'bg-purple-500/15 text-purple-300 border border-purple-500/40', dot: false }
    : isCompleted
    ? { label: 'FINAL', cls: 'bg-white text-black', dot: false }
    : isDraft
    ? { label: 'DRAFT', cls: 'bg-white/5 text-[#71717A] border border-white/10', dot: false }
    : isArchived
    ? { label: 'ARCHIVED', cls: 'bg-white/5 text-slate-400 border border-white/10', dot: false }
    : isPostponed
    ? { label: 'POSTPONED', cls: 'bg-amber-500/15 text-amber-300 border border-amber-500/40', dot: false }
    : { label: isPublished ? 'SCHEDULED' : 'UPCOMING', cls: 'bg-black/60 text-[#D4D4D8] border border-white/15', dot: false };

  return (
    <div
      id={`match-card-${match.id}`}
      onClick={() => onClick && onClick(match)}
      className={cn(
        'group relative flex flex-col overflow-hidden bg-[#0A0A0A] border transition-all duration-200 cursor-pointer select-none',
        'hover:-translate-y-0.5 hover:shadow-[0_16px_40px_-12px_rgba(0,0,0,0.9)]',
        isLive
          ? 'border-[#E11D2E] shadow-[0_0_30px_-6px_rgba(225,29,46,0.6)]'
          : isWalkover
          ? 'border-purple-500/30 hover:border-purple-400/60'
          : isPostponed
          ? 'border-amber-500/25 hover:border-amber-400/60'
          : 'border-white/[0.08] hover:border-[#E11D2E]/60',
        className
      )}
    >
      {/* Diagonal red wash on hover / live */}
      <div
        aria-hidden="true"
        className={cn(
          'absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-[#E11D2E]/15 to-transparent transition-opacity duration-300 pointer-events-none',
          isLive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        )}
        style={{ clipPath: 'polygon(30% 0, 100% 0, 100% 100%, 0 100%)' }}
      />

      {/* Header strip */}
      <div className="relative flex items-stretch justify-between border-b border-white/[0.07] bg-black/40">
        <div className="flex items-center gap-3 pl-4 pr-3 py-2.5 min-w-0">
          <span className="font-impact text-base tracking-wide text-white uppercase leading-none">
            {match.formattedMatchNumber || `MATCH ${String(match.matchNumber).padStart(2, '0')}`}
          </span>
          <span className="font-tech text-[10px] font-bold text-[#E63946] tracking-[0.2em] uppercase">
            {match.format || 'BO3'}
          </span>
          <span className="font-tech text-[10px] font-semibold text-[#71717A] tracking-[0.14em] uppercase hidden sm:inline-block truncate max-w-[150px]">
            {match.stageLabel}
          </span>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 pl-5 pr-4 font-tech text-[10px] font-bold uppercase tracking-[0.22em] shrink-0 clip-slant-l',
            status.cls
          )}
        >
          {status.dot && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
          {isWalkover && <ShieldAlert className="w-3 h-3" />}
          {status.label}
        </span>
      </div>

      {/* Teams & score */}
      <div className="relative flex items-center justify-between gap-2.5 px-3.5 py-4">
        {/* Team A */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <TeamLogo
            logoUrl={match.teamA.logoUrl}
            label={match.teamA.initials || match.teamA.tag}
            name={match.teamA.name}
            winner={isTeamAWinner}
          />
          <div className="min-w-0 flex-1">
            <h4
              className={cn(
                'font-tech text-[13px] sm:text-sm font-bold uppercase tracking-wide line-clamp-2 break-words leading-[1.15]',
                isTeamAWinner ? 'text-white' : isTeamBWinner ? 'text-[#71717A]' : 'text-[#E4E4E7]'
              )}
            >
              {match.teamA.name}
            </h4>
            <span className="mt-1 flex items-center gap-1.5 font-tech text-[10px] text-[#71717A] uppercase font-bold tracking-[0.2em]">
              {match.teamA.tag}
              {isTeamAWinner && <Crown className="w-3 h-3 text-[#E63946]" />}
            </span>
          </div>
        </div>

        {/* Score / VS */}
        <div className="flex items-center justify-center shrink-0">
          {isCompleted || isWalkover ? (
            <div className="flex items-center gap-2.5">
              <span className={cn('font-impact text-3xl sm:text-4xl leading-none tabular-nums', isTeamAWinner ? 'text-white' : 'text-[#52525B]')}>
                {match.seriesScoreA}
              </span>
              <span className="w-2.5 h-[2px] bg-[#E63946]" />
              <span className={cn('font-impact text-3xl sm:text-4xl leading-none tabular-nums', isTeamBWinner ? 'text-white' : 'text-[#52525B]')}>
                {match.seriesScoreB}
              </span>
            </div>
          ) : (
            <span className="font-impact text-xl leading-none text-white bg-[#E11D2E] px-3 py-1.5 clip-slant-sm">VS</span>
          )}
        </div>

        {/* Team B */}
        <div className="flex items-center justify-end gap-3 flex-1 min-w-0 text-right">
          <div className="min-w-0 flex-1">
            <h4
              className={cn(
                'font-tech text-[13px] sm:text-sm font-bold uppercase tracking-wide line-clamp-2 break-words leading-[1.15]',
                isTeamBWinner ? 'text-white' : isTeamAWinner ? 'text-[#71717A]' : 'text-[#E4E4E7]'
              )}
            >
              {match.teamB.name}
            </h4>
            <span className="mt-1 flex items-center justify-end gap-1.5 font-tech text-[10px] text-[#71717A] uppercase font-bold tracking-[0.2em]">
              {isTeamBWinner && <Crown className="w-3 h-3 text-[#E63946]" />}
              {match.teamB.tag}
            </span>
          </div>
          <TeamLogo
            logoUrl={match.teamB.logoUrl}
            label={match.teamB.initials || match.teamB.tag}
            name={match.teamB.name}
            winner={isTeamBWinner}
          />
        </div>
      </div>

      {/* Winner bar */}
      {(isTeamAWinner || isTeamBWinner) && (
        <div aria-hidden="true" className={cn('absolute bottom-[41px] h-[2px] w-1/3 bg-[#E11D2E]', isTeamAWinner ? 'left-0' : 'right-0')} />
      )}

      {/* Footer */}
      <div className="relative flex items-center justify-between px-4 py-3 border-t border-white/[0.07] font-tech text-[11px] text-[#A1A1AA] tracking-wide">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5 uppercase">
            <Calendar className="w-3.5 h-3.5 text-[#52525B]" />
            {match.displayDate || match.date}
          </span>
          <span className="flex items-center gap-1.5 text-white/85">
            <Clock className="w-3.5 h-3.5 text-[#E63946]" />
            {match.time}
          </span>
        </div>
        <span className="flex items-center gap-1 font-bold uppercase tracking-[0.18em] text-[10px] text-[#A1A1AA] group-hover:text-white transition-colors">
          Details
          <ArrowUpRight className="w-3.5 h-3.5 text-[#E63946] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </div>
    </div>
  );
};
