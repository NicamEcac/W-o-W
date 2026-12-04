/**
 * WHISPERS OF WAR — MATCH CARD COMPONENT
 * Displays: Match Number, Date, Time, Team A, Team B, Team logos, BO3, Status
 * Statuses: UPCOMING, LIVE, COMPLETED, POSTPONED, WALKOVER
 */

import React from 'react';
import { TournamentMatch } from '@/types';
import { Calendar, Clock, Radio, Award, AlertTriangle, ChevronRight, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MatchCardProps {
  match: TournamentMatch;
  onClick?: (match: TournamentMatch) => void;
  className?: string;
}

export const MatchCard: React.FC<MatchCardProps> = ({ match, onClick, className }) => {
  const isLive = match.status === 'LIVE';
  const isCompleted = match.status === 'COMPLETED';
  const isWalkover = match.status === 'WALKOVER' || match.isWalkover;
  const isPostponed = match.status === 'POSTPONED';
  const isUpcoming = match.status === 'UPCOMING' || match.status === 'SCHEDULED';

  const isTeamAWinner =
    (isCompleted || isWalkover) &&
    ((match.winnerId && match.winnerId === match.teamA.id) ||
      match.seriesScoreA > match.seriesScoreB ||
      (isWalkover && match.walkoverWinnerId === match.teamA.id));

  const isTeamBWinner =
    (isCompleted || isWalkover) &&
    ((match.winnerId && match.winnerId === match.teamB.id) ||
      match.seriesScoreB > match.seriesScoreA ||
      (isWalkover && match.walkoverWinnerId === match.teamB.id));

  return (
    <div
      id={`match-card-${match.id}`}
      onClick={() => onClick && onClick(match)}
      className={cn(
        'group relative flex flex-col justify-between p-5 rounded-xl bg-[#0B0B0B] border transition-all duration-200 cursor-pointer select-none',
        'hover:-translate-y-1 hover:shadow-[0_8px_30px_rgba(0,0,0,0.6)]',
        isLive
          ? 'border-[#E63946] shadow-[0_0_20px_rgba(230,57,70,0.25)] bg-[#0D0708]'
          : isWalkover
          ? 'border-purple-500/40 hover:border-purple-400/70 bg-[#0c0810]'
          : isPostponed
          ? 'border-amber-500/30 hover:border-amber-400/60 bg-[#0d0a06]'
          : 'border-white/[0.08] hover:border-[#C1121F]/60'
      )}
    >
      {/* Top Bar: Match Number, Format & Status */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <span className="font-display text-xs font-black tracking-wider text-white uppercase">
            {match.formattedMatchNumber || `MATCH ${String(match.matchNumber).padStart(2, '0')}`}
          </span>
          <span className="text-[10px] font-bold text-[#A1A1AA] uppercase px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">
            {match.format || 'BO3'}
          </span>
          <span className="text-[10px] font-medium text-[#A1A1AA] hidden sm:inline-block truncate max-w-[130px]">
            {match.stageLabel}
          </span>
        </div>

        {/* Status Badges */}
        <div>
          {isLive && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E63946]/20 border border-[#E63946]/50 text-[10px] font-bold text-[#E63946] uppercase tracking-wider animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E63946]" />
              LIVE
            </span>
          )}
          {isWalkover && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-900/40 border border-purple-500/50 text-[10px] font-bold text-purple-300 uppercase tracking-wider">
              <ShieldAlert className="w-3 h-3" />
              WALKOVER
            </span>
          )}
          {isCompleted && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-500/40 text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
              COMPLETED
            </span>
          )}
          {isPostponed && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950/40 border border-amber-500/40 text-[10px] font-bold text-amber-400 uppercase tracking-wider">
              POSTPONED
            </span>
          )}
          {isUpcoming && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[10px] font-bold text-[#A1A1AA] uppercase tracking-wider">
              UPCOMING
            </span>
          )}
        </div>
      </div>

      {/* Teams & Score Section */}
      <div className="flex items-center justify-between py-2 gap-3">
        {/* Team A */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#1C1C1E] to-[#121214] border border-white/[0.1] flex items-center justify-center overflow-hidden shrink-0 shadow-inner group-hover:border-[#C1121F]/40 transition-colors">
            {match.teamA.logoUrl ? (
              <img
                src={match.teamA.logoUrl}
                alt={match.teamA.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-display font-black text-xs text-white/80">
                {match.teamA.initials || match.teamA.tag}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h4
                className={cn(
                  'font-display text-sm font-bold truncate leading-tight transition-colors',
                  isTeamAWinner ? 'text-white font-black' : 'text-[#E4E4E7]'
                )}
              >
                {match.teamA.name}
              </h4>
              {isTeamAWinner && <Award className="w-3.5 h-3.5 text-[#E63946] shrink-0" />}
            </div>
            <span className="text-[11px] text-[#71717A] uppercase font-semibold block">
              [{match.teamA.tag}]
            </span>
          </div>
        </div>

        {/* Center: Score or VS */}
        <div className="flex flex-col items-center justify-center shrink-0 px-2">
          {isCompleted || isLive || isWalkover ? (
            <div className="flex items-center gap-2 bg-[#121214] px-3 py-1 rounded-lg border border-white/[0.08]">
              <span
                className={cn(
                  'font-display text-lg font-black leading-none',
                  isTeamAWinner ? 'text-white' : 'text-[#71717A]'
                )}
              >
                {match.seriesScoreA}
              </span>
              <span className="text-[#52525B] font-black text-xs">-</span>
              <span
                className={cn(
                  'font-display text-lg font-black leading-none',
                  isTeamBWinner ? 'text-white' : 'text-[#71717A]'
                )}
              >
                {match.seriesScoreB}
              </span>
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-white/[0.03] border border-white/[0.08] flex items-center justify-center text-[10px] font-black text-[#71717A] uppercase">
              VS
            </div>
          )}
        </div>

        {/* Team B */}
        <div className="flex items-center justify-end gap-3 flex-1 min-w-0 text-right">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-end gap-1.5">
              {isTeamBWinner && <Award className="w-3.5 h-3.5 text-[#E63946] shrink-0" />}
              <h4
                className={cn(
                  'font-display text-sm font-bold truncate leading-tight transition-colors',
                  isTeamBWinner ? 'text-white font-black' : 'text-[#E4E4E7]'
                )}
              >
                {match.teamB.name}
              </h4>
            </div>
            <span className="text-[11px] text-[#71717A] uppercase font-semibold block">
              [{match.teamB.tag}]
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#1C1C1E] to-[#121214] border border-white/[0.1] flex items-center justify-center overflow-hidden shrink-0 shadow-inner group-hover:border-[#C1121F]/40 transition-colors">
            {match.teamB.logoUrl ? (
              <img
                src={match.teamB.logoUrl}
                alt={match.teamB.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-display font-black text-xs text-white/80">
                {match.teamB.initials || match.teamB.tag}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Card Footer: Date, Time & View Details CTA */}
      <div className="flex items-center justify-between pt-3 mt-3 border-t border-white/[0.06] text-xs text-[#A1A1AA]">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 font-medium">
            <Calendar className="w-3.5 h-3.5 text-[#71717A]" />
            {match.displayDate || match.date}
          </span>
          <span className="flex items-center gap-1 font-medium text-white/80">
            <Clock className="w-3.5 h-3.5 text-[#E63946]" />
            {match.time}
          </span>
        </div>

        <div className="flex items-center gap-1 text-[11px] font-semibold text-[#A1A1AA] group-hover:text-white transition-colors">
          <span>Details</span>
          <ChevronRight className="w-3.5 h-3.5 text-[#E63946] transition-transform group-hover:translate-x-0.5" />
        </div>
      </div>
    </div>
  );
};
