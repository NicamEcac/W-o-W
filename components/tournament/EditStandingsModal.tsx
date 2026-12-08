/**
 * WHISPERS OF WAR — ADMIN STANDINGS & POINTS OVERRIDE MODAL
 * Exclusively accessible to Super Admin and Match Admin.
 * Allows instant correction and manual override of:
 * - Points (PTS)
 * - Matches Played (P)
 * - Wins (W)
 * - Losses (L)
 * - Draws/Ties (D)
 * - Total Kills
 * - Round / Score Differential (RD)
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Sliders,
  CheckCircle2,
  RotateCcw,
  AlertTriangle,
  Trophy,
  Shield,
  Save,
  Flame,
} from 'lucide-react';
import { useTournamentData } from '@/lib/tournament/store';
import { safeRemoveItem } from '@/lib/storage/quotaManager';
import { useAdminStore } from '@/lib/admin/adminStore';
import { cn } from '@/lib/utils';

export interface EditStandingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EditStandingsModal: React.FC<EditStandingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { overallStandings } = useTournamentData();
  const { role } = useAdminStore();
  const isAdmin = Boolean(role === 'SUPER_ADMIN' || role === 'MATCH_ADMIN');

  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [points, setPoints] = useState<number>(0);
  const [played, setPlayed] = useState<number>(0);
  const [wins, setWins] = useState<number>(0);
  const [losses, setLosses] = useState<number>(0);
  const [draws, setDraws] = useState<number>(0);
  const [kills, setKills] = useState<number>(0);
  const [diff, setDiff] = useState<number>(0);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showResetConfirmModal, setShowResetConfirmModal] = useState<boolean>(false);
  const [resetConfirmStep, setResetConfirmStep] = useState<1 | 2>(1);

  // Initialize selected team
  useEffect(() => {
    if (isOpen && overallStandings.length > 0 && !selectedTeamId) {
      const first = overallStandings[0];
      setSelectedTeamId(first.teamId);
      setPoints(first.points);
      setPlayed(first.played);
      setWins(first.wins);
      setLosses(first.losses);
      setDraws(first.draws || 0);
      setKills(first.totalKills);
      setDiff(first.roundDifferential || 0);
    }
  }, [isOpen, overallStandings, selectedTeamId]);

  // When selected team changes, load their current values
  const handleSelectTeam = (id: string) => {
    setSelectedTeamId(id);
    setFeedback(null);
    const target = overallStandings.find((t) => t.teamId === id);
    if (target) {
      setPoints(target.points);
      setPlayed(target.played);
      setWins(target.wins);
      setLosses(target.losses);
      setDraws(target.draws || 0);
      setKills(target.totalKills);
      setDiff(target.roundDifferential || 0);
    }
  };

  if (!isOpen || !isAdmin) return null;

  const handleSave = () => {
    if (!selectedTeamId) return;
    try {
      const existing = localStorage.getItem('wow_standings_overrides_v1');
      const overrides = existing ? JSON.parse(existing) : {};

      overrides[selectedTeamId] = {
        points: Number(points),
        played: Number(played),
        wins: Number(wins),
        losses: Number(losses),
        draws: Number(draws),
        totalKills: Number(kills),
        roundDifferential: Number(diff),
      };

      localStorage.setItem('wow_standings_overrides_v1', JSON.stringify(overrides));
      window.dispatchEvent(new CustomEvent('wow_standings_updated'));
      window.dispatchEvent(new CustomEvent('wow_admin_state_changed'));
      window.dispatchEvent(new Event('storage'));

      const target = overallStandings.find((t) => t.teamId === selectedTeamId);
      setFeedback({
        type: 'success',
        message: `Standings overridden for ${target?.teamName || selectedTeamId}. Points table and group rankings recalculated.`,
      });
    } catch (e: any) {
      setFeedback({ type: 'error', message: e.message || 'Failed to save standings overrides.' });
    }
  };

  const handleResetAll = () => {
    try {
      safeRemoveItem('wow_standings_overrides_v1');
      window.dispatchEvent(new CustomEvent('wow_standings_updated'));
      window.dispatchEvent(new CustomEvent('wow_admin_state_changed'));
      window.dispatchEvent(new Event('storage'));

      const target = overallStandings.find((t) => t.teamId === selectedTeamId);
      if (target) {
        setPoints(target.points);
        setPlayed(target.played);
        setWins(target.wins);
        setLosses(target.losses);
        setDraws(target.draws || 0);
        setKills(target.totalKills);
        setDiff(target.roundDifferential || 0);
      }

      setFeedback({
        type: 'success',
        message: 'All manual standings overrides cleared. Recalculated directly from official match records.',
      });
    } catch (e: any) {
      setFeedback({ type: 'error', message: 'Failed to reset overrides.' });
    }
  };

  return (
    <div
      id="edit-standings-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in"
      onClick={onClose}
    >
      <div
        id="edit-standings-modal-card"
        className="relative w-full max-w-xl bg-[#0D0D0D] border border-white/[0.12] rounded-2xl p-6 sm:p-7 shadow-[0_20px_60px_rgba(0,0,0,0.9)] max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/[0.08] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pb-4 mb-5 border-b border-white/[0.08]">
          <div className="w-10 h-10 rounded-xl bg-[#C1121F]/20 border border-[#E63946]/40 flex items-center justify-center text-[#E63946] shrink-0">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-black text-base text-white uppercase tracking-wider">
                Edit Standings & Points Table
              </h3>
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-black uppercase">
                ADMIN ONLY
              </span>
            </div>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Super Admin can adjust points, matches, and stats at any time to rectify scores or penalties.
            </p>
          </div>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={cn(
              'p-3 mb-4 rounded-xl border text-xs flex items-center gap-2',
              feedback.type === 'success'
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-400'
                : 'bg-red-950/40 border-red-500/40 text-red-400'
            )}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Team Selector */}
        <div className="space-y-4">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA] block mb-1.5">
              Select Squad to Modify
            </label>
            <select
              value={selectedTeamId}
              onChange={(e) => handleSelectTeam(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#141414] border border-white/10 text-white font-semibold text-xs focus:border-[#E63946] focus:outline-none"
            >
              {overallStandings.map((t) => (
                <option key={`opt-${t.teamId}`} value={t.teamId}>
                  #{t.rank} • {t.teamName} [{t.teamTag}] {t.group ? `(Group ${t.group})` : ''} — {t.points} PTS
                </option>
              ))}
            </select>
          </div>

          {/* Form Grid */}
          <div className="p-4 rounded-xl bg-[#080808] border border-white/[0.06] space-y-4">
            <span className="text-[10px] text-[#71717A] uppercase font-bold tracking-widest block">
              Official Leaderboard Metrics
            </span>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-[10px] text-[#A1A1AA] uppercase font-bold block mb-1">
                  Points (PTS)
                </label>
                <input
                  type="number"
                  min={0}
                  value={points}
                  onChange={(e) => setPoints(parseInt(e.target.value, 10) || 0)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#141414] border border-white/10 text-white text-center font-bold text-sm focus:border-[#E63946]"
                />
              </div>

              <div>
                <label className="text-[10px] text-[#A1A1AA] uppercase font-bold block mb-1">
                  Played (P)
                </label>
                <input
                  type="number"
                  min={0}
                  value={played}
                  onChange={(e) => setPlayed(parseInt(e.target.value, 10) || 0)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#141414] border border-white/10 text-white text-center font-bold text-sm focus:border-[#E63946]"
                />
              </div>

              <div>
                <label className="text-[10px] text-[#A1A1AA] uppercase font-bold block mb-1">
                  Wins (W)
                </label>
                <input
                  type="number"
                  min={0}
                  value={wins}
                  onChange={(e) => setWins(parseInt(e.target.value, 10) || 0)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#141414] border border-white/10 text-white text-center font-bold text-sm focus:border-[#E63946]"
                />
              </div>

              <div>
                <label className="text-[10px] text-[#A1A1AA] uppercase font-bold block mb-1">
                  Losses (L)
                </label>
                <input
                  type="number"
                  min={0}
                  value={losses}
                  onChange={(e) => setLosses(parseInt(e.target.value, 10) || 0)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#141414] border border-white/10 text-white text-center font-bold text-sm focus:border-[#E63946]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/[0.04]">
              <div>
                <label className="text-[10px] text-[#A1A1AA] uppercase font-bold block mb-1">
                  Draws / Ties (D)
                </label>
                <input
                  type="number"
                  min={0}
                  value={draws}
                  onChange={(e) => setDraws(parseInt(e.target.value, 10) || 0)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#141414] border border-white/10 text-white text-center font-bold text-sm focus:border-[#E63946]"
                />
              </div>

              <div>
                <label className="text-[10px] text-[#A1A1AA] uppercase font-bold block mb-1">
                  Total Kills
                </label>
                <input
                  type="number"
                  min={0}
                  value={kills}
                  onChange={(e) => setKills(parseInt(e.target.value, 10) || 0)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#141414] border border-white/10 text-white text-center font-bold text-sm focus:border-[#E63946]"
                />
              </div>

              <div>
                <label className="text-[10px] text-[#A1A1AA] uppercase font-bold block mb-1">
                  Round Diff (RD)
                </label>
                <input
                  type="number"
                  value={diff}
                  onChange={(e) => setDiff(parseInt(e.target.value, 10) || 0)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#141414] border border-white/10 text-white text-center font-bold text-sm focus:border-[#E63946]"
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setResetConfirmStep(1);
                setShowResetConfirmModal(true);
              }}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-bold text-[#A1A1AA] hover:text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All Overrides</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#C1121F] hover:bg-[#D90429] text-white font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(193,18,31,0.4)] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Points Override</span>
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          RESET OVERRIDES CONFIRMATION MODAL (Asks Twice)
          ========================================================================= */}
      {showResetConfirmModal && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-red-500/40 rounded-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
            <div className="flex items-center gap-3 border-b border-white/[0.08] pb-3">
              <div className="w-9 h-9 rounded-xl bg-red-500/20 text-red-400 border border-red-500/40 flex items-center justify-center">
                <RotateCcw className="w-4 h-4 text-red-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white uppercase font-display">
                  {resetConfirmStep === 1
                    ? 'Reset All Standings Overrides?'
                    : 'Final Confirmation: Reset Overrides'}
                </h3>
                <span className="text-[10px] text-[#A1A1AA]">
                  Step {resetConfirmStep} of 2 confirmation
                </span>
              </div>
            </div>

            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              {resetConfirmStep === 1
                ? 'Are you sure you want to clear all manual point and kill overrides? Official group standings and overall leaderboards will be recalculated directly from recorded match results.'
                : 'FINAL WARNING: Are you ABSOLUTELY sure? All custom modifications to points, wins, round differential, and kills will be permanently erased. Click Yes, Clear Overrides Now to confirm.'}
            </p>

            <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowResetConfirmModal(false);
                  setResetConfirmStep(1);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>

              {resetConfirmStep === 1 ? (
                <button
                  type="button"
                  onClick={() => setResetConfirmStep(2)}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                >
                  Continue to Step 2
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    handleResetAll();
                    setShowResetConfirmModal(false);
                    setResetConfirmStep(1);
                  }}
                  className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-black uppercase tracking-wider shadow-[0_0_20px_rgba(220,38,38,0.7)] transition-all animate-pulse cursor-pointer"
                >
                  Yes, Clear Overrides Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
