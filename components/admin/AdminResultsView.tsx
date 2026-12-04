import React, { useState, useMemo, useCallback } from 'react';
import {
  Swords,
  Trophy,
  Users,
  CheckCircle2,
  Clock,
  MapPin,
  Send,
  AlertTriangle,
  ChevronRight,
  Layers,
  Flame,
  Shield,
  Calendar,
  Sparkles,
  Lock,
  ArrowRight,
  RotateCcw,
  Check,
  Crown,
  Search,
  Filter,
  Play,
  Trash2,
  Copy,
  EyeOff,
  Edit3,
  Mail,
} from 'lucide-react';
import { useTournamentData } from '@/lib/tournament/store';
import { useAdminStore } from '@/lib/admin/adminStore';
import { useDoubleEliminationBracket } from '@/lib/tournament/bracketStore';
import { TournamentMatch, GameScore } from '@/types';
import { RegisteredTeamRecord } from '@/types/admin';
import { BracketMatch } from '@/types/bracket';
import { MatchDetailsModal } from '@/components/tournament/MatchDetailsModal';
import { cn } from '@/lib/utils';

type WorkflowStep = 'STEP_1_GROUPS' | 'STEP_2_GROUP_MATCHES' | 'STEP_3_KNOCKOUT' | 'STEP_4_DOUBLE_ELIM' | 'STEP_5_GRAND_FINAL';

