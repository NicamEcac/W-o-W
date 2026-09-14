/**
 * WHISPERS OF WAR — MATCH DETAILS MODAL
 * Displays: Team A, Team B, Game scores, Series score, Kills, Match date, Match time, Winner, Loser
 * Features: Referee Scorecard / Simulator for live testing of automatic standings recalculation
 */

import React, { useState } from 'react';
import { TournamentMatch, GameScore, MatchStatus } from '@/types';
import {
  X,
  Calendar,
  Clock,
  Award,
  Swords,
  ShieldAlert,
  Flame,
  CheckCircle2,
  Edit3,
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { calculateMatchPoints } from '@/lib/tournament/scoring';
import { cn } from '@/lib/utils';

export interface MatchDetailsModalProps {
  match: TournamentMatch | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateMatch?: (updatedMatch: TournamentMatch) => void;
}

export const MatchDetailsModal: React.FC<MatchDetailsModalProps> = ({
  match,
  isOpen,
  onClose,
  onUpdateMatch,
}) => {
  const [showScoreEditor, setShowScoreEditor] = useState(false);
  const [editSeriesA, setEditSeriesA] = useState(match?.seriesScoreA ?? 0);
  const [editSeriesB, setEditSeriesB] = useState(match?.seriesScoreB ?? 0);
  const [editStatus, setEditStatus] = useState<MatchStatus>(match?.status ?? 'UPCOMING');
  const [editIsWalkover, setEditIsWalkover] = useState(match?.isWalkover ?? false);
  const [editWalkoverWinner, setEditWalkoverWinner] = useState(
    match?.walkoverWinnerId || match?.teamA.id || ''
  );
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Sync state when match prop changes
  React.useEffect(() => {
    if (match) {
      setEditSeriesA(match.seriesScoreA);
      setEditSeriesB(match.seriesScoreB);
      setEditStatus(match.status);
      setEditIsWalkover(match.status === 'WALKOVER' || !!match.isWalkover);
      setEditWalkoverWinner(match.walkoverWinnerId || match.winnerId || match.teamA.id);
      setFeedbackMsg(null);
    }
  }, [match]);

  if (!isOpen || !match) return null;

  const pointsInfo = calculateMatchPoints(match);
  const isCompleted = match.status === 'COMPLETED';
  const isWalkover = match.status === 'WALKOVER' || match.isWalkover;
  const isLive = match.status === 'LIVE';

  const winnerTeam = pointsInfo.winnerId
    ? pointsInfo.winnerId === match.teamA.id
      ? match.teamA
      : match.teamB
    : null;

  const loserTeam = pointsInfo.loserId
    ? pointsInfo.loserId === match.teamA.id
      ? match.teamA
      : match.teamB
    : null;

  // Handler for quick test presets
  const applyPreset = (scoreA: number, scoreB: number, status: MatchStatus, walkover = false) => {
    setEditSeriesA(scoreA);
    setEditSeriesB(scoreB);
    setEditStatus(status);
    setEditIsWalkover(walkover);
  };

  const handleSaveScore = () => {
    if (!onUpdateMatch) return;

    let nextStatus = editStatus;
    if (editIsWalkover) {
      nextStatus = 'WALKOVER';
    } else if (editSeriesA === 2 || editSeriesB === 2) {
      nextStatus = 'COMPLETED';
    }

    const winnerId = editIsWalkover
      ? editWalkoverWinner
      : editSeriesA > editSeriesB
      ? match.teamA.id
      : editSeriesB > editSeriesA
      ? match.teamB.id
      : undefined;

    const loserId = winnerId
      ? winnerId === match.teamA.id
        ? match.teamB.id
        : match.teamA.id
      : undefined;

    // Generate games if completed
    let updatedGames: GameScore[] = [...match.games];
    if (nextStatus === 'COMPLETED') {
      if (editSeriesA === 2 && editSeriesB === 0) {
        updatedGames = [
          { gameNumber: 1, scoreA: 19, scoreB: 11, duration: '14:20', winnerId: match.teamA.id },
          { gameNumber: 2, scoreA: 22, scoreB: 9, duration: '13:10', winnerId: match.teamA.id },
        ];
      } else if (editSeriesA === 0 && editSeriesB === 2) {
        updatedGames = [
          { gameNumber: 1, scoreA: 10, scoreB: 18, duration: '15:10', winnerId: match.teamB.id },
          { gameNumber: 2, scoreA: 8, scoreB: 21, duration: '12:45', winnerId: match.teamB.id },
        ];
      } else if (editSeriesA === 2 && editSeriesB === 1) {
        updatedGames = [
          { gameNumber: 1, scoreA: 12, scoreB: 17, duration: '16:05', winnerId: match.teamB.id },
          { gameNumber: 2, scoreA: 20, scoreB: 14, duration: '15:30', winnerId: match.teamA.id },
          { gameNumber: 3, scoreA: 18, scoreB: 12, duration: '14:40', winnerId: match.teamA.id },
        ];
      } else if (editSeriesA === 1 && editSeriesB === 2) {
        updatedGames = [
          { gameNumber: 1, scoreA: 19, scoreB: 13, duration: '15:50', winnerId: match.teamA.id },
          { gameNumber: 2, scoreA: 11, scoreB: 18, duration: '16:20', winnerId: match.teamB.id },
          { gameNumber: 3, scoreA: 14, scoreB: 20, duration: '17:10', winnerId: match.teamB.id },
        ];
      }
    }

    const totalKillsA = updatedGames.reduce((acc, g) => acc + (g.scoreA || 0), 0);
    const totalKillsB = updatedGames.reduce((acc, g) => acc + (g.scoreB || 0), 0);

    const updated: TournamentMatch = {
      ...match,
      seriesScoreA: editSeriesA,
      seriesScoreB: editSeriesB,
      status: nextStatus,
      isWalkover: editIsWalkover,
      walkoverWinnerId: editIsWalkover ? editWalkoverWinner : undefined,
      winnerId: winnerId,
      loserId: loserId,
      games: editIsWalkover ? [] : updatedGames,
      totalKillsA: editIsWalkover ? 0 : totalKillsA,
      totalKillsB: editIsWalkover ? 0 : totalKillsB,
      notes: editIsWalkover
        ? `Walkover awarded to ${editWalkoverWinner === match.teamA.id ? match.teamA.name : match.teamB.name} (2-0).`
        : match.notes,
    };

    onUpdateMatch(updated);
    setFeedbackMsg('Match updated! Standings recalculated automatically.');
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  return (
    <div
      id="match-details-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="match-details-card"
        className="relative w-full max-w-2xl bg-[#0B0B0B] border border-white/[0.1] rounded-2xl p-6 sm:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.9)] my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          id="close-match-modal-btn"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/[0.08] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header: Stage, Match Number, Format & Status */}
        <div className="flex flex-wrap items-center gap-2 mb-6 pb-4 border-b border-white/[0.06]">
          <span className="text-xs font-black font-display uppercase tracking-widest text-[#E63946]">
            {match.formattedMatchNumber || `MATCH ${match.matchNumber}`}
          </span>
          <span className="text-white/20">•</span>
          <span className="text-xs font-semibold text-[#A1A1AA] uppercase">
            {match.stageLabel}
          </span>
          <span className="text-white/20">•</span>
          <span className="text-xs font-bold px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-white">
            {match.format || 'BO3'}
          </span>

          <div className="ml-auto">
            {isLive && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E63946]/20 border border-[#E63946]/50 text-[11px] font-bold text-[#E63946] uppercase tracking-wider animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E63946]" />
                LIVE STREAMING
              </span>
            )}
            {isWalkover && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-purple-900/40 border border-purple-500/50 text-[11px] font-bold text-purple-300 uppercase tracking-wider">
                <ShieldAlert className="w-3.5 h-3.5" />
                OFFICIAL WALKOVER
              </span>
            )}
            {isCompleted && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-950/40 border border-emerald-500/40 text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                <CheckCircle2 className="w-3.5 h-3.5" />
                VERIFIED RESULT
              </span>
            )}
            {match.status === 'UPCOMING' && (
              <span className="text-xs font-bold uppercase tracking-wider text-[#A1A1AA] px-2 py-0.5 bg-white/[0.04] rounded border border-white/[0.06]">
                UPCOMING
              </span>
            )}
            {match.status === 'POSTPONED' && (
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400 px-2 py-0.5 bg-amber-950/40 rounded border border-amber-500/40">
                POSTPONED
              </span>
            )}
          </div>
        </div>

        {/* Head-to-Head Banner */}
        <div className="grid grid-cols-11 items-center gap-2 py-4 bg-[#0E0E0E] rounded-xl border border-white/[0.06] p-4 sm:p-6 mb-6">
          {/* Team A */}
          <div className="col-span-4 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-xl bg-[#18181B] border border-white/[0.1] flex items-center justify-center overflow-hidden mb-2 shadow-lg">
              {match.teamA.logoUrl ? (
                <img
                  src={match.teamA.logoUrl}
                  alt={match.teamA.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display font-black text-base text-white">
                  {match.teamA.initials || match.teamA.tag}
                </span>
              )}
            </div>
            <h3 className="font-display font-bold text-sm sm:text-base text-white leading-tight">
              {match.teamA.name}
            </h3>
            <span className="text-xs text-[#71717A] uppercase font-semibold">[{match.teamA.tag}]</span>
            {winnerTeam?.id === match.teamA.id && (
              <span className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-[10px] font-black text-emerald-400 uppercase">
                <Award className="w-3 h-3" /> WINNER
              </span>
            )}
            {loserTeam?.id === match.teamA.id && (
              <span className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.04] text-[10px] font-semibold text-[#71717A] uppercase">
                DEFEATED
              </span>
            )}
          </div>

          {/* Series Score Center */}
          <div className="col-span-3 flex flex-col items-center justify-center">
            <span className="text-[10px] font-bold text-[#A1A1AA] uppercase tracking-widest mb-1">
              SERIES SCORE
            </span>
            <div className="flex items-center gap-3 bg-[#050505] px-4 py-2 rounded-xl border border-white/[0.08] shadow-inner">
              <span
                className={cn(
                  'font-display text-3xl font-black',
                  winnerTeam?.id === match.teamA.id ? 'text-[#E63946]' : 'text-white'
                )}
              >
                {match.seriesScoreA}
              </span>
              <span className="text-[#52525B] font-black text-lg">:</span>
              <span
                className={cn(
                  'font-display text-3xl font-black',
                  winnerTeam?.id === match.teamB.id ? 'text-[#E63946]' : 'text-white'
                )}
              >
                {match.seriesScoreB}
              </span>
            </div>
            <span className="text-[10px] text-[#71717A] uppercase font-semibold mt-1">
              {match.format || 'BO3'}
            </span>
          </div>

          {/* Team B */}
          <div className="col-span-4 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-xl bg-[#18181B] border border-white/[0.1] flex items-center justify-center overflow-hidden mb-2 shadow-lg">
              {match.teamB.logoUrl ? (
                <img
                  src={match.teamB.logoUrl}
                  alt={match.teamB.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display font-black text-base text-white">
                  {match.teamB.initials || match.teamB.tag}
                </span>
              )}
            </div>
            <h3 className="font-display font-bold text-sm sm:text-base text-white leading-tight">
              {match.teamB.name}
            </h3>
            <span className="text-xs text-[#71717A] uppercase font-semibold">[{match.teamB.tag}]</span>
            {winnerTeam?.id === match.teamB.id && (
              <span className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-[10px] font-black text-emerald-400 uppercase">
                <Award className="w-3 h-3" /> WINNER
              </span>
            )}
            {loserTeam?.id === match.teamB.id && (
              <span className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.04] text-[10px] font-semibold text-[#71717A] uppercase">
                DEFEATED
              </span>
            )}
          </div>
        </div>

        {/* Match Date, Time & Metadata */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.06]">
            <span className="text-[10px] text-[#71717A] uppercase font-semibold block">MATCH DATE</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Calendar className="w-3.5 h-3.5 text-[#E63946]" />
              <span className="text-xs font-bold text-white">{match.displayDate || match.date}</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.06]">
            <span className="text-[10px] text-[#71717A] uppercase font-semibold block">MATCH TIME</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Clock className="w-3.5 h-3.5 text-[#E63946]" />
              <span className="text-xs font-bold text-white">{match.time} GMT+5:30</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.06]">
            <span className="text-[10px] text-[#71717A] uppercase font-semibold block">TOTAL KILLS</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Flame className="w-3.5 h-3.5 text-[#E63946]" />
              <span className="text-xs font-bold text-white">
                {match.totalKillsA} vs {match.totalKillsB}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.06]">
            <span className="text-[10px] text-[#71717A] uppercase font-semibold block">POINT RULING</span>
            <span className="text-xs font-bold text-[#A1A1AA] truncate block mt-0.5">
              {isCompleted || isWalkover ? pointsInfo.scoringRuleApplied : 'Pending'}
            </span>
          </div>
        </div>

        {/* Walkover Notice if applicable */}
        {isWalkover && (
          <div className="p-4 mb-6 rounded-xl bg-purple-950/20 border border-purple-500/30 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold text-purple-300 block uppercase">
                Official Walkover Decision
              </span>
              <p className="text-purple-200/80 mt-1">
                {match.notes ||
                  'The match was awarded as a walkover according to Infinity LK Esports Tournament Regulations. Winner is awarded a 2-0 score and +2 points.'}
              </p>
            </div>
          </div>
        )}

        {/* Game-by-Game Breakdown */}
        <div className="mb-6">
          <h4 className="text-xs font-bold font-display uppercase tracking-wider text-[#A1A1AA] mb-3 flex items-center gap-2">
            <Swords className="w-3.5 h-3.5 text-[#E63946]" />
            GAME-BY-GAME BREAKDOWN
          </h4>

          {match.games && match.games.length > 0 ? (
            <div className="flex flex-col gap-2">
              {match.games.map((g) => {
                const gameWinner =
                  g.winnerId === match.teamA.id ? match.teamA.name : match.teamB.name;
                return (
                  <div
                    key={g.gameNumber}
                    className="flex items-center justify-between p-3 rounded-lg bg-white/[0.02] border border-white/[0.06] text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-display font-black text-white px-2 py-0.5 rounded bg-white/[0.05]">
                        GAME {g.gameNumber}
                      </span>
                      {g.duration && (
                        <span className="text-[#71717A] flex items-center gap-1 text-[11px]">
                          <Clock className="w-3 h-3" /> {g.duration}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="font-mono text-sm font-bold">
                        <span
                          className={
                            g.winnerId === match.teamA.id ? 'text-white' : 'text-[#71717A]'
                          }
                        >
                          {g.scoreA} kills
                        </span>
                        <span className="text-[#52525B] mx-2">-</span>
                        <span
                          className={
                            g.winnerId === match.teamB.id ? 'text-white' : 'text-[#71717A]'
                          }
                        >
                          {g.scoreB} kills
                        </span>
                      </div>

                      <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-[#C1121F]/20 text-[#E63946] font-semibold text-[10px] uppercase">
                        Winner: {gameWinner}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-4 rounded-lg bg-white/[0.02] border border-white/[0.06] text-center text-xs text-[#71717A]">
              {isWalkover
                ? 'No games played. Walkover awarded 2-0 per official scoring rules.'
                : 'Individual game kill scorecards will populate upon match commencement.'}
            </div>
          )}
        </div>

        {/* Referee Scorecard & Result Simulator (Requirement #6 & #13) */}
        <div className="mt-4 pt-4 border-t border-white/[0.08]">
          <button
            id="toggle-score-editor-btn"
            type="button"
            onClick={() => setShowScoreEditor(!showScoreEditor)}
            className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.08] text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors"
          >
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#E63946]" />
              <span>TEST & VERIFY: REFEREE SCORE SIMULATOR (AUTO-CALCULATES STANDINGS)</span>
            </div>
            {showScoreEditor ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showScoreEditor && (
            <div className="mt-3 p-4 rounded-xl bg-[#080808] border border-[#C1121F]/30 flex flex-col gap-4 text-xs animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#A1A1AA]">
                  Modify series result to verify that standings recalculate automatically.
                </span>
                {feedbackMsg && (
                  <span className="text-[11px] font-bold text-emerald-400 animate-pulse">
                    {feedbackMsg}
                  </span>
                )}
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applyPreset(2, 0, 'COMPLETED', false)}
                  className="px-2.5 py-1 rounded bg-white/[0.05] hover:bg-[#C1121F]/20 hover:text-white border border-white/[0.1] text-[11px] font-semibold text-[#A1A1AA] transition-colors"
                >
                  2-0 (Team A Wins 3 pts)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(2, 1, 'COMPLETED', false)}
                  className="px-2.5 py-1 rounded bg-white/[0.05] hover:bg-[#C1121F]/20 hover:text-white border border-white/[0.1] text-[11px] font-semibold text-[#A1A1AA] transition-colors"
                >
                  2-1 (A: 2 pts, B: 1 pt)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(1, 2, 'COMPLETED', false)}
                  className="px-2.5 py-1 rounded bg-white/[0.05] hover:bg-[#C1121F]/20 hover:text-white border border-white/[0.1] text-[11px] font-semibold text-[#A1A1AA] transition-colors"
                >
                  1-2 (A: 1 pt, B: 2 pts)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(0, 2, 'COMPLETED', false)}
                  className="px-2.5 py-1 rounded bg-white/[0.05] hover:bg-[#C1121F]/20 hover:text-white border border-white/[0.1] text-[11px] font-semibold text-[#A1A1AA] transition-colors"
                >
                  0-2 (Team B Wins 3 pts)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(2, 0, 'WALKOVER', true)}
                  className="px-2.5 py-1 rounded bg-purple-950/40 hover:bg-purple-900/60 border border-purple-500/40 text-[11px] font-semibold text-purple-300 transition-colors"
                >
                  Walkover (Winner 2 pts)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(0, 0, 'UPCOMING', false)}
                  className="px-2.5 py-1 rounded bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[11px] text-[#71717A] transition-colors"
                >
                  Reset to Upcoming
                </button>
              </div>

              {/* Manual Input Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="text-[10px] text-[#71717A] uppercase font-bold block mb-1">
                    {match.teamA.name} Score
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={2}
                    value={editSeriesA}
                    onChange={(e) => setEditSeriesA(parseInt(e.target.value, 10) || 0)}
                    className="w-full h-9 rounded-lg bg-[#141414] border border-white/[0.1] px-3 text-white text-center font-bold"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-[#71717A] uppercase font-bold block mb-1">
                    {match.teamB.name} Score
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={2}
                    value={editSeriesB}
                    onChange={(e) => setEditSeriesB(parseInt(e.target.value, 10) || 0)}
                    className="w-full h-9 rounded-lg bg-[#141414] border border-white/[0.1] px-3 text-white text-center font-bold"
                  />
                </div>

                <div>
                  <button
                    id="save-match-score-btn"
                    type="button"
                    onClick={handleSaveScore}
                    className="w-full h-9 rounded-lg bg-[#C1121F] hover:bg-[#E63946] text-white font-bold uppercase tracking-wider text-xs transition-colors flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(193,18,31,0.4)]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Apply & Recalculate
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
