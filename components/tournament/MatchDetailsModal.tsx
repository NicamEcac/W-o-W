/**
 * WHISPERS OF WAR — MATCH DETAILS MODAL
 * Refactored for Patch 11:
 * - Upcoming / Published matches hide scorecards completely and display only:
 *   Team A, Team B, Match Stage, Format, Date, Time, Status = Published.
 * - Match Completion Workflow: Admin clicks "Mark as Completed" to reveal Result Entry section.
 * - Super Admin full authority: Edit, Unpublish, Duplicate, Move Stage, Delete Match (with confirmation).
 * - Automatic update of standings, brackets, kill totals, and winner/loser email dispatch.
 */

import React, { useState, useEffect } from 'react';
import { TournamentMatch, GameScore, MatchStatus, TournamentStage, MatchFormat } from '@/types';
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
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  MapPin,
  Trash2,
  Copy,
  EyeOff,
  MoveRight,
  AlertTriangle,
  RotateCcw,
  Users,
} from 'lucide-react';
import { calculateMatchPoints } from '@/lib/tournament/scoring';
import { OFFICIAL_TEAMS } from '@/lib/tournament/scheduleData';
import { useAdminStore } from '@/lib/admin/adminStore';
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
  const {
    role,
    saveMatchResult,
    deleteMatch,
    unpublishMatch,
    duplicateMatch,
    moveMatchStage,
    updateMatchDetails,
    changeMatchTeams,
    registrations,
  } = useAdminStore();

  // Workflow states
  const [showResultEntry, setShowResultEntry] = useState(false);
  const [showSuperAdminTools, setShowSuperAdminTools] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Result entry fields (Requirement 4)
  const [scoreA, setScoreA] = useState<number>(0);
  const [scoreB, setScoreB] = useState<number>(0);
  const [winnerTeamId, setWinnerTeamId] = useState<string>('');
  const [killsA, setKillsA] = useState<number>(0);
  const [killsB, setKillsB] = useState<number>(0);
  const [isWalkover, setIsWalkover] = useState<boolean>(false);
  const [isTiebreaker, setIsTiebreaker] = useState<boolean>(false);

  // Super admin edit fields
  const [editDate, setEditDate] = useState<string>('');
  const [editTime, setEditTime] = useState<string>('');
  const [editVenue, setEditVenue] = useState<string>('');
  const [editStage, setEditStage] = useState<TournamentStage>('GROUP_STAGE');
  const [editTeamAId, setEditTeamAId] = useState<string>('');
  const [editTeamBId, setEditTeamBId] = useState<string>('');
  const [isUpdatingTeams, setIsUpdatingTeams] = useState(false);

  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync state when match prop changes
  useEffect(() => {
    if (match) {
      setScoreA(match.seriesScoreA || 0);
      setScoreB(match.seriesScoreB || 0);
      setWinnerTeamId(match.winnerId || (match.seriesScoreA > match.seriesScoreB ? match.teamA.id : match.teamB.id));
      setKillsA(match.totalKillsA || 0);
      setKillsB(match.totalKillsB || 0);
      setIsWalkover(match.status === 'WALKOVER' || !!match.isWalkover);
      setIsTiebreaker(match.isTiebreaker || false);

      setEditDate(match.date || '');
      setEditTime(match.time || '18:00');
      setEditVenue(match.venue || 'Infinity Esports Arena');
      setEditStage(match.stage || 'GROUP_STAGE');
      setEditTeamAId(match.teamA.id || '');
      setEditTeamBId(match.teamB.id || '');

      setShowResultEntry(false);
      setShowDeleteConfirm(false);
      setFeedbackMsg(null);
    }
  }, [match]);

  // List of all squads available for Super Admin to assign/change (Unconditional hook call)
  const availableSquads = React.useMemo(() => {
    const list: { id: string; name: string; tag?: string }[] = [];
    const seen = new Set<string>();

    // Current match teams first
    if (match?.teamA?.id) {
      seen.add(match.teamA.id);
      list.push({ id: match.teamA.id, name: match.teamA.name, tag: match.teamA.tag });
    }
    if (match?.teamB?.id && !seen.has(match.teamB.id)) {
      seen.add(match.teamB.id);
      list.push({ id: match.teamB.id, name: match.teamB.name, tag: match.teamB.tag });
    }

    // Approved or under review registrations
    registrations.forEach((r) => {
      const id = r.registrationId;
      if (!seen.has(id)) {
        seen.add(id);
        list.push({
          id,
          name: r.teamName,
          tag: r.clanName || r.teamName.slice(0, 3).toUpperCase(),
        });
      }
    });

    // Official 16 tournament teams
    OFFICIAL_TEAMS.forEach((ot) => {
      if (!seen.has(ot.id) && !seen.has(ot.name.toLowerCase())) {
        seen.add(ot.id);
        list.push({
          id: ot.id,
          name: ot.name,
          tag: ot.tag,
        });
      }
    });

    return list;
  }, [match, registrations]);

  if (!isOpen || !match) return null;

  const isCompleted = match.status === 'COMPLETED' || match.status === 'WALKOVER';
  const isLive = match.status === 'LIVE';
  const isDraft = match.status === 'DRAFT';
  const isPublished = match.isPublished || match.status === 'PUBLISHED';
  const isSuperAdmin = role === 'SUPER_ADMIN';
  const isAdmin = Boolean(role);

  const pointsInfo = calculateMatchPoints(match);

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

  // Handle saving match result (Requirement 4 & 5)
  const handleSaveResult = async () => {
    setIsSubmitting(true);
    setFeedbackMsg(null);

    const decidedWinner = isWalkover
      ? winnerTeamId || match.teamA.id
      : scoreA > scoreB
      ? match.teamA.id
      : scoreB > scoreA
      ? match.teamB.id
      : winnerTeamId || match.teamA.id;

    const games: GameScore[] = isWalkover
      ? []
      : [
          {
            gameNumber: 1,
            scoreA: killsA,
            scoreB: killsB,
            winnerId: decidedWinner,
            duration: '15:00',
          },
        ];

    const res = saveMatchResult(match.id, {
      scoreA,
      scoreB,
      winnerId: decidedWinner,
      isWalkover,
      walkoverWinnerId: isWalkover ? decidedWinner : undefined,
      totalKillsA: isWalkover ? 0 : killsA,
      totalKillsB: isWalkover ? 0 : killsB,
      games,
      isTiebreaker,
      notes: isWalkover
        ? `Walkover awarded to ${decidedWinner === match.teamA.id ? match.teamA.name : match.teamB.name}`
        : match.notes,
    });

    if (res.success) {
      setFeedbackMsg({
        type: 'success',
        text: 'Match marked as Completed! Results, standings, and winner/loser emails dispatched.',
      });
      setShowResultEntry(false);
      if (onUpdateMatch) {
        onUpdateMatch({
          ...match,
          seriesScoreA: scoreA,
          seriesScoreB: scoreB,
          status: isWalkover ? 'WALKOVER' : 'COMPLETED',
          winnerId: decidedWinner,
          loserId: decidedWinner === match.teamA.id ? match.teamB.id : match.teamA.id,
          totalKillsA: isWalkover ? 0 : killsA,
          totalKillsB: isWalkover ? 0 : killsB,
          isWalkover,
          isTiebreaker,
        });
      }
    } else {
      setFeedbackMsg({ type: 'error', text: res.error || 'Failed to save match result.' });
    }
    setIsSubmitting(false);
  };

  // Super Admin: Update match schedule details
  const handleUpdateSchedule = () => {
    const res = updateMatchDetails(match.id, {
      date: editDate,
      displayDate: editDate ? new Date(editDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase() : match.displayDate,
      time: editTime,
      venue: editVenue,
    });
    if (res.success) {
      setFeedbackMsg({ type: 'success', text: 'Match schedule updated successfully.' });
      if (onUpdateMatch && res.match) onUpdateMatch(res.match);
    } else {
      setFeedbackMsg({ type: 'error', text: res.error || 'Failed to update match schedule.' });
    }
  };

  // Super Admin: Unpublish
  const handleUnpublish = () => {
    const res = unpublishMatch(match.id);
    if (res.success) {
      setFeedbackMsg({ type: 'success', text: 'Match unpublished and reverted to DRAFT.' });
      if (onUpdateMatch) onUpdateMatch({ ...match, isPublished: false, status: 'DRAFT' });
    } else {
      setFeedbackMsg({ type: 'error', text: res.error || 'Failed to unpublish match.' });
    }
  };

  // Super Admin: Duplicate
  const handleDuplicate = () => {
    const res = duplicateMatch(match.id);
    if (res.success) {
      setFeedbackMsg({ type: 'success', text: `Match duplicated as ${res.match?.formattedMatchNumber}!` });
    } else {
      setFeedbackMsg({ type: 'error', text: res.error || 'Failed to duplicate match.' });
    }
  };

  // Super Admin: Move Stage
  const handleMoveStage = (newStage: TournamentStage) => {
    const res = moveMatchStage(match.id, newStage);
    if (res.success) {
      setFeedbackMsg({ type: 'success', text: `Moved match to ${newStage}` });
      if (onUpdateMatch) onUpdateMatch({ ...match, stage: newStage });
    } else {
      setFeedbackMsg({ type: 'error', text: res.error || 'Failed to move match stage.' });
    }
  };

  // Super Admin: Update Playing Squads
  const handleUpdateTeams = () => {
    if (!isSuperAdmin) {
      setFeedbackMsg({ type: 'error', text: 'Permission Denied: Only Super Admin can change playing squads.' });
      return;
    }
    if (!editTeamAId || !editTeamBId) {
      setFeedbackMsg({ type: 'error', text: 'Please select both Team A and Team B.' });
      return;
    }
    if (editTeamAId === editTeamBId) {
      setFeedbackMsg({ type: 'error', text: 'Team A and Team B cannot be the same squad.' });
      return;
    }
    setIsUpdatingTeams(true);
    const res = changeMatchTeams(match.id, editTeamAId, editTeamBId);
    setIsUpdatingTeams(false);
    if (res.success) {
      setFeedbackMsg({ type: 'success', text: 'Playing squads updated successfully!' });
      const tA = availableSquads.find((s) => s.id === editTeamAId);
      const tB = availableSquads.find((s) => s.id === editTeamBId);
      if (tA && tB && onUpdateMatch) {
        onUpdateMatch({
          ...match,
          teamA: { ...match.teamA, id: tA.id, name: tA.name, tag: tA.tag },
          teamB: { ...match.teamB, id: tB.id, name: tB.name, tag: tB.tag },
        });
      }
    } else {
      setFeedbackMsg({ type: 'error', text: res.error || 'Failed to update squads.' });
    }
  };

  // Super Admin: Delete Match (Confirmation Required)
  const handleDeleteMatch = () => {
    if (!isSuperAdmin) {
      setFeedbackMsg({ type: 'error', text: 'Permission Denied: Match Admins cannot delete matches. Only Super Admin can delete.' });
      return;
    }
    const res = deleteMatch(match.id);
    if (res.success) {
      onClose();
    } else {
      setFeedbackMsg({ type: 'error', text: res.error || 'Failed to delete match.' });
      setShowDeleteConfirm(false);
    }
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
            {match.stageLabel || match.stage}
          </span>
          <span className="text-white/20">•</span>
          <span className="text-xs font-bold px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-white">
            {match.format || 'BO3'}
          </span>

          <div className="ml-auto flex items-center gap-2">
            {isLive && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[2px] bg-[#E63946]/20 border border-[#E63946]/50 text-[11px] font-bold text-[#E63946] uppercase tracking-wider animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E63946]" />
                LIVE
              </span>
            )}
            {match.status === 'WALKOVER' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-purple-900/40 border border-purple-500/50 text-[11px] font-bold text-purple-300 uppercase tracking-wider">
                <ShieldAlert className="w-3.5 h-3.5" />
                WALKOVER
              </span>
            )}
            {match.status === 'COMPLETED' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-950/40 border border-emerald-500/40 text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                <CheckCircle2 className="w-3.5 h-3.5" />
                COMPLETED
              </span>
            )}
            {isDraft && (
              <span className="text-xs font-bold uppercase tracking-wider text-[#71717A] px-2 py-0.5 bg-white/[0.04] rounded border border-white/[0.06]">
                DRAFT
              </span>
            )}
            {!isCompleted && !isLive && !isDraft && (
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 px-2 py-0.5 bg-emerald-950/30 rounded border border-emerald-500/30">
                {isPublished ? 'PUBLISHED' : 'UPCOMING'}
              </span>
            )}
          </div>
        </div>

        {/* Feedback Alert */}
        {feedbackMsg && (
          <div
            className={cn(
              'p-3 mb-5 rounded-xl border text-xs flex items-center gap-2',
              feedbackMsg.type === 'success'
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-400'
                : 'bg-red-950/40 border-red-500/40 text-red-400'
            )}
          >
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
        )}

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
            {isCompleted && winnerTeam?.id === match.teamA.id && (
              <span className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-[10px] font-black text-emerald-400 uppercase">
                <Award className="w-3 h-3" /> WINNER
              </span>
            )}
            {isCompleted && loserTeam?.id === match.teamA.id && (
              <span className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.04] text-[10px] font-semibold text-[#71717A] uppercase">
                DEFEATED
              </span>
            )}
          </div>

          {/* Center: Scorecard ONLY when completed; VS when published / upcoming (Requirement 3 & 10) */}
          <div className="col-span-3 flex flex-col items-center justify-center">
            {isCompleted ? (
              <>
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
                  {match.format || 'BO3'} RESULT
                </span>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center font-display text-base font-black text-[#A1A1AA] uppercase tracking-wider shadow-inner">
                  VS
                </div>
                <span className="text-[10px] text-[#71717A] uppercase font-bold mt-2 tracking-wider">
                  {match.format || 'BO3'} FIXTURE
                </span>
              </div>
            )}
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
            {isCompleted && winnerTeam?.id === match.teamB.id && (
              <span className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-[10px] font-black text-emerald-400 uppercase">
                <Award className="w-3 h-3" /> WINNER
              </span>
            )}
            {isCompleted && loserTeam?.id === match.teamB.id && (
              <span className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.04] text-[10px] font-semibold text-[#71717A] uppercase">
                DEFEATED
              </span>
            )}
          </div>
        </div>

        {/* Match Fixture Details (Always visible) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
          <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.06]">
            <span className="text-[10px] text-[#71717A] uppercase font-semibold block">DATE</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Calendar className="w-3.5 h-3.5 text-[#E63946]" />
              <span className="text-xs font-bold text-white">{match.displayDate || match.date}</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.06]">
            <span className="text-[10px] text-[#71717A] uppercase font-semibold block">TIME</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Clock className="w-3.5 h-3.5 text-[#E63946]" />
              <span className="text-xs font-bold text-white">{match.time} GMT+5:30</span>
            </div>
          </div>


          <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.06]">
            <span className="text-[10px] text-[#71717A] uppercase font-semibold block">
              {isCompleted ? 'TOTAL KILLS' : 'STATUS'}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              {isCompleted ? (
                <>
                  <Flame className="w-3.5 h-3.5 text-[#E63946]" />
                  <span className="text-xs font-bold text-white">
                    {match.totalKillsA} vs {match.totalKillsB}
                  </span>
                </>
              ) : (
                <span className="text-xs font-bold text-emerald-400">
                  {match.isPublished ? 'Published Fixture' : 'Scheduled'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Walkover Notice if applicable */}
        {match.status === 'WALKOVER' && (
          <div className="p-4 mb-6 rounded-xl bg-purple-950/20 border border-purple-500/30 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold text-purple-300 block uppercase">Official Walkover</span>
              <p className="text-purple-200/80 mt-1">
                Awarded as official walkover according to Whispers of War Tournament Regulations.
              </p>
            </div>
          </div>
        )}

        {/* Backend / Referee Internal Notes (Restricted to Admins only) */}
        {isAdmin && match.notes && (
          <div className="p-3 mb-6 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs">
            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block mb-1">
              Backend Admin / Referee Notes (Admin Visible Only):
            </span>
            <p className="text-[#E4E4E7] font-mono text-[11px] leading-relaxed">{match.notes}</p>
          </div>
        )}

        {/* =========================================================================
            ADMIN WORKFLOW CONTROLS (Requirements 3 & 4)
            - Before match is played: "Mark as Completed" button
            - Clicking reveals Result Entry Section
            ========================================================================= */}
        {isAdmin && (
          <div className="space-y-4 pt-4 border-t border-white/[0.08]">
            {/* If uncompleted: "Mark as Completed" button */}
            {!isCompleted && !showResultEntry && (
              <button
                type="button"
                id="mark-match-completed-btn"
                onClick={() => setShowResultEntry(true)}
                className="w-full py-3 px-4 rounded-xl bg-[#C1121F] hover:bg-[#D90429] text-white font-display font-bold uppercase tracking-wider text-xs transition-all shadow-[0_0_20px_rgba(193,18,31,0.4)] flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark as Completed & Enter Match Result</span>
              </button>
            )}

            {/* If completed: Allow admin to edit result */}
            {isCompleted && !showResultEntry && (
              <button
                type="button"
                onClick={() => setShowResultEntry(true)}
                className="w-full py-2.5 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white font-bold uppercase tracking-wider text-xs transition-colors flex items-center justify-center gap-2"
              >
                <Edit3 className="w-4 h-4 text-[#E63946]" />
                <span>Correct / Edit Completed Match Result</span>
              </button>
            )}

            {/* RESULT ENTRY SECTION (Requirement 4) */}
            {showResultEntry && (
              <div className="p-5 rounded-2xl bg-[#0F0F0F] border border-[#E63946]/40 space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <div className="flex items-center gap-2">
                    <Swords className="w-4 h-4 text-[#E63946]" />
                    <h4 className="text-xs font-bold font-display uppercase tracking-wider text-white">
                      Result Entry: {match.teamA.name} vs {match.teamB.name}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowResultEntry(false)}
                    className="text-xs text-[#71717A] hover:text-white"
                  >
                    Cancel
                  </button>
                </div>

                {/* Score and Kill inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Team A Result */}
                  <div className="p-3.5 rounded-xl bg-[#141414] border border-white/[0.06] space-y-3">
                    <span className="text-xs font-bold text-white block">{match.teamA.name}</span>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-[#71717A] uppercase font-bold block mb-1">
                          Series Score
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={3}
                          value={scoreA}
                          onChange={(e) => setScoreA(parseInt(e.target.value, 10) || 0)}
                          className="w-full h-9 rounded-lg bg-[#1C1C1E] border border-white/10 text-white text-center font-bold text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[#71717A] uppercase font-bold block mb-1">
                          Total Kills
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={killsA}
                          onChange={(e) => setKillsA(parseInt(e.target.value, 10) || 0)}
                          disabled={isWalkover}
                          className="w-full h-9 rounded-lg bg-[#1C1C1E] border border-white/10 text-white text-center font-bold text-sm disabled:opacity-40"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Team B Result */}
                  <div className="p-3.5 rounded-xl bg-[#141414] border border-white/[0.06] space-y-3">
                    <span className="text-xs font-bold text-white block">{match.teamB.name}</span>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-[#71717A] uppercase font-bold block mb-1">
                          Series Score
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={3}
                          value={scoreB}
                          onChange={(e) => setScoreB(parseInt(e.target.value, 10) || 0)}
                          className="w-full h-9 rounded-lg bg-[#1C1C1E] border border-white/10 text-white text-center font-bold text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[#71717A] uppercase font-bold block mb-1">
                          Total Kills
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={killsB}
                          onChange={(e) => setKillsB(parseInt(e.target.value, 10) || 0)}
                          disabled={isWalkover}
                          className="w-full h-9 rounded-lg bg-[#1C1C1E] border border-white/10 text-white text-center font-bold text-sm disabled:opacity-40"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Winner selection & Options */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div>
                    <label className="text-[10px] text-[#71717A] uppercase font-bold block mb-1">
                      Designated Winner
                    </label>
                    <select
                      value={winnerTeamId || (scoreA > scoreB ? match.teamA.id : match.teamB.id)}
                      onChange={(e) => setWinnerTeamId(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg bg-[#141414] border border-white/10 text-white text-xs font-bold"
                    >
                      <option value={match.teamA.id}>{match.teamA.name} (Team A)</option>
                      <option value={match.teamB.id}>{match.teamB.name} (Team B)</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-4 pt-4 sm:pt-0">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-white">
                      <input
                        type="checkbox"
                        checked={isWalkover}
                        onChange={(e) => {
                          setIsWalkover(e.target.checked);
                          if (e.target.checked) {
                            setScoreA(2);
                            setScoreB(0);
                            setKillsA(0);
                            setKillsB(0);
                          }
                        }}
                        className="rounded border-white/20 text-[#E63946] focus:ring-0"
                      />
                      <span>Walkover</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-white">
                      <input
                        type="checkbox"
                        checked={isTiebreaker}
                        onChange={(e) => setIsTiebreaker(e.target.checked)}
                        className="rounded border-white/20 text-[#E63946] focus:ring-0"
                      />
                      <span>Tiebreaker</span>
                    </label>
                  </div>
                </div>

                {/* Submit button */}
                <button
                  type="button"
                  id="confirm-match-result-btn"
                  onClick={handleSaveResult}
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 rounded-xl bg-[#C1121F] hover:bg-[#D90429] text-white font-display font-bold uppercase tracking-wider text-xs transition-colors flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(193,18,31,0.5)]"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSubmitting ? 'Saving & Updating Brackets...' : 'Save Result & Dispatch Captain Emails'}</span>
                </button>
              </div>
            )}

            {/* =========================================================================
                SUPER ADMIN FULL AUTHORITY TOOLS (Section 6)
                - Edit Match (Date & Time)
                - Move Stage
                - Unpublish
                - Duplicate
                - Delete Match (with confirmation dialog)
                ========================================================================= */}
            {isSuperAdmin && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowSuperAdminTools(!showSuperAdminTools)}
                  className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.08] text-xs font-bold text-[#A1A1AA] hover:text-white transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-amber-400" />
                    <span>SUPER ADMIN: EDIT / MOVE / DUPLICATE / REMOVE MATCH</span>
                  </div>
                  {showSuperAdminTools ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>

                {showSuperAdminTools && (
                  <div className="mt-3 p-4 rounded-xl bg-[#090909] border border-amber-500/30 space-y-4 text-xs animate-in fade-in">
                    {/* Schedule Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] text-[#71717A] uppercase font-bold block mb-1">Date</label>
                        <input
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className="w-full h-8 px-2 rounded-lg bg-[#141414] border border-white/10 text-white font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[#71717A] uppercase font-bold block mb-1">Time</label>
                        <input
                          type="time"
                          value={editTime}
                          onChange={(e) => setEditTime(e.target.value)}
                          className="w-full h-8 px-2 rounded-lg bg-[#141414] border border-white/10 text-white font-mono text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleUpdateSchedule}
                        className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors"
                      >
                        Update Schedule Info
                      </button>
                    </div>

                    {/* Edit Playing Squads (Super Admin) */}
                    <div className="pt-3 border-t border-white/[0.06] space-y-3">
                      <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
                        <Users className="w-4 h-4" />
                        <span>Edit Playing Squads (Super Admin Authority)</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] text-[#71717A] uppercase font-bold block mb-1">
                            Team A (Blue Corner)
                          </label>
                          <select
                            value={editTeamAId}
                            onChange={(e) => setEditTeamAId(e.target.value)}
                            className="w-full h-9 px-2.5 rounded-lg bg-[#141414] border border-white/10 text-white text-xs font-semibold focus:border-amber-400 focus:outline-none"
                          >
                            {availableSquads.map((s) => (
                              <option key={`optA-${s.id}`} value={s.id}>
                                {s.name} {s.tag ? `[${s.tag}]` : ''} ({s.id})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] text-[#71717A] uppercase font-bold block mb-1">
                            Team B (Red Corner)
                          </label>
                          <select
                            value={editTeamBId}
                            onChange={(e) => setEditTeamBId(e.target.value)}
                            className="w-full h-9 px-2.5 rounded-lg bg-[#141414] border border-white/10 text-white text-xs font-semibold focus:border-amber-400 focus:outline-none"
                          >
                            {availableSquads.map((s) => (
                              <option key={`optB-${s.id}`} value={s.id}>
                                {s.name} {s.tag ? `[${s.tag}]` : ''} ({s.id})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleUpdateTeams}
                          disabled={isUpdatingTeams}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs transition-colors shadow-sm"
                        >
                          {isUpdatingTeams ? 'Saving Squads...' : 'Update Playing Squads'}
                        </button>
                      </div>
                    </div>

                    {/* Stage Relocation */}
                    <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-3">
                      <span className="text-[11px] font-bold text-[#A1A1AA]">Move Match Stage:</span>
                      <div className="flex items-center gap-2">
                        <select
                          value={editStage}
                          onChange={(e) => setEditStage(e.target.value as TournamentStage)}
                          className="h-8 px-3 rounded-lg bg-[#141414] border border-white/10 text-white text-xs font-bold"
                        >
                          <option value="GROUP_STAGE">Group Stage</option>
                          <option value="KNOCKOUT_STAGE">Knockout Stage</option>
                          <option value="DOUBLE_ELIMINATION">Double Elimination</option>
                          <option value="FINAL_FOUR">Final Four</option>
                          <option value="GRAND_FINALS">Grand Final</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleMoveStage(editStage)}
                          className="px-3 py-1.5 rounded-lg bg-[#C1121F]/20 hover:bg-[#C1121F]/40 border border-[#E63946]/40 text-[#E63946] text-xs font-bold transition-colors"
                        >
                          Apply Stage
                        </button>
                      </div>
                    </div>

                    {/* Unpublish & Duplicate & Delete Buttons */}
                    <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {match.isPublished && (
                          <button
                            type="button"
                            onClick={handleUnpublish}
                            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-[#A1A1AA] hover:text-white transition-colors flex items-center gap-1.5"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Unpublish Match</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleDuplicate}
                          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white transition-colors flex items-center gap-1.5"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Duplicate Match</span>
                        </button>
                      </div>

                      {/* Delete Match Button (Super Admin Only) */}
                      {!showDeleteConfirm ? (
                        <button
                          type="button"
                          onClick={() => setShowDeleteConfirm(true)}
                          className="px-3 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/60 border border-red-500/40 text-red-400 text-xs font-bold transition-colors flex items-center gap-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete Match</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-red-950/60 border border-red-500">
                          <span className="text-[11px] text-red-200 font-bold">Confirm delete fixture?</span>
                          <button
                            type="button"
                            onClick={handleDeleteMatch}
                            className="px-2 py-1 rounded bg-red-600 hover:bg-red-700 text-white font-bold text-[10px]"
                          >
                            Yes, Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowDeleteConfirm(false)}
                            className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-white text-[10px]"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