export const AdminResultsView: React.FC = () => {
  const { matches, standings } = useTournamentData();
  const {
    registrations,
    assignTeamGroup,
    generateGroupMatches,
    publishMatch,
    updateMatchSchedule,
    saveMatchResult,
    assignKnockoutMatch,
    setContendersForFinals,
    simulateTournament,
    resetTournament,
    removeAllMatches,
    deleteAllTeams,
    deleteMatch,
    unpublishMatch,
    duplicateMatch,
    moveMatchStage,
    role,
    settings,
    informTeamsOfGroups,
  } = useAdminStore();

  const {
    bracket,
    updateMatchScore,
    resetBracket,
    contenders,
    topSeed,
    manualTopSeedId,
    setManualTopSeed,
    isManualTopSeed,
    isMatchupsConfigured,
    configureDoubleElimMatchups,
    resetDoubleElimMatchups,
  } = useDoubleEliminationBracket();

  const [selectedOpponentId, setSelectedOpponentId] = useState<string>('');
  const [activeStep, setActiveStep] = useState<WorkflowStep>('STEP_1_GROUPS');
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [publishingMatchId, setPublishingMatchId] = useState<string | null>(null);
  const [savingMatchId, setSavingMatchId] = useState<string | null>(null);
  const [isInformingGroups, setIsInformingGroups] = useState(false);

  // Super Admin Delete All Teams Modal State
  const [showDeleteAllTeamsModal, setShowDeleteAllTeamsModal] = useState(false);
  const [deleteAllTeamsStep, setDeleteAllTeamsStep] = useState<1 | 2>(1);

  // Helper to convert BracketMatch into TournamentMatch for MatchDetailsModal
  const convertBracketToTournamentMatch = useCallback((bMatch: BracketMatch): TournamentMatch => {
    return {
      id: bMatch.id,
      matchNumber: bMatch.matchNumber,
      formattedMatchNumber: bMatch.formattedMatchNumber || bMatch.id,
      stage: bMatch.bracketType === 'GRAND_FINAL' ? 'GRAND_FINALS' : 'DOUBLE_ELIMINATION',
      stageLabel: bMatch.roundName || (bMatch.bracketType === 'GRAND_FINAL' ? 'Grand Final' : 'Double Elimination'),
      teamA: {
        id: bMatch.teamA?.teamId || 'TEAM-A',
        name: bMatch.teamA?.name || 'Awaiting Contender',
        tag: bMatch.teamA?.tag || 'TMA',
        initials: bMatch.teamA?.initials || bMatch.teamA?.tag || 'TMA',
        logoUrl: bMatch.teamA?.logoUrl,
      },
      teamB: {
        id: bMatch.teamB?.teamId || 'TEAM-B',
        name: bMatch.teamB?.name || 'Awaiting Contender',
        tag: bMatch.teamB?.tag || 'TMB',
        initials: bMatch.teamB?.initials || bMatch.teamB?.tag || 'TMB',
        logoUrl: bMatch.teamB?.logoUrl,
      },
      seriesScoreA: bMatch.scoreA || 0,
      seriesScoreB: bMatch.scoreB || 0,
      format: bMatch.format || (bMatch.bracketType === 'GRAND_FINAL' ? 'BO5' : 'BO3'),
      status: (bMatch.status as any) || 'UPCOMING',
      date: bMatch.date || '2026-10-01',
      displayDate: bMatch.date || 'OCT 01',
      time: bMatch.time || '18:00',
      venue: (bMatch as any).venue && (bMatch as any).venue.trim() ? (bMatch as any).venue.trim() : 'Online / TBA',
      totalKillsA: 0,
      totalKillsB: 0,
      games: [],
      isPublished: bMatch.isPublished ?? false,
      isWalkover: bMatch.isWalkover,
      walkoverWinnerId: bMatch.walkoverWinnerId,
      winnerId: bMatch.winnerId,
      loserId: bMatch.loserId,
    };
  }, []);

  // Save Double Elimination BO3 Score with Email Dispatch
  const handleSaveDoubleElimScore = useCallback(
    async (bMatch: BracketMatch, sA: number, sB: number) => {
      updateMatchScore(bMatch.id, sA, sB);
      const winA = sA > sB;
      const winnerId = winA ? bMatch.teamA.teamId : bMatch.teamB.teamId;
      const res = await saveMatchResult(bMatch.id, sA, sB, false, winnerId);
      if (res.success) {
        notify('success', `Score recorded: ${bMatch.teamA.name} ${sA} - ${sB} ${bMatch.teamB.name}. Result emails dispatched to leaders.`);
      } else {
        notify('success', `Score updated to ${sA} - ${sB}.`);
      }
    },
    [updateMatchScore, saveMatchResult]
  );

  // Save Grand Final BO5 Score with Email Dispatch
  const handleSaveGrandFinalScore = useCallback(
    async (sA: number, sB: number) => {
      const gfm = bracket.allMatches?.['GF-M6'] || bracket.grandFinalRound?.matches?.[0];
      const matchId = gfm?.id || 'GF-M6';
      updateMatchScore(matchId, sA, sB);
      const winA = sA > sB;
      const winnerId = winA ? gfm?.teamA?.teamId : gfm?.teamB?.teamId;
      const res = await saveMatchResult(matchId, sA, sB, false, winnerId);
      if (res.success) {
        notify('success', `Grand Final score set to ${sA} - ${sB}. Official championship notifications dispatched to leaders.`);
      } else {
        notify('success', `Grand Final score set to ${sA} - ${sB}.`);
      }
    },
    [bracket, updateMatchScore, saveMatchResult]
  );

  // Handle Disptaching Group Assignment Emails to All 16 Captains
  const handleInformGroups = async () => {
    setIsInformingGroups(true);
    try {
      const res = await informTeamsOfGroups();
      if (res.success) {
        notify('success', `Official group draw emails successfully dispatched to all ${res.sentCount || 16} team captains!`);
      } else {
        notify('error', res.error || 'Failed to send group assignment emails.');
      }
    } catch (e: any) {
      notify('error', e?.message || 'Error sending group emails.');
    } finally {
      setIsInformingGroups(false);
    }
  };

  // Patch 11: Modals for Match Completion, Simulation & Reset
  const [selectedMatchForModal, setSelectedMatchForModal] = useState<TournamentMatch | null>(null);
  const [showSimulateModal, setShowSimulateModal] = useState(false);
  const [simulationMode, setSimulationMode] = useState<'random' | 'seeded' | 'fast'>('random');
  const [isSimulating, setIsSimulating] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetConfirmStep, setResetConfirmStep] = useState<1 | 2>(1);
  const [removeAllConfirmStep, setRemoveAllConfirmStep] = useState<1 | 2>(1);
  const [showResetBracketModal, setShowResetBracketModal] = useState(false);
  const [bracketResetStep, setBracketResetStep] = useState<1 | 2>(1);
  const [isResetting, setIsResetting] = useState(false);
  const [matchToDelete, setMatchToDelete] = useState<string | null>(null);

  // Group search & filter
  const [teamSearch, setTeamSearch] = useState('');
  const [groupMatchFilter, setGroupMatchFilter] = useState<'ALL' | 'A' | 'B' | 'C' | 'D'>('ALL');

  // Flash notification helper
  const notify = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleRunSimulation = () => {
    setIsSimulating(true);
    try {
      const res = simulateTournament({ mode: simulationMode });
      if (res.success) {
        notify('success', `Tournament simulated successfully! Champion: ${res.champion || 'Decided'}. Standings and brackets updated.`);
        setShowSimulateModal(false);
      } else {
        notify('error', res.error || 'Simulation failed.');
      }
    } catch (err: any) {
      notify('error', err?.message || 'Error running tournament simulation.');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleRunReset = () => {
    setIsResetting(true);
    try {
      const res = resetTournament();
      if (res.success) {
        resetBracket();
        notify('success', 'Tournament reset! All matches cleared, groups unassigned, contenders wiped, and brackets reset. Teams preserved.');
        setShowResetModal(false);
      } else {
        notify('error', res.error || 'Reset failed.');
      }
    } catch (err: any) {
      notify('error', err?.message || 'Error running reset.');
    } finally {
      setIsResetting(false);
    }
  };

  const handleRunRemoveAll = () => {
    setIsResetting(true);
    try {
      const res = removeAllMatches();
      if (res.success) {
        resetBracket();
        notify('success', 'All matches removed! Groups unassigned, contenders wiped, and brackets reset. Teams preserved.');
        setShowResetModal(false);
      } else {
        notify('error', res.error || 'Removal failed.');
      }
    } catch (err: any) {
      notify('error', err?.message || 'Error removing matches.');
    } finally {
      setIsResetting(false);
    }
  };

  const handleRunDeleteAllTeams = () => {
    setIsResetting(true);
    try {
      const res = deleteAllTeams();
      if (res.success) {
        resetBracket();
        notify('success', 'All teams deleted! Entire database wiped. Next registration will start from ID WOW-2026-001.');
        setShowDeleteAllTeamsModal(false);
        setShowResetModal(false);
        setDeleteAllTeamsStep(1);
      } else {
        notify('error', res.error || 'Failed to delete teams.');
      }
    } catch (err: any) {
      notify('error', err?.message || 'Error deleting teams.');
    } finally {
      setIsResetting(false);
    }
  };

  const handleDeleteFixture = (matchId: string) => {
    if (role !== 'SUPER_ADMIN') {
      notify('error', 'Permission Denied: Only Super Admin can delete tournament matches.');
      return;
    }
    const res = deleteMatch(matchId);
    if (res.success) {
      notify('success', 'Match fixture deleted successfully.');
      setMatchToDelete(null);
    } else {
      notify('error', res.error || 'Failed to delete match.');
    }
  };

  // Approved teams list
  const approvedTeams = useMemo(() => {
    return registrations.filter((r) => r.status === 'APPROVED');
  }, [registrations]);

  // Group counts (max 4 per group)
  const groupA = useMemo(() => approvedTeams.filter((t) => t.group === 'A'), [approvedTeams]);
  const groupB = useMemo(() => approvedTeams.filter((t) => t.group === 'B'), [approvedTeams]);
  const groupC = useMemo(() => approvedTeams.filter((t) => t.group === 'C'), [approvedTeams]);
  const groupD = useMemo(() => approvedTeams.filter((t) => t.group === 'D'), [approvedTeams]);
  const unassigned = useMemo(() => approvedTeams.filter((t) => !t.group), [approvedTeams]);

  const allGroupsFilled = groupA.length === 4 && groupB.length === 4 && groupC.length === 4 && groupD.length === 4;

  // Handle assigning team to a group with 4-team limit check
  const handleAssignTeamToGroup = (registrationId: string, group?: 'A' | 'B' | 'C' | 'D') => {
    if (group) {
      const currentInGroup = approvedTeams.filter((t) => t.group === group && t.registrationId !== registrationId);
      if (currentInGroup.length >= 4) {
        notify('error', `Group ${group} has reached the 4-team limit. Unassign a team first.`);
        return;
      }
    }
    const res = assignTeamGroup(registrationId, group);
    if (res.success) {
      notify('success', group ? `Assigned team to Group ${group}.` : 'Cleared group assignment.');
    } else {
      notify('error', res.error || 'Failed to update group assignment.');
    }
  };

  // Generate 24 Group Matches
  const handleGenerateGroupMatches = () => {
    if (!allGroupsFilled) {
      notify('error', 'All 4 groups must have exactly 4 teams assigned before generating matches.');
      return;
    }
    const res = generateGroupMatches();
    if (res.success) {
      notify('success', 'Successfully generated 24 BO1 group fixtures across Groups A, B, C, and D.');
      setActiveStep('STEP_2_GROUP_MATCHES');
    } else {
      notify('error', res.error || 'Failed to generate matches.');
    }
  };

  // Group stage matches (24 BO1)
  const groupMatches = useMemo(() => {
    return matches.filter((m) => m.stage === 'GROUP_STAGE');
  }, [matches]);

  const filteredGroupMatches = useMemo(() => {
    if (groupMatchFilter === 'ALL') return groupMatches;
    return groupMatches.filter((m) => m.group === groupMatchFilter);
  }, [groupMatches, groupMatchFilter]);

  // Publish a match and notify captains
  const handlePublishMatch = async (matchId: string) => {
    setPublishingMatchId(matchId);
    try {
      const res = await publishMatch(matchId);
      if (res.success) {
        notify('success', `Match published! ${res.emailsSent || 0} announcement email(s) sent to captains.`);
      } else {
        notify('error', res.error || 'Failed to publish match.');
      }
    } catch (e: any) {
      notify('error', e.message || 'Publishing error.');
    } finally {
      setPublishingMatchId(null);
    }
  };

  // Save quick score for BO1 match
  const handleSaveBO1Score = (match: TournamentMatch, winner: 'A' | 'B') => {
    setSavingMatchId(match.id);
    const scoreA = winner === 'A' ? 1 : 0;
    const scoreB = winner === 'B' ? 1 : 0;
    const res = saveMatchResult(match.id, scoreA, scoreB, false, undefined, [
      {
        gameNumber: 1,
        winnerId: winner === 'A' ? match.teamA.id : match.teamB.id,
        scoreA: winner === 'A' ? 15 : 6,
        scoreB: winner === 'A' ? 6 : 15,
        duration: '16:20',
      },
    ]);
    setSavingMatchId(null);
    if (res.success) {
      notify('success', `Score recorded: ${match.teamA.name} ${scoreA} - ${scoreB} ${match.teamB.name}`);
    } else {
      notify('error', res.error || 'Failed to record score.');
    }
  };

  // PANEL 3: Qualified top 8 teams from group stage
  const qualifiedTop8 = useMemo(() => {
    // Only determine qualified teams if at least some group matches have been completed
    const groupStageMatches = matches.filter((m) => m.stage === 'GROUP_STAGE');
    const completedGroupMatches = groupStageMatches.filter(
      (m) => m.status === 'COMPLETED' || m.status === 'WALKOVER'
    );

    if (completedGroupMatches.length === 0) {
      return [];
    }

    const qualified: { teamId: string; teamName: string; tag: string; group: string; rank: number; logoUrl?: string }[] = [];
    const seenTeamIds = new Set<string>();

    (['A', 'B', 'C', 'D'] as const).forEach((grp) => {
      const grpStandings = (standings[grp] || []).filter((s) => s.played > 0);
      const top2 = grpStandings.slice(0, 2);
      top2.forEach((s, idx) => {
        if (s.teamId && !seenTeamIds.has(s.teamId)) {
          seenTeamIds.add(s.teamId);
          qualified.push({
            teamId: s.teamId,
            teamName: s.teamName,
            tag: s.tag,
            group: grp,
            rank: idx + 1,
            logoUrl: s.logoUrl,
          });
        }
      });
    });

    return qualified;
  }, [matches, standings]);

  // Knockout Matches (4 × BO3)
  const knockoutMatches = useMemo(() => {
    return matches.filter(
      (m) =>
        m.stage === 'KNOCKOUT_STAGE' ||
        m.formattedMatchNumber?.startsWith('KO-') ||
        m.formattedMatchNumber?.startsWith('KN-')
    );
  }, [matches]);

  // Contenders for Finals (Last 4 Teams)
  const contendersForFinals = useMemo(() => {
    const winners: string[] = [];
    knockoutMatches.forEach((m) => {
      if (m.status === 'COMPLETED') {
        if (m.seriesScoreA > m.seriesScoreB) {
          winners.push(m.teamA.id || m.teamA.name);
        } else if (m.seriesScoreB > m.seriesScoreA) {
          winners.push(m.teamB.id || m.teamB.name);
        }
      }
    });

    // Also include any explicitly flagged teams from storage
    const flagged = approvedTeams.filter((t) => t.isContenderForFinals).map((t) => t.registrationId);
    const combined = Array.from(new Set([...winners, ...flagged]));
    return combined;
  }, [knockoutMatches, approvedTeams]);

  // Save BO3 Score for Knockout or Double Elim
  const handleSaveBO3Score = (match: TournamentMatch, scoreA: number, scoreB: number) => {
    setSavingMatchId(match.id);
    const winner = scoreA > scoreB ? 'TEAM_A' : 'TEAM_B';
    const games: GameScore[] = [];
    for (let i = 1; i <= scoreA + scoreB; i++) {
      games.push({
        gameNumber: i as 1 | 2 | 3,
        winnerId: i <= scoreA ? match.teamA.id : match.teamB.id,
        scoreA: i <= scoreA ? 15 : 8,
        scoreB: i <= scoreA ? 8 : 15,
        duration: '17:40',
      });
    }
    const res = saveMatchResult(match.id, scoreA, scoreB, false, undefined, games);
    setSavingMatchId(null);
    if (res.success) {
      notify('success', `Saved BO3 result: ${match.teamA.name} ${scoreA} - ${scoreB} ${match.teamB.name}`);
      // Check if this match produced a contender for finals
      if (match.stage === 'KNOCKOUT_STAGE') {
        const winningTeamId = scoreA > scoreB ? match.teamA.id : match.teamB.id;
        const currentContenders = Array.from(new Set([...contendersForFinals, winningTeamId]));
        setContendersForFinals(currentContenders);
      }
    } else {
      notify('error', res.error || 'Failed to save score.');
    }
  };

  // PANEL 4: Double Elimination matches
  const doubleElimMatches = useMemo(() => {
    return [
      bracket.allMatches['UB-M1'],
      bracket.allMatches['UB-M2'],
      bracket.allMatches['UB-M3'],
      bracket.allMatches['LB-M4'],
      bracket.allMatches['LB-M5'],
    ].filter(Boolean);
  }, [bracket]);

  // PANEL 5: Grand Final match
  const grandFinalMatch = bracket.allMatches['GF-M6'] || bracket.grandFinalRound?.matches?.[0] || {
    id: 'GF-M6',
    matchNumber: 6,
    formattedMatchNumber: 'GRAND FINAL',
    roundId: 'GRAND_FINAL',
    roundName: 'GRAND FINAL CHAMPIONSHIP',
    bracketType: 'GRAND_FINAL' as const,
    teamA: { name: 'Upper Bracket Winner', sourcePlaceholder: 'Winner of UB Final', isDetermined: false },
    teamB: { name: 'Lower Bracket Winner', sourcePlaceholder: 'Winner of LB Final', isDetermined: false },
    scoreA: 0,
    scoreB: 0,
    format: 'BO5' as const,
    status: 'UPCOMING' as const,
    isPublished: false,
    progression: { loserEliminated: false },
    scheduledAt: '2026-10-03T20:00:00+05:30',
    date: 'OCT 03, 2026',
    time: '18:00',
    timezone: 'Asia/Colombo',
  };

  return (
    <div className="space-y-6">
      {/* 5-Step Workflow Header & Navigator */}
      <div className="p-6 rounded-2xl bg-[#0D0D0D] border border-white/[0.08] shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-tech text-[10px] uppercase font-bold tracking-[0.26em] text-white bg-[#E11D2E] pl-2.5 pr-4 py-1 clip-slant">
                SUPER ADMIN WORKFLOW
              </span>
              <span className="text-xs text-[#71717A]">•</span>
              <span className="text-xs font-mono text-[#A1A1AA]">Whispers of War Official Format</span>
            </div>
            <h1 className="font-impact text-4xl sm:text-5xl uppercase leading-[0.95] text-white">
              TOURNAMENT CONTROL CENTER
            </h1>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono px-3 py-1.5 rounded-lg bg-[#141414] border border-white/10 text-white font-semibold">
              Format: 24×BO1 • 4×BO3 • 5×BO3 • 1×BO5 (34 Matches)
            </span>
            {role === 'SUPER_ADMIN' && (
              <>
                <button
                  type="button"
                  onClick={() => setShowResetModal(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[#A1A1AA] hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Reset Tournament Results & Standings (Preserves Teams)"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Tournament</span>
                </button>
                {role === 'SUPER_ADMIN' && (
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteAllTeamsStep(1);
                      setShowDeleteAllTeamsModal(true);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/60 border border-red-500/40 text-red-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                    title="Super Admin: Delete all registered teams, wipe database, and restart registration IDs from 001"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                    <span>Delete All Teams</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* 5 Step Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {[
            {
              id: 'STEP_1_GROUPS',
              num: '1',
              title: 'Group Assignment',
              desc: '4 teams / group',
              status: allGroupsFilled ? '4/4 Ready' : `${groupA.length + groupB.length + groupC.length + groupD.length}/16`,
            },
            {
              id: 'STEP_2_GROUP_MATCHES',
              num: '2',
              title: 'Group Stage',
              desc: '24 × BO1 Matches',
              status: `${groupMatches.filter((m) => m.status === 'COMPLETED').length}/24 Done`,
            },
            {
              id: 'STEP_3_KNOCKOUT',
              num: '3',
              title: 'Knockout Stage',
              desc: '4 × BO3 Matches',
              status: `${knockoutMatches.filter((m) => m.status === 'COMPLETED').length}/4 Done`,
            },
            {
              id: 'STEP_4_DOUBLE_ELIM',
              num: '4',
              title: 'Double Elimination',
              desc: '5 × BO3 Matches',
              status: 'Contenders (4)',
            },
            {
              id: 'STEP_5_GRAND_FINAL',
              num: '5',
              title: 'Grand Final',
              desc: '1 × BO5 Match',
              status: grandFinalMatch.status === 'COMPLETED' ? 'Champion Crowned' : 'BO5 Climax',
            },
          ].map((step) => {
            const isActive = activeStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(step.id as WorkflowStep)}
                className={cn(
                  'p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-1.5',
                  isActive
                    ? 'bg-[#C1121F]/15 border-[#E63946] shadow-[0_0_15px_rgba(230,57,70,0.3)]'
                    : 'bg-[#121212] border-white/[0.06] hover:border-white/20'
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      'w-5 h-5 rounded-md flex items-center justify-center font-mono text-[10px] font-black',
                      isActive ? 'bg-[#E63946] text-white' : 'bg-white/10 text-[#A1A1AA]'
                    )}
                  >
                    {step.num}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-[#A1A1AA]">{step.status}</span>
                </div>
                <div>
                  <div className={cn('text-xs font-bold leading-tight', isActive ? 'text-white' : 'text-[#D4D4D8]')}>
                    {step.title}
                  </div>
                  <div className="text-[10px] text-[#71717A] mt-0.5">{step.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Notification Banner */}
      {notification && (
        <div
          className={cn(
            'p-4 rounded-xl text-xs font-semibold flex items-center gap-2.5 animate-in fade-in',
            notification.type === 'success'
              ? 'bg-emerald-950/40 border border-emerald-500/50 text-emerald-200'
              : 'bg-red-950/40 border border-red-500/50 text-red-200'
          )}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* =========================================================================
          PANEL 1 — GROUP ASSIGNMENT
          ========================================================================= */}
      {activeStep === 'STEP_1_GROUPS' && (
        <div className="space-y-6">
          {/* Counters & Action Bar */}
          <div className="p-5 rounded-2xl bg-[#0D0D0D] border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
              {(
                [
                  { label: 'Group A', teams: groupA, letter: 'A' },
                  { label: 'Group B', teams: groupB, letter: 'B' },
                  { label: 'Group C', teams: groupC, letter: 'C' },
                  { label: 'Group D', teams: groupD, letter: 'D' },
                ] as const
              ).map((g) => {
                const isFull = g.teams.length === 4;
                return (
                  <div
                    key={g.letter}
                    className={cn(
                      'p-3.5 rounded-xl border flex flex-col gap-1',
                      isFull
                        ? 'bg-emerald-950/20 border-emerald-500/30'
                        : 'bg-[#141414] border-white/[0.06]'
                    )}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-white">{g.label}</span>
                      <span
                        className={cn(
                          'text-xs font-mono font-black px-2 py-0.5 rounded',
                          isFull
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-white/10 text-amber-400'
                        )}
                      >
                        {g.teams.length} / 4
                      </span>
                    </div>
                    <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden mt-1">
                      <div
                        className={cn(
                          'h-full transition-all duration-300',
                          isFull ? 'bg-emerald-400' : 'bg-amber-400'
                        )}
                        style={{ width: `${(g.teams.length / 4) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={handleGenerateGroupMatches}
                disabled={!allGroupsFilled}
                className={cn(
                  'px-6 py-3 rounded-xl font-display text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg',
                  allGroupsFilled
                    ? 'bg-[#C1121F] hover:bg-[#D90429] text-white shadow-[0_0_20px_rgba(193,18,31,0.4)] cursor-pointer'
                    : 'bg-[#202020] text-[#71717A] border border-white/5 cursor-not-allowed'
                )}
              >
                <Sparkles className="w-4 h-4 text-white" />
                <span>Generate Group Matches</span>
              </button>
            </div>
          </div>

          {/* Table-based Assignment (No Drag-and-Drop) */}
          <div className="p-5 rounded-2xl bg-[#0D0D0D] border border-white/[0.08] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#E63946]" />
                <h3 className="font-tech text-[13px] font-bold uppercase tracking-[0.18em] text-white">
                  Approved Teams Table Assignment ({approvedTeams.length} Approved Teams)
                </h3>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={teamSearch}
                  onChange={(e) => setTeamSearch(e.target.value)}
                  placeholder="Filter squad name..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#141414] border border-white/10 text-xs text-white placeholder-[#71717A] focus:outline-none focus:border-[#E63946]"
                />
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.08] overflow-hidden bg-[#111111]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#161616] text-[#71717A] text-[10px] uppercase font-bold border-b border-white/[0.06]">
                  <tr>
                    <th className="py-3 px-4">Squad Name</th>
                    <th className="py-3 px-4">Captain</th>
                    <th className="py-3 px-4">Current Group</th>
                    <th className="py-3 px-4 text-right">Assign Group (Dropdown)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {approvedTeams
                    .filter((t) => t.teamName.toLowerCase().includes(teamSearch.toLowerCase()))
                    .map((team, idx) => {
                      return (
                        <tr key={`${team.registrationId}-${idx}`} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              {team.teamLogoUrl || team.teamLogoBase64 ? (
                                <img
                                  src={team.teamLogoUrl || team.teamLogoBase64}
                                  alt=""
                                  className="w-7 h-7 rounded-lg object-cover bg-black border border-white/10"
                                />
                              ) : (
                                <div className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center font-bold text-[10px] text-white">
                                  {team.teamName.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <span className="font-bold text-white block">{team.teamName}</span>
                                <span className="text-[10px] font-mono text-[#71717A]">
                                  {team.registrationId}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-[#A1A1AA]">
                            <span className="text-white font-medium">{team.captainName}</span>
                            <span className="block text-[10px] font-mono text-[#71717A]">{team.captainEmail}</span>
                          </td>
                          <td className="py-3 px-4">
                            {team.group ? (
                              <span className="px-2 py-0.5 rounded font-mono text-xs font-bold bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/30">
                                Group {team.group}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded font-mono text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                Unassigned
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <select
                              value={team.group || ''}
                              onChange={(e) => {
                                const val = e.target.value as 'A' | 'B' | 'C' | 'D' | '';
                                handleAssignTeamToGroup(team.registrationId, val ? val : undefined);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#181818] border border-white/10 text-xs font-bold text-white focus:outline-none focus:border-[#E63946] cursor-pointer"
                            >
                              <option value="">-- Unassigned --</option>
                              <option value="A" disabled={groupA.length >= 4 && team.group !== 'A'}>
                                Group A {groupA.length >= 4 && team.group !== 'A' ? '(Full)' : `(${groupA.length}/4)`}
                              </option>
                              <option value="B" disabled={groupB.length >= 4 && team.group !== 'B'}>
                                Group B {groupB.length >= 4 && team.group !== 'B' ? '(Full)' : `(${groupB.length}/4)`}
                              </option>
                              <option value="C" disabled={groupC.length >= 4 && team.group !== 'C'}>
                                Group C {groupC.length >= 4 && team.group !== 'C' ? '(Full)' : `(${groupC.length}/4)`}
                              </option>
                              <option value="D" disabled={groupD.length >= 4 && team.group !== 'D'}>
                                Group D {groupD.length >= 4 && team.group !== 'D' ? '(Full)' : `(${groupD.length}/4)`}
                              </option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {/* Group Assignment Email Dispatch Button (Requirement: Under approved team table in control center) */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#121212] border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4 mt-5">
              <div className="flex items-start sm:items-center gap-3">
                <div className={cn(
                  'w-10 h-10 rounded-xl flex items-center justify-center font-display font-black text-sm shrink-0 border',
                  allGroupsFilled
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                )}>
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display font-black text-sm uppercase text-white tracking-wider">
                      Send Group Assignment Emails
                    </span>
                    {allGroupsFilled ? (
                      <span className="px-2 py-0.5 rounded-[2px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold">
                        Ready • All 16 Grouped (4/4 in Groups A, B, C, D)
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-[2px] bg-amber-500/15 text-amber-400 border border-amber-500/30 text-[10px] font-mono font-bold">
                        Pending • {approvedTeams.filter(t => t.group).length}/16 Grouped
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    Dispatches official group draw notifications from <code className="text-white">infinitylanka.lk@gmail.com</code> informing all 16 team captains of their assigned group and competitors.
                    {settings.groupsInformed && settings.groupsInformedAt && (
                      <span className="text-emerald-400 block mt-0.5 font-medium">
                        ✓ Previously sent on {new Date(settings.groupsInformedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}. Click again to resend if updated.
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleInformGroups}
                disabled={!allGroupsFilled || isInformingGroups}
                className={cn(
                  'px-5 py-3 rounded-xl font-display text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all shrink-0 cursor-pointer',
                  allGroupsFilled && !isInformingGroups
                    ? 'bg-gradient-to-r from-[#C1121F] to-[#E63946] hover:from-[#D90429] hover:to-[#EF233C] text-white shadow-[0_0_20px_rgba(230,57,70,0.4)]'
                    : 'bg-white/5 text-[#52525B] border border-white/10 cursor-not-allowed opacity-60'
                )}
                title={allGroupsFilled ? 'Dispatch group assignment emails to all 16 captains' : 'All 4 groups must have exactly 4 teams assigned to send emails'}
              >
                <Send className="w-4 h-4" />
                <span>{isInformingGroups ? 'Dispatching Mails...' : settings.groupsInformed ? 'Resend Group Assignment Emails' : 'Send Group Assignment Emails'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          PANEL 2 — GROUP STAGE MATCHES (24 × BO1)
          ========================================================================= */}
      {activeStep === 'STEP_2_GROUP_MATCHES' && (
        <div className="space-y-6">
          {/* Subheader & Group Filter */}
          <div className="p-4 rounded-2xl bg-[#0D0D0D] border border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#141414] border border-white/[0.06]">
              {(['ALL', 'A', 'B', 'C', 'D'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroupMatchFilter(g)}
                  className={cn(
                    'px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all',
                    groupMatchFilter === g
                      ? 'bg-[#C1121F] text-white shadow-md'
                      : 'text-[#A1A1AA] hover:text-white'
                  )}
                >
                  {g === 'ALL' ? 'All 24 Matches' : `Group ${g} (6)`}
                </button>
              ))}
            </div>

            <div className="text-xs text-[#A1A1AA]">
              Published:{' '}
              <strong className="text-white">
                {groupMatches.filter((m) => m.isPublished).length} / {groupMatches.length}
              </strong>
            </div>
          </div>

          {/* 24 Match Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGroupMatches.map((match, idx) => {
              const isPublishing = publishingMatchId === match.id;
              const isSaving = savingMatchId === match.id;

              return (
                <div
                  key={`grp-match-${match.id}-${idx}`}
                  className="p-4 rounded-2xl bg-[#0E0E0E] border border-white/[0.08] hover:border-white/20 transition-all flex flex-col justify-between space-y-3 shadow-md"
                >
                  {/* Top Bar: Match Number, Group, Status */}
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-2 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-white">
                        {match.formattedMatchNumber || `M#${match.matchNumber}`}
                      </span>
                      {match.group && (
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/30">
                          Group {match.group}
                        </span>
                      )}
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/10 text-white">
                        BO1
                      </span>
                    </div>

                    <div>
                      {match.isPublished ? (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-500/30 font-bold">
                          PUBLISHED
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold">
                          DRAFT
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Teams Matchup - Section 3 & 4: Before match is completed, hide score card completely */}
                  {match.status === 'COMPLETED' || match.status === 'WALKOVER' ? (
                    <div className="space-y-1.5 py-1">
                      {/* Team A */}
                      <div
                        className={cn(
                          'flex items-center justify-between p-2 rounded-lg border transition-all',
                          match.seriesScoreA > match.seriesScoreB
                            ? 'bg-emerald-950/20 border-emerald-500/30'
                            : 'bg-[#141414] border-white/[0.04]'
                        )}
                      >
                        <div className="flex items-center gap-1.5 truncate">
                          <span className="font-bold text-white text-xs truncate max-w-[140px]">
                            {match.teamA.name}
                          </span>
                          {match.seriesScoreA > match.seriesScoreB && (
                            <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                          )}
                        </div>
                        <span
                          className={cn(
                            'text-xs font-mono font-black px-2 py-0.5 rounded',
                            match.seriesScoreA > match.seriesScoreB
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'text-[#71717A]'
                          )}
                        >
                          {match.seriesScoreA}
                        </span>
                      </div>

                      {/* Team B */}
                      <div
                        className={cn(
                          'flex items-center justify-between p-2 rounded-lg border transition-all',
                          match.seriesScoreB > match.seriesScoreA
                            ? 'bg-emerald-950/20 border-emerald-500/30'
                            : 'bg-[#141414] border-white/[0.04]'
                        )}
                      >
                        <div className="flex items-center gap-1.5 truncate">
                          <span className="font-bold text-white text-xs truncate max-w-[140px]">
                            {match.teamB.name}
                          </span>
                          {match.seriesScoreB > match.seriesScoreA && (
                            <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                          )}
                        </div>
                        <span
                          className={cn(
                            'text-xs font-mono font-black px-2 py-0.5 rounded',
                            match.seriesScoreB > match.seriesScoreA
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'text-[#71717A]'
                          )}
                        >
                          {match.seriesScoreB}
                        </span>
                      </div>
                    </div>
                  ) : (
                    /* BEFORE MATCH IS PLAYED: Clean fixture info only, NO scorecard */
                    <div className="py-2.5 px-3 rounded-xl bg-[#141414] border border-white/[0.04] flex items-center justify-between gap-2">
                      <div className="truncate flex-1">
                        <span className="font-bold text-white text-xs block truncate">{match.teamA.name}</span>
                        <span className="text-[10px] text-[#71717A] uppercase font-mono">[{match.teamA.tag || 'TM A'}]</span>
                      </div>
                      <div className="shrink-0 px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[10px] font-black text-[#A1A1AA]">
                        VS
                      </div>
                      <div className="truncate flex-1 text-right">
                        <span className="font-bold text-white text-xs block truncate">{match.teamB.name}</span>
                        <span className="text-[10px] text-[#71717A] uppercase font-mono">[{match.teamB.tag || 'TM B'}]</span>
                      </div>
                    </div>
                  )}

                  {/* Schedule Inputs: Date & Time */}
                  <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                    <div>
                      <label className="text-[#71717A] block mb-0.5">Date</label>
                      <input
                        type="date"
                        value={match.date || ''}
                        onChange={(e) => updateMatchSchedule(match.id, { date: e.target.value })}
                        className="w-full px-2 py-1 rounded bg-[#181818] border border-white/10 text-white font-mono text-[10px]"
                      />
                    </div>
                    <div>
                      <label className="text-[#71717A] block mb-0.5">Time</label>
                      <input
                        type="time"
                        value={match.time || ''}
                        onChange={(e) => updateMatchSchedule(match.id, { time: e.target.value })}
                        className="w-full px-2 py-1 rounded bg-[#181818] border border-white/10 text-white font-mono text-[10px]"
                      />
                    </div>
                  </div>

                  {/* Actions: Mark as Completed (Section 4) + Super Admin Controls (Section 6) */}
                  <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      {match.status === 'COMPLETED' || match.status === 'WALKOVER' ? (
                        <button
                          type="button"
                          onClick={() => setSelectedMatchForModal(match)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          title="View or modify completed match result"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>View Result</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedMatchForModal(match)}
                          className="px-2.5 py-1 rounded-lg bg-[#C1121F]/20 hover:bg-[#C1121F]/30 border border-[#E63946]/40 text-[#E63946] hover:text-white text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          title="Open match scorecard to record final score and kills"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Mark as Completed</span>
                        </button>
                      )}

                      {/* Super Admin Quick Actions */}
                      {role === 'SUPER_ADMIN' && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedMatchForModal(match)}
                            className="p-1 rounded bg-white/5 hover:bg-white/10 text-[#A1A1AA] hover:text-white transition-colors"
                            title="Edit Match Details"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = duplicateMatch(match.id);
                              if (res.success) notify('success', 'Match duplicated.');
                            }}
                            className="p-1 rounded bg-white/5 hover:bg-white/10 text-[#A1A1AA] hover:text-white transition-colors"
                            title="Duplicate Match"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          {match.isPublished && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = unpublishMatch(match.id);
                                if (res.success) notify('success', 'Match reverted to Draft.');
                              }}
                              className="p-1 rounded bg-white/5 hover:bg-white/10 text-amber-400 hover:text-amber-300 transition-colors"
                              title="Unpublish Match"
                            >
                              <EyeOff className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setMatchToDelete(match.id)}
                            className="p-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 transition-colors"
                            title="Delete Match (Super Admin Only)"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Publish Button */}
                    <button
                      type="button"
                      onClick={() => handlePublishMatch(match.id)}
                      disabled={isPublishing}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer',
                        match.isPublished
                          ? 'bg-white/5 text-[#A1A1AA] hover:text-white border border-white/10'
                          : 'bg-[#C1121F] hover:bg-[#D90429] text-white shadow-sm'
                      )}
                    >
                      <Send className="w-3 h-3" />
                      <span>{isPublishing ? '...' : match.isPublished ? 'Republish' : 'Publish'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          PANEL 3 — KNOCKOUT STAGE (4 × BO3)
          ========================================================================= */}
      {activeStep === 'STEP_3_KNOCKOUT' && (
        <div className="space-y-6">
          {/* Top qualified list: Top 2 from each group */}
          <div className="p-5 rounded-2xl bg-[#0D0D0D] border border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-400" />
                <span>Top 8 Qualified Squads (Advancing from Group Stage)</span>
              </span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/30 px-2 py-0.5 rounded border border-emerald-500/30 font-bold">
                Top 2 Per Group
              </span>
            </div>

            {qualifiedTop8.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#71717A] bg-white/[0.02] border border-white/5 rounded-xl font-mono">
                Awaiting Group Stage Matches — No squads have qualified for Knockout Stage yet (data cleared or unplayed).
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {qualifiedTop8.map((t, idx) => (
                  <div
                    key={`top8-${t.group}-${t.teamId}-${idx}`}
                    className="p-2.5 rounded-xl bg-[#141414] border border-white/[0.06] flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="w-5 h-5 rounded bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/30 text-[10px] font-black flex items-center justify-center font-mono">
                        {t.group}{t.rank}
                      </span>
                      <span className="text-xs font-bold text-white truncate">{t.teamName}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 4 BO3 Knockout Match Cards: Automatic pairings (A1 vs B2, B1 vs A2, C1 vs D2, D1 vs C2) */}
          {knockoutMatches.length > 0 || qualifiedTop8.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              {
                code: 'KO-01',
                teamASeed: 'Group A #1',
                teamBSeed: 'Group B #2',
                standingA: standings.A?.[0],
                standingB: standings.B?.[1],
                defaultDate: '2026-09-27',
                defaultTime: '16:00',
              },
              {
                code: 'KO-02',
                teamASeed: 'Group B #1',
                teamBSeed: 'Group A #2',
                standingA: standings.B?.[0],
                standingB: standings.A?.[1],
                defaultDate: '2026-09-27',
                defaultTime: '18:30',
              },
              {
                code: 'KO-03',
                teamASeed: 'Group C #1',
                teamBSeed: 'Group D #2',
                standingA: standings.C?.[0],
                standingB: standings.D?.[1],
                defaultDate: '2026-09-28',
                defaultTime: '16:00',
              },
              {
                code: 'KO-04',
                teamASeed: 'Group D #1',
                teamBSeed: 'Group C #2',
                standingA: standings.D?.[0],
                standingB: standings.C?.[1],
                defaultDate: '2026-09-28',
                defaultTime: '18:30',
              },
            ].map((pair, idx) => {
              const match = knockoutMatches.find(
                (m) =>
                  m.formattedMatchNumber === pair.code ||
                  m.id === `KNOCKOUT-${pair.code}` ||
                  m.id === pair.code ||
                  m.formattedMatchNumber === `KN-0${idx + 1}`
              );

              const teamAName = pair.standingA?.teamName || match?.teamA?.name || pair.teamASeed;
              const teamBName = pair.standingB?.teamName || match?.teamB?.name || pair.teamBSeed;
              const matchDate = match?.date || pair.defaultDate || '';
              const matchTime = match?.time || pair.defaultTime || '';
              const matchVenue = match?.venue || 'Infinity Arena 1';

              return (
                <div
                  key={pair.code}
                  className="p-5 rounded-2xl bg-[#0E0E0E] border border-white/[0.08] space-y-4 shadow-md flex flex-col justify-between"
                >
                  {/* Header */}
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <Swords className="w-4 h-4 text-[#E63946]" />
                      <span className="font-display font-black text-white text-sm">{pair.code}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                        BO3
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {match?.isPublished && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-500/30 font-bold">
                          PUBLISHED
                        </span>
                      )}
                      {match?.status === 'COMPLETED' && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold">
                          {match.seriesScoreA} - {match.seriesScoreB}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Automatic Pairings Display */}
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-xl bg-[#141414] border border-white/[0.06] flex items-center justify-between">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[10px] font-mono text-[#E63946] bg-[#C1121F]/15 px-1.5 py-0.5 rounded border border-[#C1121F]/30 font-bold shrink-0">
                          {pair.teamASeed}
                        </span>
                        <span className="text-xs font-bold text-white truncate">
                          {teamAName}
                        </span>
                      </div>
                      <span className="text-xs font-mono font-bold text-white/80 px-2">
                        {match?.status === 'COMPLETED' ? match.seriesScoreA : '-'}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-[#141414] border border-white/[0.06] flex items-center justify-between">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[10px] font-mono text-[#E63946] bg-[#C1121F]/15 px-1.5 py-0.5 rounded border border-[#C1121F]/30 font-bold shrink-0">
                          {pair.teamBSeed}
                        </span>
                        <span className="text-xs font-bold text-white truncate">
                          {teamBName}
                        </span>
                      </div>
                      <span className="text-xs font-mono font-bold text-white/80 px-2">
                        {match?.status === 'COMPLETED' ? match.seriesScoreB : '-'}
                      </span>
                    </div>
                  </div>

                  {/* Super Admin Edits: Date & Time */}
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div>
                      <label className="text-[#71717A] block mb-1 font-semibold uppercase">Date</label>
                      <input
                        type="date"
                        value={matchDate || ''}
                        onChange={(e) => {
                          const mid = match?.id || `KNOCKOUT-${pair.code}`;
                          updateMatchSchedule(mid, { date: e.target.value });
                        }}
                        className="w-full px-2 py-1 rounded bg-[#181818] border border-white/10 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[#71717A] block mb-1 font-semibold uppercase">Time</label>
                      <input
                        type="time"
                        value={matchTime || ''}
                        onChange={(e) => {
                          const mid = match?.id || `KNOCKOUT-${pair.code}`;
                          updateMatchSchedule(mid, { time: e.target.value });
                        }}
                        className="w-full px-2 py-1 rounded bg-[#181818] border border-white/10 text-white font-mono"
                      />
                    </div>
                  </div>

                  {/* Actions: Mark as Completed + Super Admin Controls + Publish */}
                  <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      {match && (match.status === 'COMPLETED' || match.status === 'WALKOVER') ? (
                        <button
                          type="button"
                          onClick={() => setSelectedMatchForModal(match)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{match.seriesScoreA} - {match.seriesScoreB} (Concluded)</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (match) {
                              setSelectedMatchForModal(match);
                            } else {
                              const autoRes = assignKnockoutMatch(
                                pair.code as any,
                                pair.standingA?.teamId,
                                pair.standingB?.teamId,
                                pair.defaultDate,
                                pair.defaultTime,
                                'Infinity Arena 1',
                                true
                              );
                              if (autoRes.match) {
                                setSelectedMatchForModal(autoRes.match);
                              }
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#C1121F]/20 hover:bg-[#C1121F]/30 border border-[#E63946]/40 text-[#E63946] hover:text-white text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Mark as Completed</span>
                        </button>
                      )}

                      {/* Super Admin Quick Actions */}
                      {match && role === 'SUPER_ADMIN' && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedMatchForModal(match)}
                            className="p-1 rounded bg-white/5 hover:bg-white/10 text-[#A1A1AA] hover:text-white transition-colors"
                            title="Edit Match Details"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        // Always ensure knockout match has latest resolved teams, date, time & venue
                        const autoRes = assignKnockoutMatch(
                          pair.code as any,
                          pair.standingA?.teamId,
                          pair.standingB?.teamId,
                          matchDate || pair.defaultDate,
                          matchTime || pair.defaultTime,
                          matchVenue || 'Infinity Esports Arena',
                          true
                        );
                        const mid = autoRes.match?.id || match?.id || `KNOCKOUT-${pair.code}`;
                        await handlePublishMatch(mid);
                      }}
                      disabled={Boolean(match && publishingMatchId === match.id) || publishingMatchId === `KNOCKOUT-${pair.code}` || publishingMatchId === match?.id}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer',
                        match?.isPublished
                          ? 'bg-white/5 text-[#A1A1AA] hover:text-white border border-white/10'
                          : 'bg-[#C1121F] hover:bg-[#D90429] text-white shadow-sm'
                      )}
                    >
                      <Send className="w-3 h-3" />
                      <span>{match && publishingMatchId === match.id ? '...' : match?.isPublished ? 'Republish' : 'Publish'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center rounded-2xl bg-[#090909] border border-white/[0.06] flex flex-col items-center justify-center gap-2">
            <Clock className="w-6 h-6 text-amber-400 opacity-80 mb-1" />
            <h4 className="text-sm font-bold text-white uppercase font-display">
              No Knockout Stage Matches Scheduled
            </h4>
            <p className="text-xs text-[#A1A1AA] max-w-lg font-mono">
              All knockout stage matches have been cleared. Knockout fixtures will appear once Group Stage matches are completed or when simulation is run.
            </p>
          </div>
        )}

          {/* Contenders for Finals Status Badge Card */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-[#180B0D] to-[#0A0A0A] border border-[#E63946]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Flame className="w-5 h-5 text-[#E63946]" />
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-white block">
                  CONTENDERS FOR FINALS (LAST 4 SQUADS)
                </span>
                <span className="text-[11px] text-[#A1A1AA]">
                  Knockout winners automatically advance to Double Elimination with the official public badge.
                </span>
              </div>
            </div>

            <span className="px-3 py-1 rounded-[2px] bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/40 font-mono text-xs font-black tracking-wider">
              {contendersForFinals.length} / 4 Contenders Determined
            </span>
          </div>
        </div>
      )}

      {/* =========================================================================
          PANEL 4 — DOUBLE ELIMINATION (5 × BO3)
          ========================================================================= */}
      {activeStep === 'STEP_4_DOUBLE_ELIM' && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-[#0D0D0D] border border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-[#E63946]" />
              <h3 className="text-sm font-bold uppercase text-white tracking-wider">
                Double Elimination Bracket (UB-01, UB-02, UB Final, LB-01, LB Final)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setBracketResetStep(1);
                setShowResetBracketModal(true);
              }}
              className="text-xs text-[#A1A1AA] hover:text-white flex items-center gap-1 font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Bracket</span>
            </button>
          </div>

          {/* Contenders for Finals & Top Seed Opponent Selection (Requirements 17 & 18) */}
          <div className="p-5 rounded-2xl bg-gradient-to-b from-[#180A0D] via-[#0E0E0E] to-[#0A0A0A] border border-[#E63946]/40 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2.5">
                <Crown className="w-5 h-5 text-amber-400" />
                <div>
                  <h4 className="font-tech text-[13px] font-bold uppercase tracking-[0.18em] text-white">
                    CONTENDERS FOR FINALS & TOP SEED OPPONENT SELECTION
                  </h4>
                  <p className="text-[11px] text-[#A1A1AA]">
                    Top Seed is fetched dynamically from the Standings Table (ranked #1 on standings). Super Admin can choose/override if desired.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isManualTopSeed ? (
                  <span className="px-2.5 py-1 rounded-[2px] bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[10px] font-mono font-bold uppercase">
                    Super Admin Override
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-[2px] bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-mono font-bold uppercase">
                    Standings Top Seed
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-[2px] bg-white/5 text-[#A1A1AA] border border-white/10 text-[10px] font-mono font-bold uppercase">
                  {contenders.length} / 4 Contenders
                </span>
              </div>
            </div>

            {/* Super Admin Top Seed Selection / Override Control */}
            {role === 'SUPER_ADMIN' && contenders.length > 0 && (
              <div className="p-3.5 rounded-xl bg-[#141414] border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-amber-400" />
                      Super Admin Top Seed Selection:
                    </span>
                    {isManualTopSeed ? (
                      <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40 font-mono text-[10px] font-bold">
                        MANUAL OVERRIDE
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-[10px] font-bold">
                        AUTO: STANDINGS TABLE #1
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#A1A1AA]">
                    {isManualTopSeed
                      ? `Manually designated "${topSeed?.name}" as Top Seed. You can select another contender or reset to standings.`
                      : `Defaulting to team ranked #1 on the standings table (${contenders[0]?.name || 'Top Rank'}). You can manually pick any contender.`}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <label className="text-[11px] text-[#A1A1AA] font-semibold whitespace-nowrap">
                    Top Seed:
                  </label>
                  <select
                    value={manualTopSeedId || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setManualTopSeed(val ? val : null);
                      if (val) {
                        const chosen = contenders.find((c) => c.teamId === val);
                        notify('success', `Super Admin designated "${chosen?.name || 'team'}" as Top Seed.`);
                      } else {
                        notify('success', 'Reset Top Seed to auto: #1 on standings table.');
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#202020] border border-white/20 text-white text-xs font-semibold focus:outline-none focus:border-[#E63946]"
                  >
                    <option value="">
                      Auto: #1 on Standings ({contenders[0]?.name || 'Top Rank'})
                    </option>
                    {contenders.map((c) => (
                      <option key={`ts-select-${c.teamId}`} value={c.teamId}>
                        {c.name} [{c.tag}] {c.standingRank ? `(#${c.standingRank})` : ''} — {c.points} PTS
                      </option>
                    ))}
                  </select>

                  {isManualTopSeed && (
                    <button
                      type="button"
                      onClick={() => {
                        setManualTopSeed(null);
                        notify('success', 'Reset Top Seed to auto: #1 on standings table.');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Reset to Auto
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 4 Contenders Cards */}
            {contenders.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {contenders.map((c, i) => {
                  const isTop = topSeed?.teamId === c.teamId;
                  return (
                    <div
                      key={`contender-admin-${c.teamId}-${i}`}
                      className={cn(
                        'p-3.5 rounded-xl border text-xs space-y-2',
                        isTop
                          ? 'bg-gradient-to-b from-[#220B10] to-[#120507] border-[#E63946] shadow-[0_0_15px_rgba(230,57,70,0.3)]'
                          : 'bg-[#121212] border-white/[0.08]'
                      )}
                    >
                      <div className="flex items-center justify-between">
                        {isTop ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E63946] text-white font-black text-[9px] uppercase tracking-wider">
                            <Crown className="w-3 h-3" /> TOP SEED
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono text-[#71717A] uppercase">
                            Contender #{i + 1}
                          </span>
                        )}
                        <span className="text-[10px] font-mono text-[#71717A]">
                          {c.standingRank ? `Rank #${c.standingRank}` : c.sourceCode}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {c.logoUrl ? (
                          <img src={c.logoUrl} alt={c.name} className="w-7 h-7 rounded object-cover" />
                        ) : (
                          <div className="w-7 h-7 rounded bg-white/10 flex items-center justify-center font-bold text-white text-[10px]">
                            {c.tag}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <strong className="text-white block truncate">{c.name}</strong>
                          <span className="text-[10px] text-[#A1A1AA]">[{c.tag}]</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-[11px] font-mono text-[#A1A1AA]">
                        <span>Points: <strong className="text-white">{c.points}</strong></span>
                        <span>Kills: <strong className="text-amber-400">{c.totalKills}</strong></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 text-center rounded-xl bg-black/40 border border-white/[0.04] text-xs text-[#A1A1AA]">
                Knockout Stage matches have not yet concluded. Contenders for Finals will appear once KO matches finish.
              </div>
            )}

            {/* Top Seed Rule & Selection Panel (Requirement 18) */}
            {contenders.length >= 4 && topSeed && (
              <div className="p-4 rounded-xl bg-black/60 border border-amber-500/30 space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Top Seed: {topSeed.name} ({topSeed.points} PTS)
                  </span>
                  {isManualTopSeed && (
                    <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[9px] font-mono font-bold">
                      ADMIN CHOICE
                    </span>
                  )}
                  <span className="text-xs text-[#A1A1AA] hidden sm:inline">•</span>
                  <span className="text-xs text-white/90">
                    Team <strong>{topSeed.name}</strong> selects its opponent for Upper Bracket Match UB-01.
                  </span>
                </div>

                {!isMatchupsConfigured ? (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                    <div className="flex-1">
                      <label className="block text-[11px] text-[#A1A1AA] mb-1 font-semibold">
                        Select Opponent for Top Seed ({topSeed.name}):
                      </label>
                      <select
                        value={selectedOpponentId || contenders.filter((c) => c.teamId !== topSeed.teamId)[0]?.teamId || ''}
                        onChange={(e) => setSelectedOpponentId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#181818] border border-white/20 text-white text-xs font-semibold focus:outline-none focus:border-[#E63946]"
                      >
                        {contenders
                          .filter((c) => c.teamId !== topSeed.teamId)
                          .map((opp) => (
                            <option key={`opp-opt-${opp.teamId}`} value={opp.teamId}>
                              {opp.name} [{opp.tag}] — {opp.points} PTS, {opp.totalKills} Kills
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="sm:self-end">
                      <button
                        type="button"
                        onClick={() => {
                          if (role !== 'SUPER_ADMIN') {
                            notify('error', 'Only Super Admin can configure Double Elimination matchups.');
                            return;
                          }
                          const effectiveOpponentId =
                            selectedOpponentId ||
                            contenders.filter((c) => c.teamId !== topSeed.teamId)[0]?.teamId;
                          if (!effectiveOpponentId) {
                            notify('error', 'Please select an opponent for the Top Seed.');
                            return;
                          }
                          const res = configureDoubleElimMatchups(topSeed.teamId, effectiveOpponentId);
                          if (res.success) {
                            notify('success', `Double Elimination matchups configured! UB-01: ${topSeed.name} vs opponent. Matches are initially unpublished.`);
                          } else {
                            notify('error', res.error || 'Failed to configure matchups.');
                          }
                        }}
                        className="w-full sm:w-auto px-4 py-2 rounded-lg bg-[#C1121F] hover:bg-[#D90429] text-white text-xs font-bold uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(230,57,70,0.4)] cursor-pointer"
                      >
                        Confirm & Assign Matchups
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 rounded-lg bg-emerald-950/20 border border-emerald-500/30 text-xs text-emerald-300">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>
                        Upper Bracket Matchups Assigned: UB-01 and UB-02 are configured. Matches remain unpublished until explicitly published.
                      </span>
                    </div>
                    {role === 'SUPER_ADMIN' && (
                      <button
                        type="button"
                        onClick={() => {
                          resetDoubleElimMatchups();
                          notify('success', 'Double Elimination matchups reset. You may now re-select the Top Seed opponent.');
                        }}
                        className="px-3 py-1 rounded bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold transition-colors cursor-pointer shrink-0"
                      >
                        Reconfigure Opponent
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Double Elimination Match Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {doubleElimMatches.map((bMatch, idx) => {
              const isMatchFinished = bMatch.status === 'COMPLETED' || bMatch.status === 'WALKOVER';
              const scoreANum = typeof bMatch.scoreA === 'number' ? bMatch.scoreA : Number(bMatch.scoreA) || 0;
              const scoreBNum = typeof bMatch.scoreB === 'number' ? bMatch.scoreB : Number(bMatch.scoreB) || 0;

              const teamAWon = isMatchFinished && bMatch.teamA?.isDetermined && (
                bMatch.winner?.teamId === bMatch.teamA.teamId ||
                bMatch.winnerId === bMatch.teamA.teamId ||
                (scoreANum > scoreBNum && (!bMatch.winner?.teamId || bMatch.winner.teamId === bMatch.teamA.teamId))
              );

              const teamBWon = isMatchFinished && bMatch.teamB?.isDetermined && (
                bMatch.winner?.teamId === bMatch.teamB.teamId ||
                bMatch.winnerId === bMatch.teamB.teamId ||
                (scoreBNum > scoreANum && (!bMatch.winner?.teamId || bMatch.winner.teamId === bMatch.teamB.teamId))
              );

              const hasWinner = teamAWon || teamBWon;
              const teamALost = isMatchFinished && hasWinner && !teamAWon && bMatch.teamA?.isDetermined;
              const teamBLost = isMatchFinished && hasWinner && !teamBWon && bMatch.teamB?.isDetermined;

              return (
                <div
                  key={`de-card-${bMatch.id}-${idx}`}
                  className={cn(
                    'p-4 rounded-2xl bg-[#0E0E0E] border space-y-3 shadow-md transition-all',
                    isMatchFinished ? 'border-white/[0.12]' : 'border-white/[0.08]'
                  )}
                >
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-black text-white">{bMatch.id}</span>
                      {bMatch.isPublished ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold font-mono">
                          PUBLISHED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-white/[0.04] text-[#A1A1AA] border border-white/[0.08] text-[10px] font-bold font-mono">
                          UNPUBLISHED
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-white font-bold">
                      BO3
                    </span>
                  </div>

                  {/* Teams */}
                  <div className="space-y-2 py-1">
                    <div
                      className={cn(
                        'flex items-center justify-between p-2 rounded-lg border transition-all text-xs',
                        teamAWon
                          ? 'bg-gradient-to-r from-[#C1121F]/25 via-[#C1121F]/15 to-[#141414] border-[#E63946] border-l-4 border-l-[#E63946] shadow-[0_0_15px_rgba(230,57,70,0.2)] font-bold text-white'
                          : teamALost
                          ? 'bg-black/40 border-white/[0.03] border-l-4 border-l-transparent text-[#71717A] opacity-40 grayscale'
                          : 'bg-[#141414] border-white/[0.04] border-l-4 border-l-transparent text-white'
                      )}
                    >
                      <div className="flex items-center gap-1.5 truncate max-w-[170px]">
                        <span className="truncate font-medium">
                          {bMatch.teamA?.name || 'Awaiting Contender'}
                        </span>
                        {teamAWon && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-[#E63946] text-white text-[8.5px] font-black uppercase tracking-wider shrink-0">
                            <Check className="w-2.5 h-2.5 stroke-[3]" /> WIN
                          </span>
                        )}
                        {teamALost && (
                          <span className="text-[8px] font-bold text-[#52525B] uppercase tracking-wider shrink-0 px-1 py-0.2 rounded bg-white/[0.04]">
                            DEF.
                          </span>
                        )}
                      </div>
                      <span
                        className={cn(
                          'text-xs font-mono font-bold px-1.5 py-0.5 rounded',
                          teamAWon
                            ? 'bg-[#E63946] text-white shadow-sm font-black'
                            : teamALost
                            ? 'text-[#52525B] bg-transparent'
                            : 'text-white'
                        )}
                      >
                        {bMatch.scoreA}
                      </span>
                    </div>

                    <div
                      className={cn(
                        'flex items-center justify-between p-2 rounded-lg border transition-all text-xs',
                        teamBWon
                          ? 'bg-gradient-to-r from-[#C1121F]/25 via-[#C1121F]/15 to-[#141414] border-[#E63946] border-l-4 border-l-[#E63946] shadow-[0_0_15px_rgba(230,57,70,0.2)] font-bold text-white'
                          : teamBLost
                          ? 'bg-black/40 border-white/[0.03] border-l-4 border-l-transparent text-[#71717A] opacity-40 grayscale'
                          : 'bg-[#141414] border-white/[0.04] border-l-4 border-l-transparent text-white'
                      )}
                    >
                      <div className="flex items-center gap-1.5 truncate max-w-[170px]">
                        <span className="truncate font-medium">
                          {bMatch.teamB?.name || 'Awaiting Contender'}
                        </span>
                        {teamBWon && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-[#E63946] text-white text-[8.5px] font-black uppercase tracking-wider shrink-0">
                            <Check className="w-2.5 h-2.5 stroke-[3]" /> WIN
                          </span>
                        )}
                        {teamBLost && (
                          <span className="text-[8px] font-bold text-[#52525B] uppercase tracking-wider shrink-0 px-1 py-0.2 rounded bg-white/[0.04]">
                            DEF.
                          </span>
                        )}
                      </div>
                      <span
                        className={cn(
                          'text-xs font-mono font-bold px-1.5 py-0.5 rounded',
                          teamBWon
                            ? 'bg-[#E63946] text-white shadow-sm font-black'
                            : teamBLost
                            ? 'text-[#52525B] bg-transparent'
                            : 'text-white'
                        )}
                      >
                        {bMatch.scoreB}
                      </span>
                    </div>
                  </div>

                  {/* Schedule Details */}
                  <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                    <div>
                      <label className="text-[#71717A] block mb-0.5">Date</label>
                      <input
                        type="date"
                        value={(bMatch as any).date || '2026-10-01'}
                        onChange={(e) => {
                          updateMatchSchedule(bMatch.id, { date: e.target.value });
                        }}
                        className="w-full px-2 py-1 rounded bg-[#181818] border border-white/10 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[#71717A] block mb-0.5">Time</label>
                      <input
                        type="time"
                        value={(bMatch as any).time || '18:00'}
                        onChange={(e) => {
                          updateMatchSchedule(bMatch.id, { time: e.target.value });
                        }}
                        className="w-full px-2 py-1 rounded bg-[#181818] border border-white/10 text-white font-mono"
                      />
                    </div>
                  </div>

                  {/* BO3 Score Buttons & Edit Match Permission for Admins */}
                  <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-1 flex-wrap">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedMatchForModal(convertBracketToTournamentMatch(bMatch))}
                        className="px-2 py-1 rounded bg-[#C1121F]/20 hover:bg-[#C1121F]/30 border border-[#E63946]/40 text-[#E63946] hover:text-white text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        title="Edit full match details, scores, walkover, and result"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveDoubleElimScore(bMatch, 2, 0)}
                        className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-[10px] font-bold text-white cursor-pointer"
                      >
                        2-0
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveDoubleElimScore(bMatch, 2, 1)}
                        className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-[10px] font-bold text-white cursor-pointer"
                      >
                        2-1
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveDoubleElimScore(bMatch, 1, 2)}
                        className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-[10px] font-bold text-white cursor-pointer"
                      >
                        1-2
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveDoubleElimScore(bMatch, 0, 2)}
                        className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-[10px] font-bold text-white cursor-pointer"
                      >
                        0-2
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePublishMatch(bMatch.id)}
                      disabled={publishingMatchId === bMatch.id}
                      className={cn(
                        'px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer transition-colors',
                        bMatch.isPublished
                          ? 'bg-white/10 hover:bg-white/20 text-[#D4D4D8] border border-white/10'
                          : 'bg-[#C1121F] hover:bg-[#D90429] text-white shadow-[0_0_10px_rgba(230,57,70,0.3)]'
                      )}
                    >
                      {publishingMatchId === bMatch.id ? '...' : (bMatch as any).isPublished ? 'Republish' : 'Publish'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          PANEL 5 — GRAND FINAL (1 × BO5)
          ========================================================================= */}
      {activeStep === 'STEP_5_GRAND_FINAL' && (
        <div className="space-y-6">
          <div className="max-w-3xl mx-auto p-6 rounded-2xl bg-gradient-to-b from-[#180D0E] to-[#0A0A0A] border border-[#C1121F]/40 shadow-2xl space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                  <Trophy className="w-7 h-7" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-impact text-3xl uppercase tracking-wide leading-none text-white">
                      GRAND FINAL
                    </h2>
                    {grandFinalMatch.isPublished ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold font-mono">
                        PUBLISHED
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-white/[0.04] text-[#A1A1AA] border border-white/[0.08] text-[10px] font-bold font-mono">
                        UNPUBLISHED
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-bold text-amber-400 font-mono">
                    BO5 • CHAMPIONSHIP CLIMAX
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMatchForModal(convertBracketToTournamentMatch(grandFinalMatch))}
                  className="px-3 py-1.5 rounded-xl bg-[#C1121F]/20 hover:bg-[#C1121F]/30 border border-[#E63946]/40 text-[#E63946] hover:text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Open match editor modal for Grand Final with full admin edit permissions"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Final Match</span>
                </button>

                <span className="px-3 py-1 rounded-[2px] bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-black">
                  BEST OF 5
                </span>
              </div>
            </div>

            {/* Finalist Teams (Upper Bracket Winner vs Lower Bracket Winner) */}
            {(() => {
              const isGFDone = grandFinalMatch.status === 'COMPLETED' || grandFinalMatch.status === 'WALKOVER';
              const gfScoreA = typeof grandFinalMatch.scoreA === 'number' ? grandFinalMatch.scoreA : Number(grandFinalMatch.scoreA) || 0;
              const gfScoreB = typeof grandFinalMatch.scoreB === 'number' ? grandFinalMatch.scoreB : Number(grandFinalMatch.scoreB) || 0;
              const gfTeamAWon = isGFDone && grandFinalMatch.teamA?.isDetermined && (
                grandFinalMatch.winner?.teamId === grandFinalMatch.teamA.teamId ||
                grandFinalMatch.winnerId === grandFinalMatch.teamA.teamId ||
                (gfScoreA > gfScoreB && (!grandFinalMatch.winner?.teamId || grandFinalMatch.winner.teamId === grandFinalMatch.teamA.teamId))
              );
              const gfTeamBWon = isGFDone && grandFinalMatch.teamB?.isDetermined && (
                grandFinalMatch.winner?.teamId === grandFinalMatch.teamB.teamId ||
                grandFinalMatch.winnerId === grandFinalMatch.teamB.teamId ||
                (gfScoreB > gfScoreA && (!grandFinalMatch.winner?.teamId || grandFinalMatch.winner.teamId === grandFinalMatch.teamB.teamId))
              );
              const gfHasWinner = gfTeamAWon || gfTeamBWon;
              const gfTeamALost = isGFDone && gfHasWinner && !gfTeamAWon && grandFinalMatch.teamA?.isDetermined;
              const gfTeamBLost = isGFDone && gfHasWinner && !gfTeamBWon && grandFinalMatch.teamB?.isDetermined;

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Team A (Upper Bracket Winner) */}
                  <div
                    className={cn(
                      'p-4 rounded-xl border space-y-2 transition-all',
                      gfTeamAWon
                        ? 'bg-gradient-to-r from-[#C1121F]/25 via-amber-500/10 to-[#141414] border-[#E63946] border-l-4 border-l-[#E63946] shadow-[0_0_20px_rgba(230,57,70,0.25)]'
                        : gfTeamALost
                        ? 'bg-black/40 border-white/[0.03] border-l-4 border-l-transparent opacity-40 grayscale'
                        : 'bg-[#141414] border-white/[0.06] border-l-4 border-l-transparent'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold text-[#71717A] block">
                        Upper Bracket Winner (Blue Side)
                      </span>
                      {gfTeamAWon && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30">
                          <Crown className="w-3 h-3" /> CHAMPION
                        </span>
                      )}
                      {gfTeamALost && (
                        <span className="text-[9px] font-bold text-[#52525B] uppercase px-1.5 py-0.2 rounded bg-white/[0.04]">
                          RUNNER-UP
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-base font-bold text-white">
                        {grandFinalMatch.teamA?.name || 'UB Final Winner'}
                      </span>
                      <span
                        className={cn(
                          'text-xl font-mono font-black',
                          gfTeamAWon
                            ? 'text-white bg-[#E63946] px-2.5 py-0.5 rounded shadow-sm'
                            : gfTeamALost
                            ? 'text-[#52525B]'
                            : 'text-amber-400'
                        )}
                      >
                        {grandFinalMatch.scoreA}
                      </span>
                    </div>
                  </div>

                  {/* Team B (Lower Bracket Winner) */}
                  <div
                    className={cn(
                      'p-4 rounded-xl border space-y-2 transition-all',
                      gfTeamBWon
                        ? 'bg-gradient-to-r from-[#C1121F]/25 via-amber-500/10 to-[#141414] border-[#E63946] border-l-4 border-l-[#E63946] shadow-[0_0_20px_rgba(230,57,70,0.25)]'
                        : gfTeamBLost
                        ? 'bg-black/40 border-white/[0.03] border-l-4 border-l-transparent opacity-40 grayscale'
                        : 'bg-[#141414] border-white/[0.06] border-l-4 border-l-transparent'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold text-[#71717A] block">
                        Lower Bracket Winner (Red Side)
                      </span>
                      {gfTeamBWon && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30">
                          <Crown className="w-3 h-3" /> CHAMPION
                        </span>
                      )}
                      {gfTeamBLost && (
                        <span className="text-[9px] font-bold text-[#52525B] uppercase px-1.5 py-0.2 rounded bg-white/[0.04]">
                          RUNNER-UP
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-base font-bold text-white">
                        {grandFinalMatch.teamB?.name || 'LB Final Winner'}
                      </span>
                      <span
                        className={cn(
                          'text-xl font-mono font-black',
                          gfTeamBWon
                            ? 'text-white bg-[#E63946] px-2.5 py-0.5 rounded shadow-sm'
                            : gfTeamBLost
                            ? 'text-[#52525B]'
                            : 'text-amber-400'
                        )}
                      >
                        {grandFinalMatch.scoreB}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Schedule Inputs: Date & Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-[#A1A1AA] uppercase mb-1 block">
                  Grand Final Date
                </label>
                <input
                  type="date"
                  value={(grandFinalMatch as any).date || '2026-10-03'}
                  onChange={(e) => {
                    updateMatchSchedule(grandFinalMatch.id, { date: e.target.value });
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#181818] border border-white/10 text-white font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#A1A1AA] uppercase mb-1 block">
                  Grand Final Time
                </label>
                <input
                  type="time"
                  value={(grandFinalMatch as any).time || '18:00'}
                  onChange={(e) => {
                    updateMatchSchedule(grandFinalMatch.id, { time: e.target.value });
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#181818] border border-white/10 text-white font-mono text-xs"
                />
              </div>
            </div>

            {/* BO5 Score Controls */}
            <div className="p-4 rounded-xl bg-[#141414] border border-white/[0.06] space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-white block">
                Record BO5 Championship Score (First to 3 Wins)
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  [3, 0],
                  [3, 1],
                  [3, 2],
                  [2, 3],
                  [1, 3],
                  [0, 3],
                ].map(([sA, sB]) => (
                  <button
                    key={`${sA}-${sB}`}
                    type="button"
                    onClick={() => handleSaveGrandFinalScore(sA, sB)}
                    className="px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono font-bold text-white transition-colors cursor-pointer"
                  >
                    {sA} - {sB}
                  </button>
                ))}
              </div>
            </div>

            {/* Publish Grand Final Announcement */}
            <div className="pt-2 flex items-center justify-between">
              <div className="text-xs text-[#A1A1AA]">
                Publishing sends official Grand Final notifications to both finalist captains.
              </div>

              <button
                type="button"
                onClick={() => handlePublishMatch('GF-M6')}
                disabled={publishingMatchId === 'GF-M6'}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#C1121F] to-[#E63946] hover:from-[#D90429] hover:to-[#EF233C] text-white font-display text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-[0_0_25px_rgba(230,57,70,0.5)] cursor-pointer transition-all"
              >
                <Trophy className="w-4 h-4 text-amber-300" />
                <span>
                  {publishingMatchId === 'GF-M6'
                    ? 'Publishing...'
                    : grandFinalMatch.isPublished
                    ? 'Republish Grand Final'
                    : 'Publish Grand Final'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MATCH DETAILS & RESULT ENTRY MODAL (Requirement 3, 4, 6)
          ========================================================================= */}
      {selectedMatchForModal && (
        <MatchDetailsModal
          match={selectedMatchForModal}
          isOpen={Boolean(selectedMatchForModal)}
          onClose={() => setSelectedMatchForModal(null)}
          onUpdateMatch={(updated) => {
            setSelectedMatchForModal(null);
            notify('success', `Match ${updated.formattedMatchNumber} successfully updated.`);
          }}
        />
      )}

      {/* =========================================================================
          SIMULATE ENTIRE TOURNAMENT MODAL (Requirement 7)
          ========================================================================= */}
      {showSimulateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl max-w-lg w-full p-6 space-y-5 animate-in zoom-in-95 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
            <div className="flex items-center gap-3 border-b border-white/[0.08] pb-4">
              <div className="w-10 h-10 rounded-xl bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/40 flex items-center justify-center">
                <Play className="w-5 h-5 fill-current" />
              </div>
              <div>
                <h3 className="text-base font-black text-white uppercase font-display">
                  Simulate Entire Tournament
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  Automatically simulate all 24 Group, 4 Knockout, 5 Double Elim, and Grand Final matches (34 total).
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1">
              <strong className="block font-bold">Real Tournament Simulation</strong>
              <p className="text-amber-300/80 leading-relaxed">
                Everything flows through the real tournament engine. Scores, kills, standings, points, tiebreakers, and playoff progression will be dynamically computed. This tool is intended for testing and verification.
              </p>
            </div>

            {/* Simulation Mode Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-white uppercase tracking-wider block">
                Select Simulation Algorithm:
              </label>
              <div className="grid grid-cols-1 gap-2">
                {[
                  {
                    id: 'random',
                    title: 'Random Results',
                    desc: '50/50 competitive probability between matched squads',
                  },
                  {
                    id: 'seeded',
                    title: 'Weighted by Seed',
                    desc: 'Higher-seeded teams possess statistically favored win conditions',
                  },
                  {
                    id: 'fast',
                    title: 'Fast Simulation',
                    desc: 'Rapid deterministic execution across all tournament brackets',
                  },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    onClick={() => setSimulationMode(opt.id as any)}
                    className={cn(
                      'p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all',
                      simulationMode === opt.id
                        ? 'bg-[#C1121F]/15 border-[#E63946] text-white'
                        : 'bg-[#141414] border-white/[0.06] text-[#A1A1AA] hover:border-white/20'
                    )}
                  >
                    <div>
                      <span className="font-bold text-xs block text-white">{opt.title}</span>
                      <span className="text-[11px] text-[#A1A1AA]">{opt.desc}</span>
                    </div>
                    <input
                      type="radio"
                      name="simulation_mode"
                      checked={simulationMode === opt.id}
                      onChange={() => setSimulationMode(opt.id as any)}
                      className="accent-[#E63946]"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-2 border-t border-white/[0.08] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSimulateModal(false)}
                disabled={isSimulating}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRunSimulation}
                disabled={isSimulating}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C1121F] to-[#E63946] hover:from-[#D90429] hover:to-[#EF233C] text-white text-xs font-black uppercase tracking-wider shadow-[0_0_20px_rgba(230,57,70,0.5)] transition-all flex items-center gap-2 cursor-pointer"
              >
                {isSimulating ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                    <span>Simulating All Matches...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Run Simulation</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          RESET TOURNAMENT & REMOVE ALL MATCHES MODAL (Requirement 8)
          ========================================================================= */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl max-w-lg w-full p-6 space-y-5 animate-in zoom-in-95 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
            <div className="flex items-center gap-3 border-b border-white/[0.08] pb-4">
              <div className="w-10 h-10 rounded-xl bg-red-500/20 text-red-400 border border-red-500/40 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h3 className="text-base font-black text-white uppercase font-display">
                  Reset Matches & Clear Stages
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  Reset all match results, unpublish fixtures, and remove playoff stage matches.
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-red-950/30 border border-red-500/30 text-red-300 space-y-1.5">
                <strong className="block text-red-400 font-bold uppercase tracking-wider text-[11px]">
                  What will be reset & removed:
                </strong>
                <ul className="list-disc list-inside space-y-1 text-red-200/90 text-[11px]">
                  <li>All matches across all stages (Group, Knockout, Double Elim, Grand Final) cleared (0 matches)</li>
                  <li><strong>Groups Unassigned:</strong> Teams removed from groups (ready to be drawn afresh in Group Draw)</li>
                  <li><strong>Contenders Cleared:</strong> Contenders for finals reset as if no matches have happened</li>
                  <li>Team standings, leaderboard points, and kill tallies reset</li>
                  <li>Double Elimination bracket progression and champion status cleared to unplayed TBD</li>
                </ul>
              </div>

              <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30 text-emerald-300 space-y-1">
                <strong className="block text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
                  Preserved strictly:
                </strong>
                <p className="text-emerald-200/90 text-[11px]">
                  Teams, approved registrations, squad logos, player rosters, and administrator accounts are safely preserved.
                </p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-2 flex-wrap">
              {removeAllConfirmStep === 1 ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setRemoveAllConfirmStep(2);
                      setResetConfirmStep(1);
                    }}
                    disabled={isResetting}
                    className="px-3.5 py-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 border border-red-500/40 text-red-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                    title="Completely remove all fixtures from all stages (0 matches total, preserves teams)"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Matches (Wipe to 0)</span>
                  </button>
                  {role === 'SUPER_ADMIN' && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowResetModal(false);
                        setDeleteAllTeamsStep(1);
                        setShowDeleteAllTeamsModal(true);
                      }}
                      disabled={isResetting}
                      className="px-3.5 py-2 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-500/60 text-red-200 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                      title="Super Admin: Delete all teams, rosters, and reset registration ID counter to 001"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                      <span>Delete All Teams (ID Restarts at 001)</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 p-2 rounded-xl bg-red-950/80 border border-red-500">
                  <span className="text-[11px] text-red-200 font-bold">Wipe fixtures to 0?</span>
                  <button
                    type="button"
                    onClick={handleRunRemoveAll}
                    disabled={isResetting}
                    className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase"
                  >
                    Confirm Wipe
                  </button>
                  <button
                    type="button"
                    onClick={() => setRemoveAllConfirmStep(1)}
                    className="px-2 py-1 rounded bg-white/10 text-white text-xs"
                  >
                    Back
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowResetModal(false);
                    setResetConfirmStep(1);
                    setRemoveAllConfirmStep(1);
                  }}
                  disabled={isResetting}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                {resetConfirmStep === 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setResetConfirmStep(2);
                      setRemoveAllConfirmStep(1);
                    }}
                    disabled={isResetting}
                    className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider shadow-[0_0_20px_rgba(220,38,38,0.5)] transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset All Matches...</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRunReset}
                    disabled={isResetting}
                    className="px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-black uppercase tracking-wider ring-2 ring-red-400 shadow-[0_0_25px_rgba(220,38,38,0.8)] transition-all flex items-center gap-2 cursor-pointer animate-pulse"
                  >
                    {isResetting ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                        <span>Resetting All Matches...</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>FINAL CONFIRMATION: YES, RESET ALL</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          RESET BRACKET CONFIRMATION MODAL (Asks Twice)
          ========================================================================= */}
      {showResetBracketModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-amber-500/40 rounded-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
            <div className="flex items-center gap-3 border-b border-white/[0.08] pb-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center">
                <RotateCcw className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white uppercase font-display">
                  {bracketResetStep === 1 ? 'Reset Playoff Bracket?' : 'Final Confirmation: Reset Bracket'}
                </h3>
                <span className="text-[10px] text-[#A1A1AA]">
                  Step {bracketResetStep} of 2 confirmation
                </span>
              </div>
            </div>

            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              {bracketResetStep === 1
                ? 'Are you sure you want to reset the Double Elimination playoff bracket? All UB and LB match scores and progression will be reverted to unplayed defaults.'
                : 'FINAL WARNING: Are you 100% sure? This will wipe all playoff results, scores, and crowned championship status. Click Confirm Reset to execute.'}
            </p>

            <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowResetBracketModal(false);
                  setBracketResetStep(1);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors"
              >
                Cancel
              </button>

              {bracketResetStep === 1 ? (
                <button
                  type="button"
                  onClick={() => setBracketResetStep(2)}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold uppercase tracking-wider transition-all"
                >
                  Continue to Step 2
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    resetBracket();
                    notify('success', 'Double elimination bracket reset to initial unplayed state.');
                    setShowResetBracketModal(false);
                    setBracketResetStep(1);
                  }}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider shadow-[0_0_15px_rgba(220,38,38,0.5)] transition-all animate-pulse"
                >
                  Yes, Reset Bracket Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          DELETE ALL TEAMS CONFIRMATION MODAL (Super Admin Only)
          ========================================================================= */}
      {role === 'SUPER_ADMIN' && showDeleteAllTeamsModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-red-600 rounded-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95 shadow-[0_10px_40px_rgba(220,38,38,0.4)]">
            <div className="flex items-center gap-3 border-b border-white/[0.08] pb-3">
              <div className="w-9 h-9 rounded-xl bg-red-600/20 text-red-400 border border-red-500/40 flex items-center justify-center">
                <Trash2 className="w-4 h-4 text-red-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white uppercase font-display">
                  {deleteAllTeamsStep === 1 ? 'Delete All Registered Teams?' : 'Final Warning: Wipe All Teams'}
                </h3>
                <span className="text-[10px] text-[#A1A1AA]">
                  Step {deleteAllTeamsStep} of 2 confirmation • Super Admin Only
                </span>
              </div>
            </div>

            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              {deleteAllTeamsStep === 1
                ? 'Are you sure you want to delete ALL teams and registrations? All squads, rosters, player data, and tournament fixtures will be permanently wiped from the database. The registration ID numbering will restart from WOW-2026-001 with the next registration onwards.'
                : 'FINAL WARNING: Are you ABSOLUTELY sure? This action is IRREVERSIBLE. All registered squads will be erased and the database will be empty. Click Confirm Delete All Teams to execute.'}
            </p>

            <div className="p-3 rounded-xl bg-red-950/30 border border-red-500/30 text-[11px] text-red-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>
                Next registration will begin with ID: <strong className="font-mono text-white">WOW-2026-001</strong>
              </span>
            </div>

            <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteAllTeamsModal(false);
                  setDeleteAllTeamsStep(1);
                }}
                disabled={isResetting}
                className="px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>

              {deleteAllTeamsStep === 1 ? (
                <button
                  type="button"
                  onClick={() => setDeleteAllTeamsStep(2)}
                  disabled={isResetting}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                >
                  Continue to Step 2
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRunDeleteAllTeams}
                  disabled={isResetting}
                  className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-black uppercase tracking-wider shadow-[0_0_20px_rgba(220,38,38,0.7)] transition-all animate-pulse cursor-pointer"
                >
                  {isResetting ? 'Deleting All Teams...' : 'Confirm Delete All Teams'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          DELETE MATCH CONFIRMATION MODAL (Requirement 6 - Super Admin Only)
          ========================================================================= */}
      {matchToDelete && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
            <div className="flex items-center gap-3 border-b border-white/[0.08] pb-3">
              <div className="w-9 h-9 rounded-xl bg-red-500/20 text-red-400 border border-red-500/40 flex items-center justify-center">
                <Trash2 className="w-4 h-4 text-red-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white uppercase font-display">
                  Delete Match Fixture
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  Super Admin authority confirmation
                </p>
              </div>
            </div>

            <p className="text-xs text-[#D4D4D8] leading-relaxed">
              Are you sure you want to permanently delete match fixture <strong className="text-white font-mono">{matchToDelete}</strong> from the tournament schedule? This action cannot be undone.
            </p>

            <div className="pt-2 border-t border-white/[0.08] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setMatchToDelete(null)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteFixture(matchToDelete)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Match</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
