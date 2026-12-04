/**
 * WHISPERS OF WAR — REFEREE SCORE & SCHEDULE MODAL (Part 5)
 * Allows tournament administrators, referees, and organizers to:
 * - Update BO3 series scores (2-0, 2-1, walkover)
 * - Switch match status (UPCOMING, LIVE, COMPLETED, WALKOVER)
 * - Edit scheduled Date and Time (Asia/Colombo timezone)
 * - Reset match results with instant automatic progression recalculation
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Swords,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Radio,
  Save,
} from 'lucide-react';
import { BracketMatch, BracketMatchStatus } from '@/types/bracket';
import { useAdminStore } from '@/lib/admin/adminStore';
import { cn } from '@/lib/utils';

export interface BracketScoreModalProps {
  match: BracketMatch | null;
  isOpen: boolean;
  onClose: () => void;
  onSaveResult: (
    matchId: string,
    scoreA: number,
    scoreB: number,
    status: BracketMatchStatus,
    isWalkover?: boolean,
    walkoverWinnerId?: string
  ) => void;
  onSaveSchedule: (matchId: string, date: string, time: string) => void;
}

export const BracketScoreModal: React.FC<BracketScoreModalProps> = ({
  match,
  isOpen,
  onClose,
  onSaveResult,
  onSaveSchedule,
}) => {
  const [scoreA, setScoreA] = useState<number>(0);
  const [scoreB, setScoreB] = useState<number>(0);
  const [status, setStatus] = useState<BracketMatchStatus>('UPCOMING');
  const [isWalkover, setIsWalkover] = useState<boolean>(false);
  const [walkoverWinnerId, setWalkoverWinnerId] = useState<string>('');
  const [scheduledDate, setScheduledDate] = useState<string>('');
  const [scheduledTime, setScheduledTime] = useState<string>('');

  const { role } = useAdminStore();
  const isAdmin = Boolean(role === 'SUPER_ADMIN' || role === 'MATCH_ADMIN');

  useEffect(() => {
    if (match) {
      setScoreA(typeof match.scoreA === 'number' ? match.scoreA : 0);
      setScoreB(typeof match.scoreB === 'number' ? match.scoreB : 0);
      setStatus(match.status || 'UPCOMING');
      setIsWalkover(!!match.isWalkover);
      setWalkoverWinnerId(match.walkoverWinnerId || '');
      setScheduledDate(match.date || '');
      setScheduledTime(match.time || '');
    }
  }, [match]);

  if (!isOpen || !match || !isAdmin) return null;

  const handleApplyPreset = (
    sA: number,
    sB: number,
    st: BracketMatchStatus,
    walkover = false,
    winnerSlot?: 'A' | 'B'
  ) => {
    setScoreA(sA);
    setScoreB(sB);
    setStatus(st);
    setIsWalkover(walkover);
    if (walkover && winnerSlot) {
      const winnerId = winnerSlot === 'A' ? match.teamA.teamId : match.teamB.teamId;
      setWalkoverWinnerId(winnerId || '');
    } else {
      setWalkoverWinnerId('');
    }
  };

  const handleSave = () => {
    onSaveResult(match.id, scoreA, scoreB, status, isWalkover, walkoverWinnerId);
    if (scheduledDate || scheduledTime) {
      onSaveSchedule(match.id, scheduledDate || match.date, scheduledTime || match.time);
    }
    onClose();
  };

  const teamAName = match.teamA.name;
  const teamBName = match.teamB.name;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#0F0F0F] border border-[#C1121F]/40 shadow-[0_20px_60px_rgba(0,0,0,0.85)] p-6 overflow-hidden">
        {/* Top Crimson Accent */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#C1121F] via-[#E63946] to-[#C1121F]" />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#C1121F]/20 border border-[#E63946]/30 flex items-center justify-center text-[#E63946]">
              <Swords className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-[#E63946] uppercase tracking-wider block">
                REFEREE OFFICIAL SCORECARD
              </span>
              <h3 className="text-base font-bold font-display text-white">
                {match.formattedMatchNumber} • {match.roundName}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-[#A1A1AA] hover:text-white flex items-center justify-center transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Duelists Visual Summary */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06] flex flex-col gap-1">
            <span className="text-[10px] text-[#A1A1AA] font-bold uppercase tracking-wider">
              TEAM A
            </span>
            <span className="font-display text-sm font-bold text-white truncate">
              {teamAName}
            </span>
            <span className="text-[10px] text-[#71717A]">
              {match.teamA.seedText || match.teamA.sourcePlaceholder}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06] flex flex-col gap-1">
            <span className="text-[10px] text-[#A1A1AA] font-bold uppercase tracking-wider">
              TEAM B
            </span>
            <span className="font-display text-sm font-bold text-white truncate">
              {teamBName}
            </span>
            <span className="text-[10px] text-[#71717A]">
              {match.teamB.seedText || match.teamB.sourcePlaceholder}
            </span>
          </div>
        </div>

        {/* Quick Series Score Presets */}
        <div className="mb-5">
          <span className="text-xs font-bold text-[#A1A1AA] uppercase tracking-wider mb-2.5 block">
            Best of 3 Official Presets:
          </span>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleApplyPreset(2, 0, 'COMPLETED')}
              className={cn(
                'p-2.5 rounded-lg border text-left flex flex-col transition-all',
                scoreA === 2 && scoreB === 0 && status === 'COMPLETED' && !isWalkover
                  ? 'bg-[#C1121F]/20 border-[#E63946] text-white font-bold ring-1 ring-[#E63946]'
                  : 'bg-white/[0.03] border-white/[0.06] text-[#A1A1AA] hover:bg-white/[0.06]'
              )}
            >
              <span className="text-white font-bold">{teamAName} 2 - 0</span>
              <span className="text-[10px] text-[#71717A]">Clean Sweep (2-0)</span>
            </button>

            <button
              type="button"
              onClick={() => handleApplyPreset(0, 2, 'COMPLETED')}
              className={cn(
                'p-2.5 rounded-lg border text-left flex flex-col transition-all',
                scoreA === 0 && scoreB === 2 && status === 'COMPLETED' && !isWalkover
                  ? 'bg-[#C1121F]/20 border-[#E63946] text-white font-bold ring-1 ring-[#E63946]'
                  : 'bg-white/[0.03] border-white/[0.06] text-[#A1A1AA] hover:bg-white/[0.06]'
              )}
            >
              <span className="text-white font-bold">{teamBName} 2 - 0</span>
              <span className="text-[10px] text-[#71717A]">Clean Sweep (0-2)</span>
            </button>

            <button
              type="button"
              onClick={() => handleApplyPreset(2, 1, 'COMPLETED')}
              className={cn(
                'p-2.5 rounded-lg border text-left flex flex-col transition-all',
                scoreA === 2 && scoreB === 1 && status === 'COMPLETED' && !isWalkover
                  ? 'bg-[#C1121F]/20 border-[#E63946] text-white font-bold ring-1 ring-[#E63946]'
                  : 'bg-white/[0.03] border-white/[0.06] text-[#A1A1AA] hover:bg-white/[0.06]'
              )}
            >
              <span className="text-white font-bold">{teamAName} 2 - 1</span>
              <span className="text-[10px] text-[#71717A]">Decider Series (2-1)</span>
            </button>

            <button
              type="button"
              onClick={() => handleApplyPreset(1, 2, 'COMPLETED')}
              className={cn(
                'p-2.5 rounded-lg border text-left flex flex-col transition-all',
                scoreA === 1 && scoreB === 2 && status === 'COMPLETED' && !isWalkover
                  ? 'bg-[#C1121F]/20 border-[#E63946] text-white font-bold ring-1 ring-[#E63946]'
                  : 'bg-white/[0.03] border-white/[0.06] text-[#A1A1AA] hover:bg-white/[0.06]'
              )}
            >
              <span className="text-white font-bold">{teamBName} 2 - 1</span>
              <span className="text-[10px] text-[#71717A]">Decider Series (1-2)</span>
            </button>
          </div>
        </div>

        {/* Special Actions: Walkovers, Live & Reset */}
        <div className="flex flex-wrap gap-2 mb-5">
          <button
            type="button"
            onClick={() => handleApplyPreset(2, 0, 'WALKOVER', true, 'A')}
            className={cn(
              'px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all',
              isWalkover && scoreA === 2
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                : 'bg-white/[0.03] border-white/[0.06] text-[#A1A1AA] hover:text-white'
            )}
          >
            Walkover: {teamAName}
          </button>

          <button
            type="button"
            onClick={() => handleApplyPreset(0, 2, 'WALKOVER', true, 'B')}
            className={cn(
              'px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all',
              isWalkover && scoreB === 2
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                : 'bg-white/[0.03] border-white/[0.06] text-[#A1A1AA] hover:text-white'
            )}
          >
            Walkover: {teamBName}
          </button>

          <button
            type="button"
            onClick={() => handleApplyPreset(0, 0, 'LIVE')}
            className={cn(
              'px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition-all',
              status === 'LIVE'
                ? 'bg-[#E63946]/20 border-[#E63946] text-[#E63946]'
                : 'bg-white/[0.03] border-white/[0.06] text-[#A1A1AA] hover:text-white'
            )}
          >
            <Radio className="w-3 h-3" />
            Set Live
          </button>

          <button
            type="button"
            onClick={() => handleApplyPreset(0, 0, 'UPCOMING')}
            className={cn(
              'px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 text-[#71717A] hover:text-white transition-all ml-auto',
              status === 'UPCOMING'
                ? 'bg-white/[0.08] border-white/[0.15] text-white'
                : 'bg-white/[0.03] border-white/[0.06]'
            )}
          >
            <RotateCcw className="w-3 h-3" />
            Reset Match
          </button>
        </div>

        {/* Schedule & Timezone Editor */}
        <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06] mb-5">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA] mb-2 font-bold uppercase tracking-wider">
            <span>Schedule (Asia/Colombo)</span>
            <span className="text-[10px] text-[#71717A]">GMT+5:30</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-[#71717A] block mb-1">Date</label>
              <input
                type="text"
                value={scheduledDate || ''}
                onChange={(e) => setScheduledDate(e.target.value)}
                placeholder="OCT 01, 2026"
                className="w-full bg-[#161616] border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#E63946]"
              />
            </div>
            <div>
              <label className="text-[11px] text-[#71717A] block mb-1">Time</label>
              <input
                type="text"
                value={scheduledTime || ''}
                onChange={(e) => setScheduledTime(e.target.value)}
                placeholder="17:00"
                className="w-full bg-[#161616] border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#E63946]"
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-[#A1A1AA] hover:text-white transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-[#C1121F] hover:bg-[#E63946] text-xs font-bold text-white inline-flex items-center gap-1.5 shadow-lg shadow-[#C1121F]/30 transition-all"
          >
            <Save className="w-3.5 h-3.5" />
            Apply Result & Advance Bracket
          </button>
        </div>
      </div>
    </div>
  );
};
