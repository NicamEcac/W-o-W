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
import {
  Trophy,
  Crown,
  Calendar,
  Clock,
  Swords,
  Sparkles,
  Radio,
  CheckCircle2,
  AlertCircle,
  Edit3,
} from 'lucide-react';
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
}

export const GrandFinalCard: React.FC<GrandFinalCardProps> = ({
  match,
  champion,
  onOpenScoreModal,
}) => {
  const isCompleted = match.status === 'COMPLETED' || match.status === 'WALKOVER';
  const isLive = match.status === 'LIVE';

  const teamAWon = isCompleted && match.winner?.teamId === match.teamA.teamId;
  const teamBWon = isCompleted && match.winner?.teamId === match.teamB.teamId;

  const teamALost = isCompleted && !teamAWon && match.teamA.isDetermined;
  const teamBLost = isCompleted && !teamBWon && match.teamB.isDetermined;

  return (
    <div className="relative w-full max-w-[620px] mx-auto my-6">
      {/* Radiant Glow Behind Grand Final */}
      <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-[#C1121F]/30 via-amber-500/20 to-[#E63946]/30 blur-xl opacity-70 pointer-events-none" />

      <div className="relative rounded-2xl bg-gradient-to-b from-[#160608] via-[#0E0B0C] to-[#0A0A0A] border-2 border-[#E63946]/60 p-6 shadow-[0_12px_45px_rgba(193,18,31,0.35)] overflow-hidden">
        {/* Subtle Background Pattern */}
        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
          <Trophy className="w-64 h-64 text-amber-400" />
        </div>

        {/* Championship Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between pb-4 mb-4 border-b border-[#E63946]/30 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-[#C1121F] p-0.5 shadow-lg flex items-center justify-center">
              <div className="w-full h-full bg-[#0E0E0E] rounded-[10px] flex items-center justify-center">
                <Trophy className="w-5 h-5 text-amber-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black tracking-[0.25em] text-amber-400 uppercase">
                  CHAMPIONSHIP SERIES
                </span>
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-extrabold text-[9px]">
                  BO3
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black font-display text-white tracking-wider uppercase">
                GRAND FINAL
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isLive && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E63946]/20 border border-[#E63946] text-[#E63946] font-extrabold text-xs animate-pulse">
                <Radio className="w-3 h-3" />
                LIVE BROADCAST
              </span>
            )}
            {isCompleted && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/50 text-emerald-400 font-extrabold text-xs">
                <CheckCircle2 className="w-3 h-3" />
                MATCH CONCLUDED
              </span>
            )}
            {match.status === 'WALKOVER' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/50 text-amber-300 font-extrabold text-xs">
                <AlertCircle className="w-3 h-3" />
                WALKOVER VICTORY
              </span>
            )}
            {match.status === 'UPCOMING' && (
              <span className="px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.1] text-[#A1A1AA] font-bold text-xs uppercase">
                SCHEDULED
              </span>
            )}

            {onOpenScoreModal && (
              <button
                type="button"
                onClick={() => onOpenScoreModal(match)}
                className="inline-flex items-center gap-1 text-xs font-bold text-white px-3 py-1 rounded-lg bg-[#C1121F] hover:bg-[#E63946] transition-all shadow-md"
              >
                <Edit3 className="w-3 h-3" />
                <span>Referee Scorecard</span>
              </button>
            )}
          </div>
        </div>

        {/* Schedule & Timezone */}
        <div className="flex items-center justify-between text-xs text-[#A1A1AA] mb-4 px-1 bg-black/40 py-2 rounded-lg border border-white/[0.04]">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#E63946]" />
            <span className="font-semibold text-white/90">{match.date}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-400" />
            <span className="font-mono font-bold text-white">{match.time}</span>
            <span className="text-[10px] text-[#71717A] uppercase font-bold">
              Asia/Colombo (GMT+5:30)
            </span>
          </div>
        </div>

        {/* Grand Final Duelists */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-3">
          {/* Team A: Upper Bracket Winner */}
          <div
            className={cn(
              'p-4 rounded-xl border flex flex-col justify-between gap-3 transition-all',
              teamAWon
                ? 'bg-gradient-to-b from-[#C1121F]/25 to-black/60 border-[#E63946] shadow-[0_0_25px_rgba(230,57,70,0.25)] ring-1 ring-[#E63946]'
                : teamALost
                ? 'bg-black/30 border-white/[0.04] opacity-40'
                : 'bg-[#121212] border-white/[0.08]'
            )}
          >
            <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
              <span className="uppercase tracking-wider font-bold text-[#E63946]">
                UPPER BRACKET
              </span>
              {teamAWon && (
                <span className="inline-flex items-center gap-1 text-amber-300 font-extrabold text-[10px] bg-amber-500/20 px-2 py-0.5 rounded">
                  <Crown className="w-3 h-3" />
                  CHAMPION
                </span>
              )}
            </div>

            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1 pr-2">
                <h4
                  className={cn(
                    'font-display text-base sm:text-lg font-black tracking-wide truncate',
                    teamAWon ? 'text-white' : teamALost ? 'text-[#71717A]' : 'text-white'
                  )}
                >
                  {match.teamA.name}
                </h4>
                <span className="text-[10px] text-[#71717A] block truncate">
                  {match.teamA.isDetermined ? 'Upper Bracket Final Victor' : 'Awaiting Match 03'}
                </span>
              </div>

              <div
                className={cn(
                  'w-12 h-12 rounded-xl flex items-center justify-center font-mono text-2xl font-black shrink-0 border',
                  teamAWon
                    ? 'bg-[#E63946] text-white border-white/20 shadow-md'
                    : isCompleted
                    ? 'bg-black/40 text-[#71717A] border-white/[0.05]'
                    : 'bg-white/[0.04] text-[#52525B] border-white/[0.05]'
                )}
              >
                {isCompleted ? match.scoreA : '-'}
              </div>
            </div>
          </div>

          {/* Team B: Lower Bracket Winner */}
          <div
            className={cn(
              'p-4 rounded-xl border flex flex-col justify-between gap-3 transition-all',
              teamBWon
                ? 'bg-gradient-to-b from-[#C1121F]/25 to-black/60 border-[#E63946] shadow-[0_0_25px_rgba(230,57,70,0.25)] ring-1 ring-[#E63946]'
                : teamBLost
                ? 'bg-black/30 border-white/[0.04] opacity-40'
                : 'bg-[#121212] border-white/[0.08]'
            )}
          >
            <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
              <span className="uppercase tracking-wider font-bold text-amber-400">
                LOWER BRACKET
              </span>
              {teamBWon && (
                <span className="inline-flex items-center gap-1 text-amber-300 font-extrabold text-[10px] bg-amber-500/20 px-2 py-0.5 rounded">
                  <Crown className="w-3 h-3" />
                  CHAMPION
                </span>
              )}
            </div>

            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1 pr-2">
                <h4
                  className={cn(
                    'font-display text-base sm:text-lg font-black tracking-wide truncate',
                    teamBWon ? 'text-white' : teamBLost ? 'text-[#71717A]' : 'text-white'
                  )}
                >
                  {match.teamB.name}
                </h4>
                <span className="text-[10px] text-[#71717A] block truncate">
                  {match.teamB.isDetermined ? 'Lower Bracket Final Victor' : 'Awaiting Match 05'}
                </span>
              </div>

              <div
                className={cn(
                  'w-12 h-12 rounded-xl flex items-center justify-center font-mono text-2xl font-black shrink-0 border',
                  teamBWon
                    ? 'bg-[#E63946] text-white border-white/20 shadow-md'
                    : isCompleted
                    ? 'bg-black/40 text-[#71717A] border-white/[0.05]'
                    : 'bg-white/[0.04] text-[#52525B] border-white/[0.05]'
                )}
              >
                {isCompleted ? match.scoreB : '-'}
              </div>
            </div>
          </div>
        </div>

        {/* Champion Crowning Presentation */}
        {isCompleted && champion && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-4 p-4 rounded-xl bg-gradient-to-r from-amber-500/20 via-[#C1121F]/30 to-amber-500/20 border border-amber-400/40 text-center flex flex-col items-center justify-center gap-1.5"
          >
            <div className="flex items-center gap-2 text-amber-300 font-extrabold text-xs uppercase tracking-[0.2em]">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>WHISPERS OF WAR 2026 CHAMPION</span>
              <Sparkles className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black font-display text-white tracking-wider uppercase">
              {champion.name}
            </div>
            <p className="text-xs text-amber-200/80 max-w-md">
              Crowned undisputed champions of the Whispers of War MLBB Championship.
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
};
