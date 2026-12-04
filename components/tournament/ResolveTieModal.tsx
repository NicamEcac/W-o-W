/**
 * WHISPERS OF WAR — OFFICIAL TIE BREAK RESOLUTION MODAL
 * Implements Section 5 of Tournament Rules Specification:
 * Option 1 — Sudden Death Match (Preferred): BO1 tiebreaker match, 0 points/kills awarded to standings.
 * Option 2 — Coin Toss (By Mutual Team Agreement): Randomly generates Heads/Tails, records winner,
 *             logs in audit trail, marks qualification as "Resolved by Coin Toss", super admin can override.
 */

import React, { useState } from 'react';
import {
  ShieldAlert,
  Swords,
  Coins,
  CheckCircle2,
  X,
  AlertTriangle,
  Sparkles,
  HelpCircle,
  FileCheck2,
} from 'lucide-react';
import { useAdminStore } from '@/lib/admin/adminStore';
import { useTournamentData } from '@/lib/tournament/store';
import { cn } from '@/lib/utils';

interface ResolveTieModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultGroup?: 'A' | 'B' | 'C' | 'D';
}

export const ResolveTieModal: React.FC<ResolveTieModalProps> = ({
  isOpen,
  onClose,
  defaultGroup = 'A',
}) => {
  const { standings } = useTournamentData();
  const { createTiebreakerMatch, resolveTieByCoinToss, role } = useAdminStore();

  const [selectedGroup, setSelectedGroup] = useState<'A' | 'B' | 'C' | 'D'>(defaultGroup);
  const [resolutionMode, setResolutionMode] = useState<'SUDDEN_DEATH' | 'COIN_TOSS'>('SUDDEN_DEATH');
  const [teamAId, setTeamAId] = useState('');
  const [teamBId, setTeamBId] = useState('');
  const [mutualAgreementConfirmed, setMutualAgreementConfirmed] = useState(false);

  // Coin Toss States
  const [isFlipping, setIsFlipping] = useState(false);
  const [coinResult, setCoinResult] = useState<'HEADS' | 'TAILS' | null>(null);
  const [selectedWinnerId, setSelectedWinnerId] = useState<string>('');
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const isAdmin = Boolean(role === 'SUPER_ADMIN' || role === 'MATCH_ADMIN');
  if (!isOpen || !isAdmin) return null;

  const groupTeams = standings[selectedGroup] || [];

  // Automatically preselect tied teams if any exist
  const tiedTeamsList = groupTeams.map((t) => ({
    id: t.teamId,
    name: t.teamName,
    points: t.points,
    rank: t.rank,
  }));

  const handleGroupChange = (grp: 'A' | 'B' | 'C' | 'D') => {
    setSelectedGroup(grp);
    setTeamAId('');
    setTeamBId('');
    setCoinResult(null);
    setSelectedWinnerId('');
    setActionNotice(null);
  };

  const handleFlipCoin = () => {
    if (!mutualAgreementConfirmed) {
      setActionNotice({
        type: 'error',
        message: 'Mutual agreement from both team captains is strictly required before flipping the coin.',
      });
      return;
    }
    if (!teamAId || !teamBId || teamAId === teamBId) {
      setActionNotice({
        type: 'error',
        message: 'Please select two distinct squads involved in the tie.',
      });
      return;
    }

    setIsFlipping(true);
    setActionNotice(null);

    setTimeout(() => {
      const outcome: 'HEADS' | 'TAILS' = Math.random() > 0.5 ? 'HEADS' : 'TAILS';
      // Heads awards Team A, Tails awards Team B by default
      const winner = outcome === 'HEADS' ? teamAId : teamBId;
      setCoinResult(outcome);
      setSelectedWinnerId(winner);
      setIsFlipping(false);
    }, 1200);
  };

  const handleSubmit = () => {
    if (!teamAId || !teamBId || teamAId === teamBId) {
      setActionNotice({ type: 'error', message: 'Please select two distinct tied squads.' });
      return;
    }

    if (resolutionMode === 'SUDDEN_DEATH') {
      const res = createTiebreakerMatch(selectedGroup, teamAId, teamBId, 'BO1');
      if (res.success) {
        setActionNotice({
          type: 'success',
          message: `Sudden Death BO1 Tiebreaker successfully scheduled for Group ${selectedGroup}! (0 pts awarded • Winner advances).`,
        });
        setTimeout(() => {
          onClose();
        }, 2000);
      } else {
        setActionNotice({ type: 'error', message: res.error || 'Failed to create tiebreaker match' });
      }
    } else {
      if (!mutualAgreementConfirmed) {
        setActionNotice({
          type: 'error',
          message: 'Both captains must confirm mutual agreement for Coin Toss.',
        });
        return;
      }
      if (!coinResult) {
        setActionNotice({ type: 'error', message: 'Please flip the coin to determine the outcome.' });
        return;
      }
      if (!selectedWinnerId) {
        setActionNotice({ type: 'error', message: 'Please select or confirm the winning squad.' });
        return;
      }

      const loserId = selectedWinnerId === teamAId ? teamBId : teamAId;
      const res = resolveTieByCoinToss({
        group: selectedGroup,
        teamAId,
        teamBId,
        winnerId: selectedWinnerId,
        loserId,
        coinSide: coinResult,
        confirmedByBothCaptains: mutualAgreementConfirmed,
        notes: `Super Admin confirmed mutual agreement resolution on Group ${selectedGroup}`,
      });

      if (res.success) {
        setActionNotice({
          type: 'success',
          message: `Tie resolved by Coin Toss (${coinResult})! Result recorded in official Tournament Audit Log. Qualification updated without modifying points or statistics.`,
        });
        setTimeout(() => {
          onClose();
        }, 2200);
      } else {
        setActionNotice({ type: 'error', message: res.error || 'Failed to record coin toss result.' });
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl max-w-lg w-full p-6 space-y-5 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#C1121F]/20 border border-[#E63946]/40 flex items-center justify-center text-[#E63946]">
              <Coins className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase font-display tracking-wider">
                RESOLVE TOURNAMENT TIE
              </h3>
              <p className="text-[11px] text-[#A1A1AA]">
                Official Whispers of War Tie-Break Protocol (Super Admin)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-[#71717A] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Group Selector */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider block">
            Select Tournament Group
          </label>
          <div className="grid grid-cols-4 gap-2">
            {(['A', 'B', 'C', 'D'] as const).map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => handleGroupChange(grp)}
                className={cn(
                  'py-2 rounded-xl text-xs font-bold transition-all border',
                  selectedGroup === grp
                    ? 'bg-[#C1121F] border-[#E63946] text-white shadow-[0_0_12px_rgba(193,18,31,0.4)]'
                    : 'bg-[#141414] border-white/[0.08] text-[#A1A1AA] hover:text-white'
                )}
              >
                Group {grp}
              </button>
            ))}
          </div>
        </div>

        {/* Select Tied Squads */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] text-[#71717A] uppercase font-bold block mb-1">
              Tied Squad #1
            </label>
            <select
              value={teamAId}
              onChange={(e) => {
                setTeamAId(e.target.value);
                setCoinResult(null);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-xs font-semibold text-white focus:outline-none focus:border-[#E63946]"
            >
              <option value="">-- Select Team 1 --</option>
              {tiedTeamsList.map((t) => (
                <option key={`tie-t1-${t.id}`} value={t.id} disabled={t.id === teamBId}>
                  {t.name} ({t.points} pts • #{t.rank})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] text-[#71717A] uppercase font-bold block mb-1">
              Tied Squad #2
            </label>
            <select
              value={teamBId}
              onChange={(e) => {
                setTeamBId(e.target.value);
                setCoinResult(null);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-xs font-semibold text-white focus:outline-none focus:border-[#E63946]"
            >
              <option value="">-- Select Team 2 --</option>
              {tiedTeamsList.map((t) => (
                <option key={`tie-t2-${t.id}`} value={t.id} disabled={t.id === teamAId}>
                  {t.name} ({t.points} pts • #{t.rank})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Procedure Selector */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider block">
            Official Tie-Break Procedure
          </label>
          <div className="space-y-2.5">
            {/* Option 1: Sudden Death */}
            <div
              onClick={() => setResolutionMode('SUDDEN_DEATH')}
              className={cn(
                'p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3',
                resolutionMode === 'SUDDEN_DEATH'
                  ? 'bg-[#C1121F]/15 border-[#E63946]/50 shadow-[0_0_12px_rgba(230,57,70,0.15)] ring-1 ring-[#E63946]/40'
                  : 'bg-[#141414] border-white/[0.08] hover:border-white/20'
              )}
            >
              <div className="pt-0.5">
                <input
                  type="radio"
                  checked={resolutionMode === 'SUDDEN_DEATH'}
                  onChange={() => setResolutionMode('SUDDEN_DEATH')}
                  className="accent-[#E63946] w-4 h-4 cursor-pointer"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white uppercase">
                    Option 1 — Sudden Death Match (Preferred)
                  </span>
                  <span className="text-[9px] font-bold font-mono px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    BO1
                  </span>
                </div>
                <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                  A single BO1 tiebreaker match is played between the tied teams. The winner advances or receives the higher seed. Marked as <strong>TIEBREAKER</strong>. Does not award tournament points or affect overall standings stats.
                </p>
              </div>
            </div>

            {/* Option 2: Coin Toss */}
            <div
              onClick={() => setResolutionMode('COIN_TOSS')}
              className={cn(
                'p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3',
                resolutionMode === 'COIN_TOSS'
                  ? 'bg-amber-500/15 border-amber-500/50 shadow-[0_0_12px_rgba(245,158,11,0.15)] ring-1 ring-amber-500/40'
                  : 'bg-[#141414] border-white/[0.08] hover:border-white/20'
              )}
            >
              <div className="pt-0.5">
                <input
                  type="radio"
                  checked={resolutionMode === 'COIN_TOSS'}
                  onChange={() => setResolutionMode('COIN_TOSS')}
                  className="accent-amber-400 w-4 h-4 cursor-pointer"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white uppercase">
                    Option 2 — Coin Toss (By Mutual Team Agreement)
                  </span>
                  <span className="text-[9px] font-bold font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    MUTUAL CONSENT
                  </span>
                </div>
                <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                  If both team captains request and agree, the Super Admin may resolve the tie with an auditable coin toss. Recorded in audit log without points or kills awarded.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Coin Toss Specific Interface */}
        {resolutionMode === 'COIN_TOSS' && (
          <div className="p-4 rounded-xl bg-[#161616] border border-amber-500/30 space-y-4 animate-in fade-in duration-200">
            {/* Mutual Agreement Checkbox */}
            <label className="flex items-start gap-2.5 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={mutualAgreementConfirmed}
                onChange={(e) => setMutualAgreementConfirmed(e.target.checked)}
                className="mt-0.5 accent-amber-400 w-4 h-4 cursor-pointer rounded"
              />
              <span className="text-[#E4E4E7] font-semibold leading-relaxed">
                Both team captains have officially requested and mutually agreed to resolve this tie via coin toss instead of playing a tiebreaker match.
              </span>
            </label>

            {/* Coin Flip Action Area */}
            <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-black/40 border border-white/[0.06] gap-3">
              <div
                className={cn(
                  'w-16 h-16 rounded-full border-2 border-amber-400 flex items-center justify-center font-display font-black text-sm tracking-wider shadow-[0_0_20px_rgba(251,191,36,0.3)] transition-all',
                  isFlipping
                    ? 'animate-spin bg-amber-500/30 text-amber-200'
                    : coinResult
                    ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-black'
                    : 'bg-amber-950/40 text-amber-400'
                )}
              >
                {isFlipping ? '...' : coinResult ? coinResult : 'COIN'}
              </div>

              <button
                type="button"
                onClick={handleFlipCoin}
                disabled={isFlipping || !mutualAgreementConfirmed}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition-all shadow-[0_0_15px_rgba(245,158,11,0.4)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>{isFlipping ? 'Flipping Coin...' : coinResult ? 'Flip Again' : 'Flip Official Tournament Coin'}</span>
              </button>

              {coinResult && (
                <div className="text-center space-y-1">
                  <span className="text-xs text-amber-300 font-bold block">
                    Coin Result: <strong>{coinResult}</strong>
                  </span>
                  <span className="text-[11px] text-[#A1A1AA] block">
                    Winner:{' '}
                    <strong className="text-white">
                      {tiedTeamsList.find((t) => t.id === selectedWinnerId)?.name || 'Determined'}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            {/* Super Admin manual override capability as required by spec */}
            {coinResult && (
              <div className="space-y-1.5 pt-2 border-t border-white/[0.08]">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#A1A1AA] uppercase">
                    Super Admin Winner Override
                  </span>
                  <span className="text-[10px] text-amber-400">Admin Discretion</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedWinnerId(teamAId)}
                    className={cn(
                      'p-2 rounded-lg text-xs font-bold border transition-colors truncate',
                      selectedWinnerId === teamAId
                        ? 'bg-amber-500 text-black border-amber-400'
                        : 'bg-[#1E1E1E] text-white border-white/10 hover:border-white/20'
                    )}
                  >
                    Award: {tiedTeamsList.find((t) => t.id === teamAId)?.name || 'Team 1'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedWinnerId(teamBId)}
                    className={cn(
                      'p-2 rounded-lg text-xs font-bold border transition-colors truncate',
                      selectedWinnerId === teamBId
                        ? 'bg-amber-500 text-black border-amber-400'
                        : 'bg-[#1E1E1E] text-white border-white/10 hover:border-white/20'
                    )}
                  >
                    Award: {tiedTeamsList.find((t) => t.id === teamBId)?.name || 'Team 2'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Status Notice */}
        {actionNotice && (
          <div
            className={cn(
              'p-3 rounded-xl text-xs flex items-center gap-2',
              actionNotice.type === 'success'
                ? 'bg-emerald-950/40 border border-emerald-500/40 text-emerald-300'
                : 'bg-red-950/40 border border-red-500/40 text-red-300'
            )}
          >
            {actionNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{actionNotice.message}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-xs font-bold text-[#A1A1AA] hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className={cn(
              'px-5 py-2 rounded-xl text-xs font-bold text-white transition-all shadow-md flex items-center gap-1.5',
              resolutionMode === 'SUDDEN_DEATH'
                ? 'bg-[#C1121F] hover:bg-[#D90429] shadow-[0_0_15px_rgba(193,18,31,0.4)]'
                : 'bg-amber-600 hover:bg-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.4)]'
            )}
          >
            {resolutionMode === 'SUDDEN_DEATH' ? (
              <>
                <Swords className="w-3.5 h-3.5" />
                <span>Schedule Sudden Death BO1</span>
              </>
            ) : (
              <>
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Confirm & Record Coin Toss</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
