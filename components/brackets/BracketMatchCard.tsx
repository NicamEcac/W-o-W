/**
 * WHISPERS OF WAR — BRACKET MATCH CARD (Part 5)
 * Structured, professional esports match card meeting exact design specifications:
 * - MATCH 01 header with BO3 format
 * - Date & Time (Asia/Colombo GMT+5:30)
 * - Status badge (UPCOMING, LIVE, COMPLETED, WALKOVER)
 * - Team rows displaying actual team names (never replacing with "WINNER" / "LOSER")
 * - Winner: full opacity, stronger text, crimson highlight
 * - Loser: 35-45% opacity fade, visually appearing eliminated
 * - BO3 Series score (2-0, 2-1, walkover)
 */

import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, Edit3, Shield, Check } from 'lucide-react';
import { BracketMatch, BracketTeamSlot } from '@/types/bracket';
import { cn } from '@/lib/utils';

export interface BracketMatchCardProps {
  match: BracketMatch;
  onOpenScoreModal?: (match: BracketMatch) => void;
  onPublishMatch?: (matchId: string) => void;
  className?: string;
  isGrandFinal?: boolean;
}

export const BracketMatchCard: React.FC<BracketMatchCardProps> = ({
  match,
  onOpenScoreModal,
  onPublishMatch,
  className,
  isGrandFinal = false,
}) => {
  const isCompleted = match.status === 'COMPLETED' || match.status === 'WALKOVER';
  const isLive = match.status === 'LIVE';

  // Determine winner & loser robustly across all match states
  const scoreANum = typeof match.scoreA === 'number' ? match.scoreA : Number((match.scoreA as any)?.scoreA ?? match.scoreA) || 0;
  const scoreBNum = typeof match.scoreB === 'number' ? match.scoreB : Number((match.scoreB as any)?.scoreB ?? match.scoreB) || 0;

  const teamAWon = isCompleted && match.teamA.isDetermined && (
    match.winner?.teamId === match.teamA.teamId ||
    match.winnerId === match.teamA.teamId ||
    (scoreANum > scoreBNum && (!match.winner?.teamId || match.winner.teamId === match.teamA.teamId))
  );

  const teamBWon = isCompleted && match.teamB.isDetermined && (
    match.winner?.teamId === match.teamB.teamId ||
    match.winnerId === match.teamB.teamId ||
    (scoreBNum > scoreANum && (!match.winner?.teamId || match.winner.teamId === match.teamB.teamId))
  );

  const hasWinner = teamAWon || teamBWon;
  const teamALost = isCompleted && hasWinner && !teamAWon && match.teamA.isDetermined;
  const teamBLost = isCompleted && hasWinner && !teamBWon && match.teamB.isDetermined;

  const renderTeamRow = (
    team: BracketTeamSlot,
    score: number,
    isWinner: boolean,
    isLoser: boolean,
    slotKey: 'A' | 'B'
  ) => {
    const scoreText = isCompleted
      ? typeof score === 'number'
        ? score
        : typeof score === 'object' && score !== null
        ? (score as any).scoreA ?? (score as any).scoreB ?? 0
        : Number(score) || 0
      : '-';
    return (
      <div
        className={cn(
          'relative flex items-stretch h-11 transition-all duration-300',
          isWinner && 'bg-gradient-to-r from-[#E11D2E]/30 via-[#E11D2E]/10 to-transparent',
          isLoser && 'opacity-40 grayscale',
          !isWinner && !isLoser && 'bg-white/[0.02] group-hover:bg-white/[0.035]'
        )}
      >
        {/* Accent bar */}
        <span className={cn('w-[3px] shrink-0', isWinner ? 'bg-[#E11D2E]' : 'bg-transparent')} />

        {/* Logo / initials */}
        <div className="flex items-center pl-2.5 pr-2.5">
          {team.isDetermined ? (
            <div
              className={cn(
                'w-7 h-7 flex items-center justify-center font-impact text-[11px] shrink-0 overflow-hidden border',
                isWinner ? 'bg-[#E11D2E] text-white border-[#FF4D5A]' : 'bg-[#141414] text-white/85 border-white/10'
              )}
            >
              {team.logoUrl ? (
                <img src={team.logoUrl} alt={team.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ) : (
                <span>{team.initials || team.tag || slotKey}</span>
              )}
            </div>
          ) : (
            <div className="w-7 h-7 border border-dashed border-white/15 flex items-center justify-center shrink-0">
              <Shield className="w-3 h-3 text-[#52525B]" />
            </div>
          )}
        </div>

        {/* Name + seed */}
        <div className="min-w-0 flex-1 flex flex-col justify-center pr-2">
          <span
            className={cn(
              'truncate block font-tech uppercase leading-tight',
              team.isDetermined
                ? isWinner
                  ? 'text-white font-bold tracking-wide text-[12.5px]'
                  : 'text-[#E4E4E7] font-semibold tracking-wide text-[12px]'
                : 'text-[#71717A] italic normal-case text-[11px]'
            )}
            title={team.name}
          >
            {team.name}
          </span>
          {team.seedText && team.isDetermined && (
            <span className={cn('font-tech text-[9px] tracking-[0.16em] uppercase leading-none mt-1 truncate', isWinner ? 'text-[#FF6B75]' : 'text-[#71717A]')}>
              {team.seedText}
            </span>
          )}
        </div>

        {/* Result tag + score */}
        {isWinner && (
          <span className="self-center mr-2 inline-flex items-center gap-0.5 font-tech text-[9px] font-bold tracking-[0.16em] text-white">
            <Check className="w-3 h-3 stroke-[3] text-[#FF4D5A]" />
            WIN
          </span>
        )}
        <span
          className={cn(
            'w-11 shrink-0 flex items-center justify-center font-impact text-xl tabular-nums',
            isWinner ? 'bg-[#E11D2E] text-white' : isLoser ? 'bg-black/40 text-[#52525B]' : isCompleted ? 'bg-white/[0.05] text-white/80' : 'bg-black/30 text-[#3F3F46]'
          )}
          style={{ clipPath: 'polygon(8px 0, 100% 0, 100% 100%, 0 100%)' }}
        >
          {scoreText}
        </span>
      </div>
    );
  };

  const statusTag = !match.isPublished
    ? { label: onOpenScoreModal ? 'DRAFT' : 'TBA', cls: 'bg-white/5 text-[#A1A1AA] border border-white/10' }
    : match.status === 'LIVE'
    ? { label: 'LIVE', cls: 'bg-[#E11D2E] text-white animate-pulse' }
    : match.status === 'COMPLETED'
    ? { label: 'FINAL', cls: 'bg-white text-black' }
    : match.status === 'WALKOVER'
    ? { label: 'WALKOVER', cls: 'bg-amber-400/15 text-amber-300 border border-amber-400/40' }
    : { label: 'SCHEDULED', cls: 'bg-black/60 text-[#D4D4D8] border border-white/15' };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      id={`bracket-match-${match.id}`}
      className={cn(
        'group relative w-[285px] bg-[#0A0A0A] border transition-all duration-300 flex flex-col overflow-hidden shadow-[0_10px_30px_-8px_rgba(0,0,0,0.9)]',
        isGrandFinal
          ? 'border-[#E11D2E]/70 shadow-[0_0_40px_-8px_rgba(225,29,46,0.55)]'
          : isLive
          ? 'border-[#E11D2E] shadow-[0_0_30px_-6px_rgba(225,29,46,0.6)]'
          : isCompleted
          ? 'border-white/[0.12] hover:border-[#E11D2E]/60'
          : 'border-white/[0.08] hover:border-white/[0.2]',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-stretch justify-between bg-black/50 border-b border-white/[0.07]">
        <div className="flex items-center gap-2 pl-3 py-2 min-w-0">
          <span className="font-impact text-[15px] tracking-wide text-white uppercase leading-none">{match.formattedMatchNumber}</span>
          <span className="font-tech text-[10px] font-bold tracking-[0.18em] text-[#E63946]">{match.format}</span>
        </div>
        <span className={cn('inline-flex items-center pl-4 pr-3 font-tech text-[9.5px] font-bold tracking-[0.2em] uppercase clip-slant-l', statusTag.cls)}>
          {statusTag.label}
        </span>
      </div>

      {/* Date & time */}
      <div className="flex items-center justify-between px-3 py-1.5 font-tech text-[10.5px] text-[#A1A1AA] tracking-wide border-b border-white/[0.04]">
        <span className="flex items-center gap-1.5 uppercase">
          <Calendar className="w-3 h-3 text-[#E63946]" />
          {match.isPublished ? match.date : 'Schedule pending'}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock className="w-3 h-3 text-[#52525B]" />
          <span className="text-[#E4E4E7]">{match.isPublished ? match.time : 'TBD'}</span>
          {match.isPublished && <span className="text-[8.5px] text-[#52525B] uppercase tracking-[0.14em]">SLST</span>}
        </span>
      </div>

      {/* Teams */}
      {!match.isPublished && !onOpenScoreModal && !onPublishMatch ? (
        <div className="py-5 px-4 text-center flex flex-col items-center justify-center gap-1.5">
          <Clock className="w-5 h-5 text-[#E63946]/80" />
          <span className="font-tech text-[11px] font-bold text-white uppercase tracking-[0.18em]">Awaiting publication</span>
          <span className="font-tech text-[10px] text-[#71717A] max-w-[220px]">
            Contenders and schedule are announced once published.
          </span>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-white/[0.05]">
          {renderTeamRow(match.teamA, match.scoreA, teamAWon, teamALost, 'A')}
          {renderTeamRow(match.teamB, match.scoreB, teamBWon, teamBLost, 'B')}
        </div>
      )}

      {/* Footer */}
      <div className="px-3 py-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
        <span className="font-tech text-[9.5px] tracking-[0.16em] uppercase text-[#71717A] truncate flex-1 pr-1">{match.roundName}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {onPublishMatch && !match.isPublished && (
            <button
              type="button"
              onClick={() => onPublishMatch(match.id)}
              className="font-tech text-[10px] font-bold tracking-[0.14em] uppercase text-white pl-2.5 pr-3 py-1 bg-[#E11D2E] hover:bg-[#F0283A] clip-slant transition-colors cursor-pointer"
              title="Publish match schedule & notify captains"
            >
              Publish
            </button>
          )}
          {onOpenScoreModal && (
            <button
              type="button"
              onClick={() => onOpenScoreModal(match)}
              className="inline-flex items-center gap-1 font-tech text-[10px] font-bold tracking-[0.12em] uppercase text-[#FF6B75] hover:text-white px-2 py-1 border border-[#E11D2E]/40 hover:bg-[#E11D2E]/20 transition-all shrink-0 cursor-pointer"
              title="Enter match result or update schedule"
            >
              <Edit3 className="w-2.5 h-2.5" />
              Score / Time
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};
