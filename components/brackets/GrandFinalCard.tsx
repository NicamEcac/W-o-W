/**
 * WHISPERS OF WAR — GRAND FINAL CARD (Part 5)
 * Prominent, visually emphasized championship card centering the Grand Final:
 * - Visually elevated with deep crimson radiant atmosphere
 * - Displays Team A (Upper Bracket Champion), Team B (Lower Bracket Champion)
 * - BO3 Series Score, Date, Time (Asia/Colombo)
 * - Dynamic Champion Crown and Trophy presentation when completed
 */

import React from 'react';
import { motion } from 'framer-motion';
import { Trophy, Crown, Calendar, Clock, Sparkles, Edit3 } from 'lucide-react';
import { BracketMatch } from '@/types/bracket';
import { cn } from '@/lib/utils';

export interface GrandFinalCardProps {
  match: BracketMatch;
  champion?: {
    name: string;
    tag?: string;
    logoUrl?: string;
  };
  onOpenScoreModal?: (match: BracketMatch) => void;
  onPublishMatch?: (matchId: string) => void;
}

export const GrandFinalCard: React.FC<GrandFinalCardProps> = ({
  match,
  champion,
  onOpenScoreModal,
  onPublishMatch,
}) => {
  const isCompleted = match.status === 'COMPLETED' || match.status === 'WALKOVER';
  const isLive = match.status === 'LIVE';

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

  const scoreOf = (v: any, key: 'scoreA' | 'scoreB') => (typeof v === 'number' ? v : v?.[key] ?? 0);

  const statusTag = !match.isPublished
    ? { label: onOpenScoreModal ? 'DRAFT' : 'TO BE ANNOUNCED', cls: 'bg-white/5 text-[#A1A1AA] border border-white/10' }
    : isLive
    ? { label: 'LIVE BROADCAST', cls: 'bg-[#E11D2E] text-white animate-pulse' }
    : match.status === 'WALKOVER'
    ? { label: 'WALKOVER VICTORY', cls: 'bg-amber-400/15 text-amber-300 border border-amber-400/40' }
    : isCompleted
    ? { label: 'MATCH CONCLUDED', cls: 'bg-white text-black' }
    : { label: 'SCHEDULED', cls: 'bg-black/60 text-white border border-white/20' };

  const side = (
    team: BracketMatch['teamA'],
    won: boolean,
    lost: boolean,
    score: number,
    label: string,
    pending: string,
    align: 'left' | 'right'
  ) => (
    <div
      className={cn(
        'relative flex-1 min-w-0 p-5 sm:p-6 flex flex-col gap-4 transition-all',
        align === 'right' ? 'sm:items-end sm:text-right' : '',
        won ? 'bg-gradient-to-b from-[#E11D2E]/30 to-transparent' : lost ? 'opacity-45 grayscale' : ''
      )}
    >
      {won && <span aria-hidden="true" className="absolute top-0 inset-x-0 h-[3px] bg-[#E11D2E]" />}
      <div className={cn('flex items-center gap-2', align === 'right' && 'sm:flex-row-reverse')}>
        <span className="font-tech text-[10px] font-bold tracking-[0.25em] uppercase text-[#A1A1AA]">{label}</span>
        {won && (
          <span className="inline-flex items-center gap-1 font-tech text-[10px] font-bold tracking-[0.2em] uppercase text-black bg-amber-300 px-2 py-0.5">
            <Crown className="w-3 h-3" /> CHAMPION
          </span>
        )}
        {lost && <span className="font-tech text-[10px] font-bold tracking-[0.2em] uppercase text-[#71717A]">RUNNER-UP</span>}
      </div>
      <div className={cn('flex items-center gap-4', align === 'right' && 'sm:flex-row-reverse')}>
        <div
          className={cn(
            'w-16 h-16 shrink-0 overflow-hidden border flex items-center justify-center bg-[#111]',
            won ? 'border-[#FF4D5A]' : 'border-white/10'
          )}
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%)' }}
        >
          {team.logoUrl ? (
            <img src={team.logoUrl} alt={team.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
          ) : (
            <span className="font-impact text-2xl text-white/85 uppercase">{team.initials || team.tag || '?'}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h4 className={cn('font-impact text-3xl sm:text-4xl uppercase leading-none truncate', won ? 'text-white' : 'text-[#E4E4E7]')}>
            {team.name}
          </h4>
          <span className="mt-1.5 block font-tech text-[11px] tracking-[0.12em] uppercase text-[#71717A] truncate">
            {team.isDetermined ? (align === 'left' ? 'Upper bracket victor' : 'Lower bracket victor') : pending}
          </span>
        </div>
      </div>
      <span
        className={cn(
          'font-impact text-7xl sm:text-8xl leading-none tabular-nums',
          won ? 'text-white' : isCompleted ? 'text-[#3F3F46]' : 'text-[#27272A]'
        )}
      >
        {isCompleted ? score : '-'}
      </span>
    </div>
  );

  return (
    <div className="relative w-full max-w-[820px] mx-auto my-6">
      <div className="relative overflow-hidden border border-[#E11D2E]/50 bg-[#080808] shadow-[0_30px_80px_-20px_rgba(225,29,46,0.45)] isolate">
        {/* Backdrop */}
        <div aria-hidden="true" className="absolute inset-0 bg-tech-grid opacity-50 -z-10" />
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 w-[55%] bg-gradient-to-br from-[#E11D2E]/40 via-[#7F1D1D]/25 to-transparent -z-10"
          style={{ clipPath: 'polygon(30% 0, 100% 0, 100% 100%, 0 100%)' }}
        />
        <img
          src="/assets/brand/wow-mark.png"
          alt=""
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[120%] w-auto opacity-[0.07] -z-10 pointer-events-none"
        />

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 border-b border-white/[0.08]">
          <div>
            <div className="flex items-center gap-3 font-tech text-[11px] font-bold tracking-[0.28em] uppercase text-[#E63946]">
              <Trophy className="w-4 h-4 text-amber-300" />
              CHAMPIONSHIP SERIES · {match.format || 'BO5'}
              <span className="h-px w-10 bg-[#E63946]" />
            </div>
            <h3 className="mt-2 font-impact text-5xl sm:text-6xl uppercase leading-[0.9] text-white">GRAND FINAL</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn('inline-flex items-center px-3 py-1.5 font-tech text-[10px] font-bold tracking-[0.22em] uppercase', statusTag.cls)}>
              {statusTag.label}
            </span>
            {onPublishMatch && !match.isPublished && (
              <button
                type="button"
                onClick={() => onPublishMatch(match.id)}
                className="font-tech text-[10px] font-bold tracking-[0.18em] uppercase text-white pl-3 pr-5 py-1.5 bg-[#E11D2E] hover:bg-[#F0283A] clip-slant transition-colors cursor-pointer"
              >
                Publish match
              </button>
            )}
            {onOpenScoreModal && (
              <button
                type="button"
                onClick={() => onOpenScoreModal(match)}
                className="inline-flex items-center gap-1.5 font-tech text-[10px] font-bold tracking-[0.16em] uppercase text-white px-3 py-1.5 border border-[#E11D2E]/50 hover:bg-[#E11D2E]/20 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3 h-3" /> Referee scorecard
              </button>
            )}
          </div>
        </div>

        {/* Schedule */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 sm:px-6 py-2.5 bg-black/50 border-b border-white/[0.06] font-tech text-xs tracking-wide">
          <span className="flex items-center gap-2 uppercase text-white/90">
            <Calendar className="w-3.5 h-3.5 text-[#E63946]" />
            {match.isPublished ? match.date : 'Schedule to be announced'}
          </span>
          <span className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-[#52525B]" />
            <span className="text-white font-bold">{match.isPublished ? match.time : 'TBD'}</span>
            {match.isPublished && <span className="text-[10px] text-[#71717A] uppercase tracking-[0.14em]">Asia/Colombo</span>}
          </span>
        </div>

        {/* Duel */}
        {!match.isPublished && !onOpenScoreModal ? (
          <div className="py-14 px-6 text-center flex flex-col items-center justify-center gap-3">
            <Clock className="w-8 h-8 text-[#E63946]" />
            <h4 className="font-impact text-3xl uppercase text-white">Matchup pending</h4>
            <p className="font-tech text-sm text-[#A1A1AA] max-w-md leading-relaxed">
              The Grand Final is announced once the upper and lower bracket champions are decided.
            </p>
          </div>
        ) : (
          <div className="relative flex flex-col sm:flex-row">
            {side(match.teamA, !!teamAWon, !!teamALost, scoreOf(match.scoreA, 'scoreA'), 'UPPER BRACKET', 'Awaiting match 03', 'left')}
            <div className="relative flex items-center justify-center sm:w-0">
              <span className="relative z-10 my-[-14px] sm:my-0 font-impact text-2xl text-white bg-[#E11D2E] px-4 py-2 clip-slant-sm shadow-[0_0_30px_rgba(225,29,46,0.6)]">
                VS
              </span>
            </div>
            {side(match.teamB, !!teamBWon, !!teamBLost, scoreOf(match.scoreB, 'scoreB'), 'LOWER BRACKET', 'Awaiting match 05', 'right')}
          </div>
        )}

        {/* Champion banner */}
        {isCompleted && champion && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden border-t border-amber-300/30 bg-gradient-to-r from-[#2A1A03] via-[#3A0A10] to-[#2A1A03] px-6 py-6 text-center"
          >
            <div className="flex items-center justify-center gap-3 font-tech text-[11px] font-bold uppercase tracking-[0.3em] text-amber-300">
              <span className="h-px w-10 bg-amber-300/60" />
              <Sparkles className="w-4 h-4" />
              WHISPERS OF WAR 2026 CHAMPION
              <Sparkles className="w-4 h-4" />
              <span className="h-px w-10 bg-amber-300/60" />
            </div>
            <div className="mt-2 font-impact text-4xl sm:text-6xl uppercase text-white leading-none drop-shadow-[0_0_30px_rgba(252,211,77,0.35)]">
              {champion.name}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};
