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
import {
  Calendar,
  Clock,
  Swords,
  CheckCircle2,
  AlertCircle,
  Radio,
  Edit3,
  Shield,
} from 'lucide-react';
import { BracketMatch, BracketTeamSlot } from '@/types/bracket';
import { cn } from '@/lib/utils';

export interface BracketMatchCardProps {
  match: BracketMatch;
  onOpenScoreModal?: (match: BracketMatch) => void;
  className?: string;
  isGrandFinal?: boolean;
}

export const BracketMatchCard: React.FC<BracketMatchCardProps> = ({
  match,
  onOpenScoreModal,
  className,
  isGrandFinal = false,
}) => {
  const isCompleted = match.status === 'COMPLETED' || match.status === 'WALKOVER';
  const isLive = match.status === 'LIVE';

  // Determine winner & loser
  const teamAWon = isCompleted && match.winner?.teamId === match.teamA.teamId;
  const teamBWon = isCompleted && match.winner?.teamId === match.teamB.teamId;

  const teamALost = isCompleted && !teamAWon && match.teamA.isDetermined;
  const teamBLost = isCompleted && !teamBWon && match.teamB.isDetermined;

  const renderTeamRow = (
    team: BracketTeamSlot,
    score: number,
    isWinner: boolean,
    isLoser: boolean,
    slotKey: 'A' | 'B'
  ) => {
    return (
      <div
        className={cn(
          'relative flex items-center justify-between px-3 py-2 rounded-lg transition-all duration-300 border text-xs',
          // Winner Style: full opacity, stronger text, crimson highlight
          isWinner &&
            'opacity-100 font-bold bg-[#C1121F]/15 border-[#E63946]/50 shadow-[0_0_15px_rgba(230,57,70,0.15)] text-white',
          // Loser Style: reduced opacity approximately 35-45%, visually eliminated
          isLoser &&
            'opacity-40 font-normal bg-black/30 border-white/[0.03] text-[#A1A1AA] line-through-none',
          // Undecided / Upcoming
          !isWinner &&
            !isLoser &&
            'opacity-100 bg-[#121212]/80 border-white/[0.05] text-[#E4E4E7] hover:border-white/[0.1]'
        )}
      >
        {/* Left Side: Avatar / Initials + Name */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
          {team.isDetermined ? (
            <div
              className={cn(
                'w-6 h-6 rounded-md flex items-center justify-center font-bold text-[10px] shrink-0 overflow-hidden border',
                isWinner
                  ? 'bg-[#C1121F] text-white border-[#E63946]'
                  : isLoser
                  ? 'bg-[#181818] text-[#71717A] border-white/[0.05]'
                  : 'bg-[#1F1F1F] text-white/90 border-white/[0.1]'
              )}
            >
              {team.logoUrl ? (
                <img
                  src={team.logoUrl}
                  alt={team.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{team.initials || team.tag || slotKey}</span>
              )}
            </div>
          ) : (
            <div className="w-6 h-6 rounded-md bg-white/[0.03] border border-dashed border-white/[0.1] flex items-center justify-center text-[10px] text-[#71717A] shrink-0">
              <Shield className="w-3 h-3 text-[#71717A]" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <span
              className={cn(
                'truncate block font-display',
                team.isDetermined
                  ? isWinner
                    ? 'text-white font-extrabold tracking-wide text-xs'
                    : isLoser
                    ? 'text-[#A1A1AA] text-xs font-normal'
                    : 'text-white font-medium text-xs'
                  : 'text-[#71717A] italic text-[11px]'
              )}
              title={team.name}
            >
              {team.name}
            </span>
            {team.seedText && team.isDetermined && (
              <span className="text-[9px] text-[#71717A] block leading-none pt-0.5 truncate">
                {team.seedText}
              </span>
            )}
          </div>
        </div>

        {/* Right Side: BO3 Series Score */}
        <div className="flex items-center gap-1.5 shrink-0 pl-1">
          {isWinner && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#E63946] animate-pulse" />
          )}
          <span
            className={cn(
              'w-6 text-center font-mono font-black text-xs rounded py-0.5',
              isWinner
                ? 'text-[#E63946] bg-[#C1121F]/20 border border-[#E63946]/40'
                : isLoser
                ? 'text-[#71717A] bg-white/[0.02]'
                : isCompleted
                ? 'text-white/80'
                : 'text-[#52525B]'
            )}
          >
            {isCompleted ? score : '-'}
          </span>
        </div>
      </div>
    );
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      id={`bracket-match-${match.id}`}
      className={cn(
        'group relative w-[285px] rounded-xl bg-[#0B0B0B] border transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-[0_4px_25px_rgba(0,0,0,0.6)]',
        isGrandFinal
          ? 'border-[#C1121F]/60 bg-gradient-to-b from-[#16080A] via-[#0B0B0B] to-[#0B0B0B] shadow-[0_6px_35px_rgba(193,18,31,0.25)] ring-1 ring-[#E63946]/30'
          : isLive
          ? 'border-[#E63946] ring-1 ring-[#E63946]/40'
          : isCompleted
          ? 'border-white/[0.12] hover:border-[#C1121F]/50'
          : 'border-white/[0.08] hover:border-white/[0.16]',
        className
      )}
    >
      {/* Top Accent Line */}
      <div
        className={cn(
          'h-[2px] w-full transition-all',
          isGrandFinal
            ? 'bg-gradient-to-r from-[#C1121F] via-[#E63946] to-[#C1121F]'
            : isLive
            ? 'bg-[#E63946] animate-pulse'
            : isCompleted
            ? 'bg-[#C1121F]/60'
            : 'bg-white/[0.08]'
        )}
      />

      <div className="p-3.5 flex flex-col gap-2.5">
        {/* Header: Match Identifier + Status + Format */}
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] pb-2 text-[11px]">
          <div className="flex items-center gap-1.5">
            <Swords className="w-3.5 h-3.5 text-[#E63946]" />
            <span className="font-display font-extrabold tracking-wider text-white text-xs uppercase">
              {match.formattedMatchNumber}
            </span>
            <span className="px-1.5 py-0.2 rounded bg-white/[0.06] text-[#A1A1AA] text-[10px] font-bold">
              {match.format}
            </span>
          </div>

          {/* Status Badge */}
          <div className="flex items-center gap-1">
            {match.status === 'LIVE' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E63946]/20 border border-[#E63946]/50 text-[#E63946] font-bold text-[10px] animate-pulse">
                <Radio className="w-2.5 h-2.5" />
                LIVE
              </span>
            )}
            {match.status === 'COMPLETED' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-bold text-[10px]">
                <CheckCircle2 className="w-2.5 h-2.5" />
                FINAL
              </span>
            )}
            {match.status === 'WALKOVER' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold text-[10px]">
                <AlertCircle className="w-2.5 h-2.5" />
                WALKOVER
              </span>
            )}
            {match.status === 'UPCOMING' && (
              <span className="px-2 py-0.5 rounded-full bg-white/[0.04] text-[#A1A1AA] font-bold text-[10px] border border-white/[0.06]">
                UPCOMING
              </span>
            )}
          </div>
        </div>

        {/* Date, Time & Timezone */}
        <div className="flex items-center justify-between text-[10.5px] text-[#A1A1AA] px-0.5">
          <div className="flex items-center gap-1">
            <Calendar className="w-3 h-3 text-[#E63946]" />
            <span>{match.date}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#A1A1AA]" />
            <span className="font-mono text-[#E4E4E7]">{match.time}</span>
            <span className="text-[9px] text-[#71717A] uppercase">Asia/Colombo</span>
          </div>
        </div>

        {/* Teams & Series Score Stack */}
        <div className="flex flex-col gap-1.5 pt-0.5">
          {renderTeamRow(match.teamA, match.scoreA, teamAWon, teamALost, 'A')}
          {renderTeamRow(match.teamB, match.scoreB, teamBWon, teamBLost, 'B')}
        </div>

        {/* Footer / Progression Hint & Referee Trigger */}
        <div className="pt-2 border-t border-white/[0.04] flex items-center justify-between text-[10px]">
          <div className="text-[#71717A] truncate flex-1 pr-2">
            {match.roundName}
          </div>

          {onOpenScoreModal && (
            <button
              type="button"
              onClick={() => onOpenScoreModal(match)}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#E63946] hover:text-white px-2 py-0.5 rounded bg-[#C1121F]/10 hover:bg-[#C1121F]/30 border border-[#C1121F]/20 transition-all shrink-0"
              title="Enter match result or update schedule"
            >
              <Edit3 className="w-2.5 h-2.5" />
              <span>Score / Time</span>
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};
