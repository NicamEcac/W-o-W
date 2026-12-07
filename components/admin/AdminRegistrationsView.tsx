import React, { useState } from 'react';
import {
  Users,
  CheckCircle2,
  XCircle,
  Eye,
  Search,
  Filter,
  ShieldCheck,
  AlertTriangle,
  Mail,
  Calendar,
  Phone,
  Gamepad2,
  X,
  Send,
  Sparkles,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  Table as TableIcon,
  Shield,
  Clock,
  Check,
  Maximize2,
  Minimize2,
  Ban,
  RefreshCw,
  Lock,
  Unlock,
  RotateCcw,
  Camera,
  ShieldAlert,
  Trash2,
  Image as ImageIcon,
} from 'lucide-react';
import { useAdminStore } from '@/lib/admin/adminStore';
import { RegisteredTeamRecord, RejectionReasonOption } from '@/types/admin';
import { LaneIcon } from '@/components/common/LaneIcon';
import { cn } from '@/lib/utils';

const REJECTION_REASONS: RejectionReasonOption[] = [
  'Incomplete player information',
  'Invalid MLBB ID',
  'Invalid team information',
  'Roster issue',
  'Duplicate registration',
  'Registration requirements not met',
  'Tournament full',
  'Other',
];

const DISQUALIFICATION_REASONS: string[] = [
  'Violation of tournament code of conduct',
  'Roster tampering or ineligible player',
  'Failure to check-in or unsportsmanlike behavior',
  'Use of unauthorized third-party software / scripts',
  'Administrative decision by Tournament Committee',
  'Other',
];

export const AdminRegistrationsView: React.FC = () => {
  const {
    registrations,
    approveRegistration,
    rejectRegistration,
    retryApprovalEmail,
    assignTeamGroup,
    setTeamPlayerCardsVisible,
    disqualifyTeam,
    reinstateTeam,
    informTeamsOfGroups,
    resetAndSeed15Teams,
    deleteAllTeams,
    deleteTeam,
    settings,
    updateSettings,
    role,
  } = useAdminStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'DISQUALIFIED'>('ALL');
  const [viewMode, setViewMode] = useState<'CARDS' | 'TABLE'>('CARDS');
  const [expandedTeamIds, setExpandedTeamIds] = useState<Set<string>>(new Set());
  const [retryingEmailId, setRetryingEmailId] = useState<string | null>(null);

  // Modal States
  const [viewingTeam, setViewingTeam] = useState<RegisteredTeamRecord | null>(null);
  const [approvingTeam, setApprovingTeam] = useState<RegisteredTeamRecord | null>(null);

  const [rejectingTeam, setRejectingTeam] = useState<RegisteredTeamRecord | null>(null);
  const [selectedReason, setSelectedReason] = useState<RejectionReasonOption>('Incomplete player information');
  const [customReasonNote, setCustomReasonNote] = useState('');

  const [disqualifyingTeam, setDisqualifyingTeam] = useState<RegisteredTeamRecord | null>(null);
  const [selectedDisqualifyReason, setSelectedDisqualifyReason] = useState<string>(DISQUALIFICATION_REASONS[0]);
  const [customDisqualifyNote, setCustomDisqualifyNote] = useState('');
  const [isSubmittingDisqualify, setIsSubmittingDisqualify] = useState(false);

  const [showInformGroupsModal, setShowInformGroupsModal] = useState(false);
  const [isInformingGroups, setIsInformingGroups] = useState(false);

  const [showResetDatabaseModal, setShowResetDatabaseModal] = useState(false);
  const [resetDatabaseStep, setResetDatabaseStep] = useState<1 | 2>(1);

  const [showDeleteAllTeamsModal, setShowDeleteAllTeamsModal] = useState(false);
  const [deleteAllTeamsStep, setDeleteAllTeamsStep] = useState<1 | 2>(1);
  const [teamToDelete, setTeamToDelete] = useState<RegisteredTeamRecord | null>(null);

  const [actionSuccessNotice, setActionSuccessNotice] = useState<string | null>(null);

  // Group & Workflow Calculations
  const approvedTeams = registrations.filter((r) => r.status === 'APPROVED');
  const disqualifiedTeams = registrations.filter((r) => r.status === 'DISQUALIFIED');
  const underReviewTeams = registrations.filter((r) => r.status === 'UNDER_REVIEW' || (r.status as string) === 'PENDING');
  const rejectedTeams = registrations.filter((r) => r.status === 'REJECTED');

  const groupedA = approvedTeams.filter((r) => r.group === 'A');
  const groupedB = approvedTeams.filter((r) => r.group === 'B');
  const groupedC = approvedTeams.filter((r) => r.group === 'C');
  const groupedD = approvedTeams.filter((r) => r.group === 'D');
  const totalGrouped = groupedA.length + groupedB.length + groupedC.length + groupedD.length;
  const isAll16Grouped = approvedTeams.length >= 16 && groupedA.length === 4 && groupedB.length === 4 && groupedC.length === 4 && groupedD.length === 4;
  const areGroupsInformed = Boolean(settings.groupsInformed);

  const handleRetryEmail = async (registrationId: string) => {
    setRetryingEmailId(registrationId);
    try {
      const res = await retryApprovalEmail(registrationId);
      if (res.success) {
        setActionSuccessNotice(`Acceptance email successfully resent to captain from infinitylanka.lk@gmail.com!`);
        setTimeout(() => setActionSuccessNotice(null), 5000);
      } else {
        setActionSuccessNotice(`Email retry failed: ${res.error || 'Network interruption'}`);
        setTimeout(() => setActionSuccessNotice(null), 5000);
      }
    } finally {
      setRetryingEmailId(null);
    }
  };

  // Toggle single team card expand/collapse
  const toggleExpand = (registrationId: string) => {
    setExpandedTeamIds((prev) => {
      const next = new Set(prev);
      if (next.has(registrationId)) {
        next.delete(registrationId);
      } else {
        next.add(registrationId);
      }
      return next;
    });
  };

  // Expand all / Collapse all
  const handleToggleExpandAll = () => {
    if (expandedTeamIds.size === filtered.length) {
      setExpandedTeamIds(new Set());
    } else {
      setExpandedTeamIds(new Set(filtered.map((t) => t.registrationId)));
    }
  };

  // Filter registrations
  const filtered = registrations.filter((team) => {
    const matchesSearch =
      team.teamName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      team.captainName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      team.captainEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      team.registrationId.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'UNDER_REVIEW'
        ? team.status === 'UNDER_REVIEW' || (team.status as string) === 'PENDING'
        : team.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Handle Group Assignment by Super Admin (Separate action from team approval)
  const handleAssignGroup = (team: RegisteredTeamRecord, group?: 'A' | 'B' | 'C' | 'D') => {
    if (team.status !== 'APPROVED') {
      setActionSuccessNotice(`Squad must be approved first before assigning to a tournament group.`);
      setTimeout(() => setActionSuccessNotice(null), 5000);
      return;
    }
    const res = assignTeamGroup(team.registrationId, group);
    if (res.success) {
      setActionSuccessNotice(
        group
          ? `Super Admin assigned "${team.teamName}" (${team.registrationId}) to Group ${group}. (Remains hidden from teams until all 16 slots are locked and informed).`
          : `Group assignment cleared for "${team.teamName}".`
      );
      setTimeout(() => setActionSuccessNotice(null), 5000);
    } else {
      setActionSuccessNotice(`Failed to assign group: ${res.error || 'Permission issue'}`);
      setTimeout(() => setActionSuccessNotice(null), 5000);
    }
  };

  // Handle Approve Action (Approving a team does NOT require or assign a group)
  const handleConfirmApproval = async () => {
    if (!approvingTeam) return;
    const res = await approveRegistration(approvingTeam.registrationId);
    if (res.success) {
      setActionSuccessNotice(
        `Squad "${approvingTeam.teamName}" (${approvingTeam.registrationId}) approved! Official acceptance email dispatched to ${approvingTeam.captainEmail}. Group assignment can now be made separately.`
      );
      setApprovingTeam(null);
      setTimeout(() => setActionSuccessNotice(null), 6000);
    } else {
      // Close the dialog and go to the top, where the notice is shown
      setApprovingTeam(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setActionSuccessNotice(`Failed to approve team: ${res.error || 'Permission issue'}`);
      setTimeout(() => setActionSuccessNotice(null), 10000);
    }
  };

  // Handle Reject Action
  const handleConfirmRejection = () => {
    if (!rejectingTeam) return;
    const res = rejectRegistration(
      rejectingTeam.registrationId,
      selectedReason,
      customReasonNote
    );
    if (res.success) {
      setActionSuccessNotice(
        `Registration ${rejectingTeam.registrationId} rejected. Reason logged and respectful notification dispatched to ${rejectingTeam.captainEmail} from infinitylanka.lk@gmail.com.`
      );
      setRejectingTeam(null);
      setCustomReasonNote('');
      setTimeout(() => setActionSuccessNotice(null), 6000);
    }
  };

  // Handle Disqualify Action (Super Admin can disqualify ANY team at ANY time)
  const handleConfirmDisqualification = async () => {
    if (!disqualifyingTeam) return;
    setIsSubmittingDisqualify(true);
    try {
      const fullReason = customDisqualifyNote.trim()
        ? `${selectedDisqualifyReason} (${customDisqualifyNote.trim()})`
        : selectedDisqualifyReason;
      const res = await disqualifyTeam(disqualifyingTeam.registrationId, fullReason);
      if (res.success) {
        setActionSuccessNotice(
          `Squad "${disqualifyingTeam.teamName}" (${disqualifyingTeam.registrationId}) has been DISQUALIFIED. Disqualification saved to database, removed from tournament grouping, and official notice dispatched to ${disqualifyingTeam.captainEmail}.`
        );
        setDisqualifyingTeam(null);
        setCustomDisqualifyNote('');
        setTimeout(() => setActionSuccessNotice(null), 6000);
      } else {
        setActionSuccessNotice(`Disqualification failed: ${res.error}`);
        setTimeout(() => setActionSuccessNotice(null), 6000);
      }
    } finally {
      setIsSubmittingDisqualify(false);
    }
  };

  // Handle Reinstate Action
  const handleReinstateTeam = async (team: RegisteredTeamRecord) => {
    const res = await reinstateTeam(team.registrationId);
    if (res.success) {
      setActionSuccessNotice(
        `Squad "${team.teamName}" (${team.registrationId}) reinstated by Super Admin. Status reset to APPROVED.`
      );
      setTimeout(() => setActionSuccessNotice(null), 5000);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setActionSuccessNotice(`Failed to reinstate: ${res.error}`);
      setTimeout(() => setActionSuccessNotice(null), 10000);
    }
  };

  // Handle Inform Teams of Their Groups (Dispatches official draw notice to all 16 captains)
  const handleInformTeamsOfGroups = async () => {
    setIsInformingGroups(true);
    try {
      const res = await informTeamsOfGroups();
      if (res.success) {
        setActionSuccessNotice(
          `🎉 Official Group Stage Draw published! All 16 team captains have been dispatched their official group assignments.`
        );
        setShowInformGroupsModal(false);
        setTimeout(() => setActionSuccessNotice(null), 7000);
      } else {
        setActionSuccessNotice(`Failed to inform teams: ${res.error}`);
        setTimeout(() => setActionSuccessNotice(null), 7000);
      }
    } finally {
      setIsInformingGroups(false);
    }
  };

  // Handle Reset Database to 15 Dummy Teams
  const handleResetDatabase = () => {
    const res = resetAndSeed15Teams();
    if (res.success) {
      setActionSuccessNotice(
        `Database reset! Cleared existing teams and loaded 15 complete, authentic dummy squads with 7-player rosters ready for testing.`
      );
      setShowResetDatabaseModal(false);
      setTimeout(() => setActionSuccessNotice(null), 6000);
    }
  };

  // Handle Delete All Teams (Super Admin requirement)
  const handleDeleteAllTeams = () => {
    const res = deleteAllTeams();
    if (res.success) {
      setActionSuccessNotice(
        `All teams wiped! The team database is now clean. The next team registration will start from ID WOW-2026-001.`
      );
      setShowDeleteAllTeamsModal(false);
      setDeleteAllTeamsStep(1);
      setTimeout(() => setActionSuccessNotice(null), 7000);
    } else {
      setActionSuccessNotice(`Failed to delete teams: ${res.error || 'Permission error'}`);
      setTimeout(() => setActionSuccessNotice(null), 5000);
    }
  };

  // Handle Delete Single Team
  const handleDeleteSingleTeam = (registrationId: string) => {
    const res = deleteTeam(registrationId);
    if (res.success) {
      setActionSuccessNotice(res.message || 'Team successfully deleted.');
      setTeamToDelete(null);
      setTimeout(() => setActionSuccessNotice(null), 5000);
    } else {
      setActionSuccessNotice(`Failed to delete team: ${res.error || 'Permission error'}`);
      setTimeout(() => setActionSuccessNotice(null), 5000);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-tech text-[10px] uppercase font-bold tracking-[0.26em] text-white bg-[#E11D2E] pl-2.5 pr-4 py-1 clip-slant">
              SUPER ADMIN CAPABILITY
            </span>
          </div>
          <h1 className="font-impact text-4xl sm:text-5xl uppercase leading-[0.95] text-white mt-1">
            Team Registration Management
          </h1>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Review rosters, approve teams, assign groups, inform participants once all 16 are grouped, and manage disqualifications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Super Admin Player Photo Requirement Toggle */}
          {role === 'SUPER_ADMIN' && (
            <button
              type="button"
              onClick={() => {
                const newVal = !settings.requirePlayerPhotos;
                updateSettings({ requirePlayerPhotos: newVal });
                setActionSuccessNotice(
                  newVal
                    ? 'Player photo upload is now MANDATORY for all team registrations.'
                    : 'Player photo upload is now OPTIONAL for team registrations.'
                );
                setTimeout(() => setActionSuccessNotice(null), 5000);
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer',
                settings.requirePlayerPhotos
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.3)]'
                  : 'bg-[#141414] hover:bg-white/10 border-white/10 text-[#A1A1AA] hover:text-white'
              )}
              title="Super Admin: Toggle whether player image upload is mandatory or optional during registration"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Player Photos: <strong>{settings.requirePlayerPhotos ? 'Mandatory' : 'Optional'}</strong></span>
            </button>
          )}

          {role === 'SUPER_ADMIN' && (
            <button
              type="button"
              onClick={() => {
                setDeleteAllTeamsStep(1);
                setShowDeleteAllTeamsModal(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/60 border border-red-500/40 text-xs font-bold text-red-300 hover:text-white transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
              title="Super Admin: Delete all registered teams, wipe database, and restart registration IDs from 001"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-400" />
              <span>Delete All Teams</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setResetDatabaseStep(1);
              setShowResetDatabaseModal(true);
            }}
            className="px-3 py-1.5 rounded-lg bg-[#141414] hover:bg-white/10 border border-white/10 text-xs font-bold text-[#A1A1AA] hover:text-white transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            title="Clear all existing team data and populate 15 complete realistic dummy squads"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#E63946]" />
            <span>Reset & Seed 15 Teams</span>
          </button>
          <span className="px-3 py-1.5 rounded-lg bg-[#141414] border border-white/10 text-white font-semibold text-xs font-mono">
            Total: {registrations.length} Teams
          </span>
        </div>
      </div>

      {/* Success Notification Banner */}
      {actionSuccessNotice && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/50 text-emerald-200 text-xs flex items-start gap-3 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">{actionSuccessNotice}</div>
        </div>
      )}

      {/* SUPER ADMIN GROUP STAGE DRAW & ANNOUNCEMENT CONSOLE */}
      <div className="rounded-2xl bg-gradient-to-r from-[#140809] via-[#0E0E10] to-[#08120B] border border-white/[0.08] p-5 shadow-[0_4px_30px_rgba(0,0,0,0.5)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/40">
                TOURNAMENT WORKFLOW
              </span>
              <span className="text-xs text-[#A1A1AA]">
                Registration → Approval → Group Assignment → Wait for 16 Teams → Inform Teams
              </span>
            </div>
            <h2 className="font-impact text-2xl sm:text-3xl text-white uppercase tracking-wide leading-none flex flex-wrap items-center gap-2">
              <span>Group Draw & Announcement Console</span>
              {areGroupsInformed ? (
                <span className="text-xs px-2.5 py-0.5 rounded-[2px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-mono font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Groups Announced to Teams
                </span>
              ) : (
                <span className="text-xs px-2.5 py-0.5 rounded-[2px] bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono font-bold flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" /> Groups Hidden from Teams
                </span>
              )}
            </h2>
            <p className="text-xs text-[#A1A1AA] max-w-3xl leading-relaxed">
              {areGroupsInformed
                ? 'Official group assignments have been communicated to all 16 squads and are published on the live tournament portal.'
                : 'Group information remains strictly confidential and hidden from teams until all 16 slots are grouped (4 per group) and the Super Admin clicks "Inform Teams of Their Groups".'}
            </p>
          </div>

          {/* "Inform Teams of Their Groups" Action Button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowInformGroupsModal(true)}
              disabled={!isAll16Grouped && !areGroupsInformed}
              className={cn(
                'px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all shadow-lg',
                isAll16Grouped
                  ? 'bg-[#C1121F] hover:bg-[#E63946] text-white shadow-[0_0_20px_rgba(193,18,31,0.5)] cursor-pointer'
                  : areGroupsInformed
                  ? 'bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer'
                  : 'bg-[#181818] text-[#71717A] border border-white/5 cursor-not-allowed opacity-75'
              )}
              title={
                isAll16Grouped
                  ? 'Click to notify all 16 squads of their official group draws'
                  : areGroupsInformed
                  ? 'Groups already announced. Click to re-dispatch notification.'
                  : `Disabled: Requires 16 approved & grouped teams (Current: ${totalGrouped}/16)`
              }
            >
              <Send className="w-4 h-4" />
              <span>
                {areGroupsInformed
                  ? 'Re-Inform Teams of Groups'
                  : 'Inform Teams of Their Groups'}
              </span>
            </button>
          </div>
        </div>

        {/* 4 Groups Live Distribution Tracker */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-white/[0.06]">
          {[
            { grp: 'A', squads: groupedA },
            { grp: 'B', squads: groupedB },
            { grp: 'C', squads: groupedC },
            { grp: 'D', squads: groupedD },
          ].map(({ grp, squads }) => (
            <div
              key={grp}
              className={cn(
                'p-3 rounded-xl border text-xs space-y-1',
                squads.length === 4
                  ? 'bg-emerald-950/20 border-emerald-500/30'
                  : squads.length > 4
                  ? 'bg-red-950/20 border-red-500/30'
                  : 'bg-[#141414] border-white/5'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-white font-mono flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#E63946]" />
                  Group {grp}
                </span>
                <span
                  className={cn(
                    'font-mono text-[11px] font-bold px-1.5 py-0.5 rounded',
                    squads.length === 4
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : squads.length > 4
                      ? 'bg-red-500/20 text-red-400'
                      : 'bg-white/10 text-[#A1A1AA]'
                  )}
                >
                  {squads.length}/4 Teams
                </span>
              </div>
              <div className="text-[11px] text-[#71717A] truncate font-sans">
                {squads.length > 0 ? squads.map((s) => s.teamName).join(', ') : 'No squads assigned yet'}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Controls Bar: Search, Filter, & View Mode Switcher */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#71717A]" />
          <input
            type="text"
            placeholder="Search by team, captain, email, or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#111111] border border-white/10 text-white placeholder-[#52525B] text-xs focus:outline-none focus:border-[#E63946]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Status Filter Tabs (Including Disqualified) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {[
              { key: 'ALL', label: 'All Teams', count: registrations.length },
              {
                key: 'UNDER_REVIEW',
                label: 'Pending Approval',
                count: underReviewTeams.length,
              },
              {
                key: 'APPROVED',
                label: 'Approved',
                count: approvedTeams.length,
              },
              {
                key: 'REJECTED',
                label: 'Rejected',
                count: rejectedTeams.length,
              },
              {
                key: 'DISQUALIFIED',
                label: 'Disqualified',
                count: disqualifiedTeams.length,
              },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  statusFilter === tab.key
                    ? 'bg-[#C1121F] text-white shadow-[0_0_12px_rgba(193,18,31,0.4)]'
                    : 'bg-[#141414] text-[#A1A1AA] hover:text-white border border-white/5'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 text-[10px] rounded-full font-mono font-bold ${
                    statusFilter === tab.key ? 'bg-black/30 text-white' : 'bg-white/10 text-[#71717A]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* View Mode & Expand Controls */}
          <div className="flex items-center gap-1.5 ml-auto">
            {viewMode === 'CARDS' && filtered.length > 0 && (
              <button
                type="button"
                onClick={handleToggleExpandAll}
                className="px-2.5 py-1.5 rounded-lg bg-[#141414] hover:bg-white/10 border border-white/10 text-xs text-[#A1A1AA] hover:text-white flex items-center gap-1 transition-colors"
                title={expandedTeamIds.size === filtered.length ? 'Collapse All Cards' : 'Expand All Cards'}
              >
                {expandedTeamIds.size === filtered.length ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Collapse All</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Expand All</span>
                  </>
                )}
              </button>
            )}

            <div className="p-1 rounded-lg bg-[#141414] border border-white/10 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMode('CARDS')}
                className={cn(
                  'p-1.5 rounded text-xs transition-colors flex items-center gap-1',
                  viewMode === 'CARDS'
                    ? 'bg-[#C1121F] text-white font-bold'
                    : 'text-[#A1A1AA] hover:text-white'
                )}
                title="Expandable Cards View"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-[11px]">Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('TABLE')}
                className={cn(
                  'p-1.5 rounded text-xs transition-colors flex items-center gap-1',
                  viewMode === 'TABLE'
                    ? 'bg-[#C1121F] text-white font-bold'
                    : 'text-[#A1A1AA] hover:text-white'
                )}
                title="Dense Table View"
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-[11px]">Table</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* VIEW MODE 1: EXPANDABLE CARDS (Section L) */}
      {viewMode === 'CARDS' && (
        <div className="space-y-4">
          {registrations.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-[#0C0C0C] border border-white/[0.08] flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-[#71717A]">
                <Users className="w-6 h-6 text-[#E63946]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white uppercase font-display">No Registered Squads in Database</h3>
                <p className="text-xs text-[#A1A1AA] max-w-md mt-1">
                  All teams have been wiped. The database is empty and ready for fresh tournament submissions. The next team registration will be assigned ID <strong className="text-white font-mono">WOW-2026-001</strong>.
                </p>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={handleResetDatabase}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#E63946]" />
                  <span>Seed 15 Test Squads</span>
                </button>
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-[#71717A] rounded-2xl bg-[#0C0C0C] border border-white/[0.08]">
              No registrations found matching the criteria.
            </div>
          ) : (
            filtered.map((team, idx) => {
              const isExpanded = expandedTeamIds.has(team.registrationId);
              const isApproved = team.status === 'APPROVED';
              const isRejected = team.status === 'REJECTED';
              const isDisqualified = team.status === 'DISQUALIFIED';
              const isPending = !isApproved && !isRejected && !isDisqualified;

              return (
                <div
                  key={`${team.registrationId}-${idx}`}
                  className={cn(
                    'rounded-2xl border transition-all duration-200 overflow-hidden',
                    isApproved
                      ? 'bg-gradient-to-r from-emerald-950/30 via-[#07130c] to-[#0A0A0A] border-emerald-500/60 border-l-4 border-l-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.18)]'
                      : (isRejected || isDisqualified)
                      ? 'bg-gradient-to-r from-red-950/40 via-[#180608] to-[#0A0A0A] border-red-500/60 border-l-4 border-l-red-500 shadow-[0_0_20px_rgba(239,68,68,0.22)]'
                      : 'bg-gradient-to-r from-amber-950/35 via-[#181303] to-[#0A0A0A] border-amber-500/60 border-l-4 border-l-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.18)]'
                  )}
                >
                  {/* Card Header Summary */}
                  <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      {/* Team Logo */}
                      <div className="w-12 h-12 rounded-xl bg-[#181818] border border-white/10 flex items-center justify-center font-bold text-white font-display overflow-hidden shrink-0">
                        {team.teamLogoUrl || team.teamLogoBase64 ? (
                          <img
                            src={team.teamLogoUrl || team.teamLogoBase64}
                            alt={team.teamName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-base">{team.teamName.slice(0, 2).toUpperCase()}</span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-white text-base tracking-wide flex items-center gap-1.5">
                            <span>{team.teamName}</span>
                            {team.clanName && (
                              <span className="text-xs font-normal text-[#A1A1AA]">
                                [{team.clanName}]
                              </span>
                            )}
                          </h3>

                          {/* Status Badge */}
                          {isApproved && team.emailStatus === 'FAILED' ? (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[2px] text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono">
                                <AlertTriangle className="w-3 h-3 text-amber-400" />
                                Approved • Email Failed
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRetryEmail(team.registrationId);
                                }}
                                disabled={retryingEmailId === team.registrationId}
                                className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-black font-bold text-[10px] uppercase font-mono tracking-wider transition-all inline-flex items-center gap-1 shadow-sm"
                              >
                                {retryingEmailId === team.registrationId ? 'Sending...' : 'Retry Email'}
                              </button>
                            </div>
                          ) : isApproved ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[2px] text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-mono">
                              <CheckCircle2 className="w-3 h-3" />
                              APPROVED
                            </span>
                          ) : null}
                          {isRejected && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[2px] text-[10px] font-bold bg-red-500/20 text-red-400 border border-red-500/40 font-mono shadow-[0_0_8px_rgba(239,68,68,0.2)]">
                              <XCircle className="w-3 h-3" />
                              REJECTED
                            </span>
                          )}
                          {isDisqualified && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[2px] text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/40 font-mono shadow-[0_0_8px_rgba(244,63,94,0.2)]">
                              <XCircle className="w-3 h-3" />
                              DISQUALIFIED
                            </span>
                          )}
                          {isPending && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[2px] text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono shadow-[0_0_8px_rgba(245,158,11,0.2)]">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                              PENDING APPROVAL
                            </span>
                          )}

                          {/* Assigned Group */}
                          {team.group ? (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono font-bold border border-emerald-500/30">
                              Group {team.group}
                            </span>
                          ) : (
                            <span
                              className="text-[10px] px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-400 font-mono font-bold border border-white/10"
                              title="Super Admin can assign this team to any group"
                            >
                              No Group (Unassigned)
                            </span>
                          )}
                        </div>

                        {/* Subtitle / Meta */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A1A1AA] mt-1">
                          <span>
                            ID:{' '}
                            <strong className="font-mono text-[#E63946]">
                              {team.registrationId}
                            </strong>
                          </span>
                          <span>•</span>
                          <span>
                            Captain: <strong className="text-white">{team.captainName}</strong>
                          </span>
                          <span>•</span>
                          <span>
                            Registered:{' '}
                            <strong className="text-white font-mono">
                              {team.submittedAt
                                ? new Date(team.submittedAt).toLocaleString([], {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : 'N/A'}
                            </strong>
                          </span>
                          <span>•</span>
                          <span className="text-white/80">
                            {team.players?.length || 7} Players Registered
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions and Toggle */}
                    <div className="flex items-center justify-between lg:justify-end gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-white/[0.06]">
                      <div className="flex items-center gap-2">
                        {/* Approve Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setApprovingTeam(team);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-950/50 hover:bg-emerald-600 border border-emerald-500/40 text-emerald-300 hover:text-white font-bold text-xs transition-all flex items-center gap-1.5"
                          title="Approve Team Registration"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>

                        {/* Reject Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingTeam(team);
                            setSelectedReason('Incomplete player information');
                            setCustomReasonNote('');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-red-950/50 hover:bg-red-600 border border-red-500/40 text-red-300 hover:text-white font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                          title="Reject Registration"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>

                        {/* Disqualify Button (Super Admin can disqualify ANY team at ANY time) */}
                        {role === 'SUPER_ADMIN' && team.status !== 'DISQUALIFIED' && (
                          <button
                            type="button"
                            onClick={() => {
                              setDisqualifyingTeam(team);
                              setSelectedDisqualifyReason(DISQUALIFICATION_REASONS[0]);
                              setCustomDisqualifyNote('');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-purple-950/50 hover:bg-purple-600 border border-purple-500/40 text-purple-300 hover:text-white font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                            title="Disqualify Squad and send official reason notice"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Disqualify</span>
                          </button>
                        )}

                        {role === 'SUPER_ADMIN' && team.status === 'DISQUALIFIED' && (
                          <button
                            type="button"
                            onClick={() => handleReinstateTeam(team)}
                            className="px-3 py-1.5 rounded-lg bg-amber-950/50 hover:bg-amber-600 border border-amber-500/40 text-amber-300 hover:text-white font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                            title="Reinstate Disqualified Squad"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reinstate</span>
                          </button>
                        )}

                        {/* Full Modal Viewer */}
                        <button
                          type="button"
                          onClick={() => setViewingTeam(team)}
                          className="p-1.5 rounded-lg bg-[#181818] hover:bg-white/10 text-[#D4D4D8] hover:text-white transition-colors"
                          title="Open Full Screen Modal"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Delete Squad Button (Super Admin) */}
                        {role === 'SUPER_ADMIN' && (
                          <button
                            type="button"
                            onClick={() => setTeamToDelete(team)}
                            className="p-1.5 rounded-lg bg-red-950/40 hover:bg-red-800 border border-red-500/30 text-red-400 hover:text-white transition-all cursor-pointer"
                            title="Delete Squad (Super Admin)"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* Expand / Collapse Button */}
                      <button
                        type="button"
                        onClick={() => toggleExpand(team.registrationId)}
                        className={cn(
                          'px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors',
                          isExpanded
                            ? 'bg-[#C1121F]/20 border-[#E63946]/40 text-[#E63946]'
                            : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-white'
                        )}
                      >
                        <span>{isExpanded ? 'Hide Roster' : 'View Roster'}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* EXPANDABLE ROSTER & DETAILS CONTENT */}
                  {isExpanded && (
                    <div className="p-4 sm:p-5 border-t border-white/[0.08] bg-black/40 space-y-4 animate-in fade-in duration-200">
                      {/* Captain Contacts Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#121212] border border-white/[0.06] text-xs">
                        <div className="flex items-center gap-2.5">
                          <Users className="w-4 h-4 text-[#E63946] shrink-0" />
                          <div className="min-w-0">
                            <span className="text-[10px] text-[#71717A] uppercase font-bold block">
                              Captain Full Name
                            </span>
                            <span className="font-semibold text-white truncate block">
                              {team.captainName}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <Mail className="w-4 h-4 text-[#E63946] shrink-0" />
                          <div className="min-w-0">
                            <span className="text-[10px] text-[#71717A] uppercase font-bold block">
                              Captain Email
                            </span>
                            <span className="font-semibold text-white truncate block">
                              {team.captainEmail}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <Phone className="w-4 h-4 text-[#E63946] shrink-0" />
                          <div className="min-w-0">
                            <span className="text-[10px] text-[#71717A] uppercase font-bold block">
                              WhatsApp Contact
                            </span>
                            <span className="font-semibold text-white truncate block">
                              {team.captainPhone || 'Not provided'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Public team page: player photo cards switch */}
                      {(() => {
                        const photoCount = (team.players || []).filter((p) => !!p.photoUrl).length;
                        const cardsOn = !team.hidePlayerCards;
                        return (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-[#0C0C0C] border border-white/[0.08] border-l-2 border-l-[#E11D2E] text-xs">
                            <div className="flex items-start gap-2.5">
                              <ImageIcon className="w-4 h-4 text-[#E63946] shrink-0 mt-0.5" />
                              <div>
                                <span className="font-tech text-[11px] font-bold uppercase tracking-[0.16em] text-white block">
                                  Player photo cards on team page
                                </span>
                                <span className="text-[11px] text-[#A1A1AA] block mt-0.5">
                                  {photoCount} of {(team.players || []).length} players uploaded a photo.
                                  {photoCount === 0
                                    ? ' With no photos the team page shows the simple roster list.'
                                    : cardsOn
                                    ? ' Visitors can swipe through the cards.'
                                    : ' Hidden: visitors see the simple roster list.'}
                                </span>
                              </div>
                            </div>
                            {role === 'SUPER_ADMIN' && (
                              <button
                                type="button"
                                role="switch"
                                aria-checked={cardsOn}
                                aria-label={`Player photo cards for ${team.teamName}`}
                                onClick={() => {
                                  const res = setTeamPlayerCardsVisible(team.registrationId, !cardsOn);
                                  if (!res.success && res.error) alert(res.error);
                                }}
                                className={cn(
                                  'shrink-0 inline-flex items-center gap-2 px-3 py-1.5 border font-tech text-[11px] font-bold uppercase tracking-[0.16em] transition-colors',
                                  cardsOn
                                    ? 'bg-[#E11D2E] border-[#E11D2E] text-white hover:bg-[#F0283A]'
                                    : 'bg-black/50 border-white/15 text-[#A1A1AA] hover:text-white hover:border-white/30'
                                )}
                              >
                                <span className={cn('w-2 h-2 rotate-45', cardsOn ? 'bg-white' : 'bg-[#52525B]')} />
                                {cardsOn ? 'Shown' : 'Hidden'}
                              </button>
                            )}
                          </div>
                        );
                      })()}

                      {/* Rejection Notice (if rejected) */}
                      {team.rejectionReason && (
                        <div className="p-3.5 rounded-xl bg-red-950/30 border border-red-500/40 text-xs flex items-start gap-2.5">
                          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider block">
                              Logged Rejection Reason: {team.rejectionReason}
                            </span>
                            {team.customRejectionNote && (
                              <p className="text-[#A1A1AA] text-[11px] mt-0.5">
                                Note: {team.customRejectionNote}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* 7-Player Roster Table with Lanes & LaneIcon */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                            <Gamepad2 className="w-4 h-4 text-[#E63946]" />
                            <span>Roster Lineup (5 Starters + 2 Substitutes)</span>
                          </h4>
                          <span className="text-[10px] text-[#A1A1AA] font-mono">
                            Verified MLBB Roster
                          </span>
                        </div>

                        <div className="rounded-xl border border-white/[0.08] overflow-hidden">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-[#141414] border-b border-white/[0.06] text-[#A1A1AA] uppercase text-[10px] font-bold">
                                <tr>
                                  <th className="py-2.5 px-3">Slot</th>
                                  <th className="py-2.5 px-3">Assigned Lane</th>
                                  <th className="py-2.5 px-3">In-Game Name (IGN)</th>
                                  <th className="py-2.5 px-3">Real Name</th>
                                  <th className="py-2.5 px-3">MLBB ID</th>
                                  <th className="py-2.5 px-3 text-right">Role</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/[0.04]">
                                {team.players?.map((player, idx) => {
                                  const isStarter = idx < 5;
                                  return (
                                    <tr
                                      key={idx}
                                      className="hover:bg-white/[0.02] transition-colors"
                                    >
                                      {/* Slot Index */}
                                      <td className="py-2.5 px-3 font-mono text-[11px] text-[#71717A]">
                                        #{idx + 1}
                                      </td>

                                      {/* Assigned Lane with LaneIcon */}
                                      <td className="py-2.5 px-3">
                                        <LaneIcon
                                          lane={player.lane || (isStarter ? 'Gold Lane' : 'Substitute')}
                                          size="xs"
                                          showLabel
                                        />
                                      </td>

                                      {/* IGN */}
                                      <td className="py-2.5 px-3 font-bold text-white flex items-center gap-1.5">
                                        <span>{player.ign}</span>
                                        {player.role === 'CAPTAIN' && (
                                          <span className="text-[9px] px-1.5 py-0.2 rounded font-bold uppercase bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/40 font-mono">
                                            Captain
                                          </span>
                                        )}
                                      </td>

                                      {/* Real Name */}
                                      <td className="py-2.5 px-3 text-[#D4D4D8]">
                                        {player.realName}
                                      </td>

                                      {/* MLBB ID */}
                                      <td className="py-2.5 px-3 font-mono text-[11px] text-[#A1A1AA]">
                                        {player.mlbbId}
                                      </td>

                                      {/* Role Tag */}
                                      <td className="py-2.5 px-3 text-right">
                                        <span
                                          className={cn(
                                            'text-[10px] px-2 py-0.5 rounded font-mono font-bold uppercase',
                                            isStarter
                                              ? 'bg-white/10 text-white'
                                              : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                                          )}
                                        >
                                          {isStarter ? 'Starter' : 'Substitute'}
                                        </span>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>

                      {/* Super Admin Group Assignment & Approval Actions */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-white/[0.06] bg-[#111111]/60 p-3 rounded-xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                            Tournament Group (Super Admin):
                          </span>
                          <div className="flex items-center gap-1">
                            {(['A', 'B', 'C', 'D'] as const).map((grp) => (
                              <button
                                key={grp}
                                type="button"
                                onClick={() => handleAssignGroup(team, grp)}
                                className={cn(
                                  'px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition-all',
                                  team.group === grp
                                    ? 'bg-emerald-500 text-black shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                                    : 'bg-[#181818] text-[#A1A1AA] hover:text-white border border-white/10 hover:border-emerald-500/40'
                                )}
                                title={`Assign ${team.teamName} to Group ${grp}`}
                              >
                                Group {grp}
                              </button>
                            ))}
                            {team.group && (
                              <button
                                type="button"
                                onClick={() => handleAssignGroup(team, undefined)}
                                className="px-2 py-1 rounded-lg text-xs font-mono text-[#71717A] hover:text-red-400 bg-[#181818] hover:bg-red-950/30 border border-white/10 transition-colors"
                                title="Remove group assignment (leave unassigned)"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {team.status !== 'APPROVED' && (
                            <button
                              type="button"
                              onClick={() => {
                                setApprovingTeam(team);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors flex items-center gap-1 shadow-[0_0_12px_rgba(16,185,129,0.3)]"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Confirm Approval & Send Email</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* VIEW MODE 2: DENSE TABLE (Requirement 7) */}
      {viewMode === 'TABLE' && (
        <div className="rounded-2xl bg-[#0C0C0C] border border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#121212] border-b border-white/[0.08] text-[#A1A1AA] uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Team</th>
                  <th className="py-3.5 px-4">Captain</th>
                  <th className="py-3.5 px-4">Registration ID</th>
                  <th className="py-3.5 px-4">Registration Time</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-center">Group (Super Admin)</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[#71717A]">
                      No registrations found matching the criteria.
                    </td>
                  </tr>
                ) : (
                  filtered.map((team, idx) => {
                    const isApproved = team.status === 'APPROVED';
                    const isRejected = team.status === 'REJECTED';
                    const isDisqualified = team.status === 'DISQUALIFIED';
                    const isPending = !isApproved && !isRejected && !isDisqualified;

                    return (
                      <tr
                        key={`${team.registrationId}-${idx}`}
                        className={cn(
                          'transition-colors',
                          isApproved
                            ? 'bg-emerald-950/20 hover:bg-emerald-950/30 border-l-4 border-emerald-500'
                            : (isRejected || isDisqualified)
                            ? 'bg-red-950/25 hover:bg-red-950/35 border-l-4 border-red-500'
                            : 'bg-amber-950/20 hover:bg-amber-950/30 border-l-4 border-amber-500'
                        )}
                      >
                        {/* Team Logo & Name */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-[#181818] border border-white/10 flex items-center justify-center font-bold text-white font-display overflow-hidden flex-shrink-0">
                              {team.teamLogoUrl || team.teamLogoBase64 ? (
                                <img
                                  src={team.teamLogoUrl || team.teamLogoBase64}
                                  alt={team.teamName}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span>{team.teamName.slice(0, 2).toUpperCase()}</span>
                              )}
                            </div>
                            <div>
                              <div className="font-bold text-white text-xs flex items-center gap-1.5">
                                <span>{team.teamName}</span>
                                {team.clanName && (
                                  <span className="text-[10px] font-normal text-[#71717A]">
                                    [{team.clanName}]
                                  </span>
                                )}
                              </div>
                              {team.group ? (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 font-mono font-bold">
                                  Group {team.group}
                                </span>
                              ) : (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400 font-mono">
                                  Unassigned
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Captain & Email */}
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-white">{team.captainName}</div>
                          <div className="text-[#71717A] text-[11px]">{team.captainEmail}</div>
                        </td>

                        {/* Registration ID */}
                        <td className="py-3.5 px-4">
                          <span className="font-mono text-[#E63946] font-bold">
                            {team.registrationId}
                          </span>
                        </td>

                        {/* Registration Time */}
                        <td className="py-3.5 px-4 text-[#A1A1AA] font-mono text-[11px] whitespace-nowrap">
                          {team.submittedAt
                            ? new Date(team.submittedAt).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'N/A'}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          {isApproved && team.emailStatus === 'FAILED' ? (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono shadow-sm">
                                <AlertTriangle className="w-3 h-3 text-amber-400" />
                                Email Failed
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRetryEmail(team.registrationId)}
                                disabled={retryingEmailId === team.registrationId}
                                className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-black font-bold text-[9px] uppercase font-mono tracking-wider transition-all"
                              >
                                {retryingEmailId === team.registrationId ? 'Retrying...' : 'Retry'}
                              </button>
                            </div>
                          ) : isApproved ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-mono shadow-[0_0_8px_rgba(16,185,129,0.2)]">
                              <CheckCircle2 className="w-3 h-3" />
                              APPROVED
                            </span>
                          ) : null}
                          {isRejected && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] text-[10px] font-bold bg-red-500/20 text-red-400 border border-red-500/40 font-mono shadow-[0_0_8px_rgba(239,68,68,0.2)]">
                              <XCircle className="w-3 h-3" />
                              REJECTED
                            </span>
                          )}
                          {isDisqualified && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/40 font-mono shadow-[0_0_8px_rgba(244,63,94,0.2)]">
                              <XCircle className="w-3 h-3" />
                              DISQUALIFIED
                            </span>
                          )}
                          {isPending && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono shadow-[0_0_8px_rgba(245,158,11,0.2)]">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                              PENDING APPROVAL
                            </span>
                          )}
                        </td>

                        {/* Group Assignment Column (Super Admin Responsibility) */}
                        <td className="py-3.5 px-4 text-center">
                          <div className="inline-flex items-center gap-1 bg-[#141414] p-1 rounded-lg border border-white/5">
                            {(['A', 'B', 'C', 'D'] as const).map((grp) => (
                              <button
                                key={grp}
                                type="button"
                                onClick={() => handleAssignGroup(team, grp)}
                                className={cn(
                                  'w-6 h-6 rounded text-[10px] font-mono font-bold transition-all',
                                  team.group === grp
                                    ? 'bg-emerald-500 text-black font-extrabold shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                                    : 'text-[#A1A1AA] hover:text-white hover:bg-white/10'
                                )}
                                title={`Assign ${team.teamName} to Group ${grp}`}
                              >
                                {grp}
                              </button>
                            ))}
                            {team.group && (
                              <button
                                type="button"
                                onClick={() => handleAssignGroup(team, undefined)}
                                className="w-5 h-5 rounded text-[9px] text-[#71717A] hover:text-red-400 hover:bg-red-950/40 transition-colors"
                                title="Unassign from group"
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        </td>

                        {/* Actions: VIEW, APPROVE, REJECT (Requirement 7) */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* VIEW */}
                            <button
                              type="button"
                              onClick={() => setViewingTeam(team)}
                              className="p-1.5 rounded-lg bg-[#181818] hover:bg-white/10 text-[#D4D4D8] hover:text-white transition-colors"
                              title="View Full Roster & Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* APPROVE */}
                            <button
                              type="button"
                              onClick={() => {
                                setApprovingTeam(team);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-950/40 hover:bg-emerald-600 border border-emerald-500/40 text-emerald-300 hover:text-white font-bold text-[11px] transition-all"
                              title="Approve Team Registration"
                            >
                              Approve
                            </button>

                            {/* REJECT */}
                            <button
                              type="button"
                              onClick={() => {
                                setRejectingTeam(team);
                                setSelectedReason('Incomplete player information');
                                setCustomReasonNote('');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-red-950/40 hover:bg-red-600 border border-red-500/40 text-red-300 hover:text-white font-bold text-[11px] transition-all cursor-pointer"
                              title="Reject Team Registration"
                            >
                              Reject
                            </button>

                            {/* DISQUALIFY (Super Admin) */}
                            {role === 'SUPER_ADMIN' && team.status !== 'DISQUALIFIED' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setDisqualifyingTeam(team);
                                  setSelectedDisqualifyReason(DISQUALIFICATION_REASONS[0]);
                                  setCustomDisqualifyNote('');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-purple-950/40 hover:bg-purple-600 border border-purple-500/40 text-purple-300 hover:text-white font-bold text-[11px] transition-all cursor-pointer"
                                title="Disqualify Squad and send official reason notice"
                              >
                                Disqualify
                              </button>
                            )}

                            {role === 'SUPER_ADMIN' && team.status === 'DISQUALIFIED' && (
                              <button
                                type="button"
                                onClick={() => handleReinstateTeam(team)}
                                className="px-2.5 py-1 rounded-lg bg-amber-950/40 hover:bg-amber-600 border border-amber-500/40 text-amber-300 hover:text-white font-bold text-[11px] transition-all cursor-pointer"
                                title="Reinstate Disqualified Squad"
                              >
                                Reinstate
                              </button>
                            )}

                            {/* DELETE (Super Admin) */}
                            {role === 'SUPER_ADMIN' && (
                              <button
                                type="button"
                                onClick={() => setTeamToDelete(team)}
                                className="p-1.5 rounded-lg bg-red-950/30 hover:bg-red-800 border border-red-500/30 text-red-400 hover:text-white transition-colors cursor-pointer"
                                title="Delete Team (Super Admin)"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================================================
          MODAL 1: FULL REVIEW DRAWER (Requirement 12)
          ================================================== */}
      {viewingTeam && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl max-w-3xl w-full p-6 space-y-5 max-h-[92vh] overflow-y-auto animate-in zoom-in-95 shadow-2xl">
            {/* Header with Team Brand */}
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-xl bg-[#1A1A1A] border border-white/10 flex items-center justify-center font-bold text-white font-display text-lg overflow-hidden shrink-0">
                  {viewingTeam.teamLogoUrl || viewingTeam.teamLogoBase64 ? (
                    <img
                      src={viewingTeam.teamLogoUrl || viewingTeam.teamLogoBase64}
                      alt={viewingTeam.teamName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{viewingTeam.teamName.slice(0, 2).toUpperCase()}</span>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-impact text-2xl text-white uppercase leading-none tracking-wide">
                      {viewingTeam.teamName}
                    </h3>
                    {viewingTeam.clanName && (
                      <span className="text-xs px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[#A1A1AA]">
                        Clan: {viewingTeam.clanName}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs">
                    <span className="text-[#E63946] font-mono font-bold">
                      ID: {viewingTeam.registrationId}
                    </span>
                    <span className="text-[#71717A]">•</span>
                    <span className="text-[#A1A1AA] flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#71717A]" />
                      Submitted: {new Date(viewingTeam.submittedAt).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingTeam(null)}
                className="p-1.5 rounded-lg text-[#71717A] hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Admin Confidential Notice Banner */}
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2 text-xs text-amber-300">
              <Shield className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Confidential Administrator View:</strong> Contact numbers and MLBB IDs are restricted to administrators. Public pages hide private details.
              </span>
            </div>

            {/* Status & Registration Time Banner */}
            <div
              className={cn(
                'p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs',
                viewingTeam.status === 'APPROVED'
                  ? 'bg-emerald-950/30 border-emerald-500/50 text-emerald-300'
                  : viewingTeam.status === 'REJECTED' || viewingTeam.status === 'DISQUALIFIED'
                  ? 'bg-red-950/35 border-red-500/50 text-red-300'
                  : 'bg-amber-950/30 border-amber-500/50 text-amber-300'
              )}
            >
              <div className="flex items-center gap-2">
                <span className="font-bold uppercase tracking-wider text-[11px]">Roster Status:</span>
                <span className="font-extrabold uppercase px-2.5 py-0.5 rounded bg-black/50 border border-white/10 font-mono text-[11px]">
                  {viewingTeam.status === 'APPROVED'
                    ? 'APPROVED'
                    : viewingTeam.status === 'REJECTED'
                    ? 'REJECTED'
                    : viewingTeam.status === 'DISQUALIFIED'
                    ? 'DISQUALIFIED'
                    : 'PENDING APPROVAL'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#E63946]" />
                <span className="text-[#A1A1AA]">Time of Registration:</span>
                <strong className="text-white font-mono">
                  {viewingTeam.submittedAt
                    ? new Date(viewingTeam.submittedAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : (viewingTeam as any).registrationTime || 'N/A'}
                </strong>
              </div>
            </div>

            {/* Captain Contacts Section */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#A1A1AA] mb-2 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#E63946]" />
                <span>Captain Information</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-3.5 rounded-xl bg-[#141414] border border-white/[0.06] text-xs">
                <div>
                  <span className="text-[10px] text-[#71717A] uppercase font-bold block">
                    Captain Name
                  </span>
                  <span className="font-semibold text-white">{viewingTeam.captainName}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#71717A] uppercase font-bold block">
                    Email Address
                  </span>
                  <span className="font-semibold text-white truncate block" title={viewingTeam.captainEmail}>
                    {viewingTeam.captainEmail}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#71717A] uppercase font-bold block">
                    WhatsApp Number
                  </span>
                  <span className="font-semibold text-emerald-400 font-mono">
                    {viewingTeam.captainPhone}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#71717A] uppercase font-bold block">
                    Alternate Phone
                  </span>
                  <span className="font-semibold text-[#D4D4D8] font-mono">
                    {viewingTeam.captainAltPhone || 'None provided'}
                  </span>
                </div>
              </div>
            </div>

            {/* Rejection Note if already rejected */}
            {viewingTeam.rejectionReason && (
              <div className="p-3.5 rounded-xl bg-red-950/30 border border-red-500/40 text-xs">
                <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider block mb-1">
                  Rejection Reason:
                </span>
                <span className="text-white font-semibold">
                  {viewingTeam.rejectionReason}
                </span>
                {viewingTeam.customRejectionNote && (
                  <p className="text-[#A1A1AA] mt-1 text-[11px]">
                    Note: {viewingTeam.customRejectionNote}
                  </p>
                )}
              </div>
            )}

            {/* Full Roster List (Admin Only) */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#D4D4D8] flex items-center gap-2">
                  <Gamepad2 className="w-4 h-4 text-[#E63946]" />
                  <span>Full Roster (IGN, Lane, MLBB ID, Photo)</span>
                </h4>
                <span className="text-[11px] text-[#71717A] font-mono">
                  {viewingTeam.players?.length || 0} Registered Members
                </span>
              </div>
              <div className="space-y-2">
                {viewingTeam.players?.map((player, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-[#141414] border border-white/[0.04] flex items-center justify-between text-xs hover:border-white/10 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {/* Player Photo / Avatar */}
                      <div className="w-9 h-9 rounded-lg bg-[#202020] border border-white/10 overflow-hidden flex items-center justify-center font-bold text-xs text-[#A1A1AA] shrink-0">
                        {player.photoUrl ? (
                          <img
                            src={player.photoUrl}
                            alt={player.ign}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{player.ign.slice(0, 2).toUpperCase()}</span>
                        )}
                      </div>

                      <LaneIcon
                        lane={player.lane || (idx < 5 ? 'Gold Lane' : 'Substitute')}
                        size="xs"
                        showLabel
                      />

                      <div>
                        <div className="font-bold text-white flex items-center gap-2">
                          <span className="text-sm">{player.ign}</span>
                          <span
                            className={`text-[9px] px-1.5 py-0.2 rounded font-mono uppercase font-bold ${
                              player.role === 'CAPTAIN'
                                ? 'bg-[#C1121F]/20 text-[#E63946]'
                                : player.role === 'SUBSTITUTE'
                                ? 'bg-purple-500/20 text-purple-400'
                                : 'bg-white/10 text-[#D4D4D8]'
                            }`}
                          >
                            {player.role}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#71717A]">
                          Real Name: <strong className="text-[#D4D4D8]">{player.realName}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-[10px] text-[#71717A] uppercase font-bold">MLBB ID</div>
                      <span className="font-mono text-xs text-white font-bold tracking-wider">
                        {player.mlbbId}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tournament Group Management (Super Admin Responsibility) */}
            <div className="p-4 rounded-xl bg-[#141414] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-[#A1A1AA] block">
                  Tournament Group Assignment (Super Admin)
                </span>
                <span className="text-xs text-white">
                  Current Status:{' '}
                  {viewingTeam.group ? (
                    <strong className="text-emerald-400 font-mono">Group {viewingTeam.group}</strong>
                  ) : (
                    <strong className="text-amber-400 font-mono">Unassigned (Pending Group Draw)</strong>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {(['A', 'B', 'C', 'D'] as const).map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => {
                      handleAssignGroup(viewingTeam, grp);
                      setViewingTeam({ ...viewingTeam, group: grp });
                    }}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all',
                      viewingTeam.group === grp
                        ? 'bg-emerald-500 text-black shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                        : 'bg-[#1C1C1E] text-[#A1A1AA] hover:text-white border border-white/10 hover:border-emerald-500/40'
                    )}
                  >
                    Group {grp}
                  </button>
                ))}
                {viewingTeam.group && (
                  <button
                    type="button"
                    onClick={() => {
                      handleAssignGroup(viewingTeam, undefined);
                      setViewingTeam({ ...viewingTeam, group: undefined });
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-mono text-[#71717A] hover:text-red-400 bg-[#1C1C1E] hover:bg-red-950/30 border border-white/10 transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Modal Bottom Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/[0.08]">
              {/* If Approved with Email Failed: allow Retry right here */}
              {viewingTeam.status === 'APPROVED' && viewingTeam.emailStatus === 'FAILED' ? (
                <button
                  type="button"
                  onClick={() => handleRetryEmail(viewingTeam.registrationId)}
                  disabled={retryingEmailId === viewingTeam.registrationId}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs transition-colors flex items-center gap-1.5"
                >
                  <Mail className="w-4 h-4" />
                  <span>{retryingEmailId === viewingTeam.registrationId ? 'Resending...' : 'Retry Approval Email'}</span>
                </button>
              ) : viewingTeam.status === 'UNDER_REVIEW' || (viewingTeam.status as string) === 'PENDING' ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setApprovingTeam(viewingTeam);
                      setViewingTeam(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-[0_0_12px_rgba(16,185,129,0.3)]"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve Team</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRejectingTeam(viewingTeam);
                      setSelectedReason('Incomplete player information');
                      setCustomReasonNote('');
                      setViewingTeam(null);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-red-950/40 hover:bg-red-600 border border-red-500/40 text-red-300 hover:text-white text-xs font-bold transition-all flex items-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Reject Team</span>
                  </button>
                </div>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={() => setViewingTeam(null)}
                className="px-4 py-2 rounded-xl bg-[#1C1C1E] text-white text-xs font-bold hover:bg-white/10 transition-colors"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================
          MODAL 2: ENHANCED APPROVE REGISTRATION MODAL
          Shows full team/player details (Roster, MLBB IDs, Photos)
          ================================================== */}
      {approvingTeam && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl max-w-2xl w-full p-6 space-y-5 animate-in zoom-in-95 my-8 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-base font-bold uppercase text-white font-display">
                    REVIEW & APPROVE SQUAD
                  </h3>
                  <p className="text-xs text-[#A1A1AA]">
                    Verify complete player roster, MLBB User IDs, and assigned lanes before acceptance
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setApprovingTeam(null)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Team Snapshot & Photo */}
            <div className="p-4 rounded-xl bg-[#141414] border border-white/[0.06] flex items-center gap-4">
              {approvingTeam.teamLogoUrl || approvingTeam.teamLogoBase64 ? (
                <img
                  src={approvingTeam.teamLogoUrl || approvingTeam.teamLogoBase64}
                  alt={approvingTeam.teamName}
                  className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0 bg-black"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[#E63946]/20 to-[#780000]/20 border border-white/10 flex items-center justify-center text-[#E63946] font-display font-black text-xl shrink-0">
                  {approvingTeam.teamName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-base font-bold text-white truncate">{approvingTeam.teamName}</h4>
                  {approvingTeam.clanName && (
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-white/10 text-white">
                      [{approvingTeam.clanName}]
                    </span>
                  )}
                  <span className="text-[10px] font-mono text-[#E63946] px-1.5 py-0.5 rounded bg-[#C1121F]/20 border border-[#C1121F]/30">
                    {approvingTeam.registrationId}
                  </span>
                </div>
                <div className="text-xs text-[#A1A1AA] flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>Captain: <strong className="text-white">{approvingTeam.captainName}</strong></span>
                  <span>Email: <strong className="text-white font-mono">{approvingTeam.captainEmail}</strong></span>
                  {approvingTeam.captainPhone && (
                    <span>Phone: <strong className="text-white font-mono">{approvingTeam.captainPhone}</strong></span>
                  )}
                </div>
              </div>
            </div>

            {/* Full Roster Details Table with MLBB IDs and Lanes */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                  <Gamepad2 className="w-3.5 h-3.5 text-[#E63946]" />
                  <span>Full Player Roster ({approvingTeam.players?.length || 0} Players)</span>
                </label>
                <span className="text-[10px] text-[#71717A]">5 Starters + Substitutes</span>
              </div>

              <div className="rounded-xl border border-white/[0.08] overflow-hidden bg-[#111111]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#181818] text-[#71717A] text-[10px] uppercase font-bold border-b border-white/[0.06]">
                    <tr>
                      <th className="py-2.5 px-3">Role / Lane</th>
                      <th className="py-2.5 px-3">In-Game Name</th>
                      <th className="py-2.5 px-3">MLBB ID</th>
                      <th className="py-2.5 px-3">Server / Zone</th>
                      <th className="py-2.5 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {approvingTeam.players && approvingTeam.players.length > 0 ? (
                      approvingTeam.players.map((p, idx) => (
                        <tr key={idx} className="hover:bg-white/[0.02]">
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-1.5">
                              {p.lane && <LaneIcon lane={p.lane} className="w-3.5 h-3.5 text-[#E63946]" />}
                              <span className="font-semibold text-white/90">{p.lane || 'Flex'}</span>
                            </div>
                          </td>
                          <td className="py-2 px-3 font-bold text-white">
                            {p.ign || p.name}
                            {p.isCaptain && (
                              <span className="ml-1.5 text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                C
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 font-mono text-[#D4D4D8]">
                            {p.mlbbId || 'N/A'}
                          </td>
                          <td className="py-2 px-3 font-mono text-[#71717A]">
                            {p.zoneId || p.serverId || '—'}
                          </td>
                          <td className="py-2 px-3 text-right">
                            {p.isSubstitute ? (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-[#A1A1AA]">
                                SUB
                              </span>
                            ) : (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-500/30">
                                STARTER
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-4 text-center text-[#71717A]">
                          No players recorded in registration data.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Decoupled Group Draw Notice */}
            <div className="p-3.5 rounded-xl bg-[#141414] border border-white/[0.06] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  Tournament Group Assignment
                </span>
                <span className="text-[10px] text-amber-400 font-semibold px-2 py-0.5 rounded bg-amber-400/10 border border-amber-400/20">
                  Separated Action
                </span>
              </div>
              <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                Approving this team confirms their tournament participation and dispatches the official approval email. Groups (A, B, C, D) are assigned separately and kept private until all 16 squads are finalized and the Super Admin initiates the official draw announcement.
              </p>
            </div>

            {/* Email Notification Notice */}
            <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30 text-[11px] text-emerald-200/90 leading-relaxed flex items-start gap-2">
              <Mail className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span>
                Official acceptance notification email will be dispatched to{' '}
                <strong>{approvingTeam.captainEmail}</strong> with Whispers of War branding, registration ID{' '}
                <code>{approvingTeam.registrationId}</code>, and tournament guidelines.
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={() => setApprovingTeam(null)}
                className="px-4 py-2.5 rounded-xl bg-[#1C1C1E] text-xs font-bold text-[#A1A1AA] hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmApproval}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm Approval & Send Email</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================
          MODAL 3: REJECT REGISTRATION MODAL (Requirement 9 & 10)
          ================================================== */}
      {rejectingTeam && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-3 border-b border-white/[0.08] pb-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/40 flex items-center justify-center text-red-400">
                <XCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-tech text-[13px] font-bold uppercase tracking-[0.18em] text-white">
                  REJECT REGISTRATION
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  Specify formal reason for team roster rejection
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#141414] border border-white/[0.04] text-xs space-y-1">
              <div>
                Team: <strong className="text-white">{rejectingTeam.teamName}</strong>
              </div>
              <div>
                Captain: <strong className="text-white">{rejectingTeam.captainName}</strong> (
                {rejectingTeam.captainEmail})
              </div>
              <div>
                Registration ID:{' '}
                <strong className="text-[#E63946] font-mono">
                  {rejectingTeam.registrationId}
                </strong>
              </div>
            </div>

            {/* Reason Dropdown (Requirement 9) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
                Rejection Reason (Official Record)
              </label>
              <select
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value as RejectionReasonOption)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white text-xs focus:outline-none focus:border-red-500"
              >
                {REJECTION_REASONS.map((r) => (
                  <option key={r} value={r} className="bg-[#141414] text-white">
                    {r}
                  </option>
                ))}
              </select>
            </div>

            {/* Custom Reason Note (Requirement 9) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
                Additional Clarification / Custom Note (Optional)
              </label>
              <textarea
                value={customReasonNote}
                onChange={(e) => setCustomReasonNote(e.target.value)}
                placeholder="e.g., Player 3 MLBB Server ID does not match documented zone..."
                rows={3}
                className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-white placeholder-[#52525B] text-xs focus:outline-none focus:border-red-500 resize-none"
              />
            </div>

            {/* Email Guidance Reminder (Requirement 10) */}
            <div className="p-3 rounded-xl bg-red-950/20 border border-red-500/30 text-[11px] text-red-200/90 leading-relaxed flex items-start gap-2">
              <Mail className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <span>
                A polite, respectful notification email will be sent from{' '}
                <code className="text-white">infinitylanka.lk@gmail.com</code> informing the captain
                that they may correct the issue and re-apply while slots remain open.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectingTeam(null)}
                className="px-4 py-2 rounded-xl bg-[#1C1C1E] text-xs font-bold text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRejection}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_20px_rgba(239,68,68,0.3)] transition-all cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                <span>Confirm Rejection</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          DISQUALIFICATION REASON & DISPATCH MODAL (Super Admin)
          ========================================================================= */}
      {disqualifyingTeam && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#0D0D0D] border border-red-500/50 p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2 text-red-500">
                <ShieldAlert className="w-5 h-5" />
                <h3 className="font-display font-black text-sm uppercase tracking-wider text-white">
                  DISQUALIFY SQUAD • SUPER ADMIN
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDisqualifyingTeam(null)}
                className="p-1 rounded-lg text-[#71717A] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Target Team Details */}
            <div className="p-3 rounded-xl bg-[#141414] border border-white/[0.06] text-xs space-y-1">
              <div>
                Team: <strong className="text-white">{disqualifyingTeam.teamName}</strong> {disqualifyingTeam.clanName && `[${disqualifyingTeam.clanName}]`}
              </div>
              <div>
                Captain: <strong className="text-white">{disqualifyingTeam.captainName}</strong> ({disqualifyingTeam.captainEmail})
              </div>
              <div>
                Registration ID:{' '}
                <strong className="text-red-400 font-mono">
                  {disqualifyingTeam.registrationId}
                </strong>
              </div>
              {disqualifyingTeam.group && (
                <div>
                  Current Group: <strong className="text-amber-400 font-mono">Group {disqualifyingTeam.group}</strong>
                </div>
              )}
            </div>

            {/* Disqualification Reason Category */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
                Official Disqualification Reason
              </label>
              <select
                value={selectedDisqualifyReason}
                onChange={(e) => setSelectedDisqualifyReason(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white text-xs focus:outline-none focus:border-red-500 cursor-pointer"
              >
                {DISQUALIFICATION_REASONS.map((r) => (
                  <option key={r} value={r} className="bg-[#141414] text-white">
                    {r}
                  </option>
                ))}
              </select>
            </div>

            {/* Detailed Explanation / Why Note */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
                Explanation to Captain (Why Disqualified)
              </label>
              <textarea
                value={customDisqualifyNote}
                onChange={(e) => setCustomDisqualifyNote(e.target.value)}
                placeholder="Explain clearly to the captain why the team has been disqualified..."
                rows={3}
                className="w-full px-3 py-2 rounded-xl bg-[#141414] border border-white/10 text-white placeholder-[#52525B] text-xs focus:outline-none focus:border-red-500 resize-none"
              />
            </div>

            {/* Email Dispatch Notice */}
            <div className="p-3 rounded-xl bg-red-950/20 border border-red-500/30 text-[11px] text-red-200/90 leading-relaxed flex items-start gap-2">
              <Mail className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <span>
                An official disqualification notice stating the reason will immediately be dispatched to{' '}
                <code className="text-white font-mono">{disqualifyingTeam.captainEmail}</code> from{' '}
                <code className="text-white">infinitylanka.lk@gmail.com</code>. The team will be marked DISQUALIFIED in the database.
              </span>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDisqualifyingTeam(null)}
                className="px-4 py-2 rounded-xl bg-[#1C1C1E] text-xs font-bold text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDisqualification}
                disabled={isSubmittingDisqualify}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_20px_rgba(239,68,68,0.4)] transition-all cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>{isSubmittingDisqualify ? 'Disqualifying...' : 'Confirm Disqualification'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* =========================================================================
          RESET & SEED 15 TEAMS CONFIRMATION MODAL (Asks Twice)
          ========================================================================= */}
      {showInformGroupsModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-[#C1121F]/40 rounded-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
            <div className="border-b border-white/[0.08] pb-3">
              <h3 className="text-sm font-bold text-white uppercase font-display">
                {areGroupsInformed ? 'Re-send Group Assignments?' : 'Announce Official Group Draw?'}
              </h3>
            </div>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              All 16 team captains will be emailed their group, and the groups become visible on the public
              site. This cannot be undone.
            </p>
            <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowInformGroupsModal(false)}
                disabled={isInformingGroups}
                className="px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleInformTeamsOfGroups}
                disabled={isInformingGroups}
                className="px-4 py-2 rounded-lg bg-[#C1121F] hover:bg-[#E63946] text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-60"
              >
                {isInformingGroups ? 'Sending…' : 'Yes, Inform All Captains'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showResetDatabaseModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-red-500/40 rounded-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
            <div className="flex items-center gap-3 border-b border-white/[0.08] pb-3">
              <div className="w-9 h-9 rounded-xl bg-red-500/20 text-red-400 border border-red-500/40 flex items-center justify-center">
                <RefreshCw className="w-4 h-4 text-red-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white uppercase font-display">
                  {resetDatabaseStep === 1 ? 'Reset Database & Seed 15 Squads?' : 'Final Warning: Reset Database'}
                </h3>
                <span className="text-[10px] text-[#A1A1AA]">
                  Step {resetDatabaseStep} of 2 confirmation
                </span>
              </div>
            </div>

            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              {resetDatabaseStep === 1
                ? 'Are you sure you want to clear all existing teams and registrations? This will seed 15 complete, realistic dummy squads with 7-player rosters for tournament testing.'
                : 'FINAL WARNING: Are you ABSOLUTELY sure? All current registrations and player rosters will be permanently wiped and replaced. Click Yes, Reset Database Now to confirm.'}
            </p>

            <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowResetDatabaseModal(false);
                  setResetDatabaseStep(1);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>

              {resetDatabaseStep === 1 ? (
                <button
                  type="button"
                  onClick={() => setResetDatabaseStep(2)}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                >
                  Continue to Step 2
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleResetDatabase}
                  className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-black uppercase tracking-wider shadow-[0_0_20px_rgba(220,38,38,0.7)] transition-all animate-pulse cursor-pointer"
                >
                  Yes, Reset Database Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          DELETE ALL TEAMS CONFIRMATION MODAL (Super Admin - Asks Twice)
          ========================================================================= */}
      {showDeleteAllTeamsModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-red-600 rounded-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95 shadow-[0_10px_40px_rgba(220,38,38,0.3)]">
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
                className="px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>

              {deleteAllTeamsStep === 1 ? (
                <button
                  type="button"
                  onClick={() => setDeleteAllTeamsStep(2)}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                >
                  Continue to Step 2
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDeleteAllTeams}
                  className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-black uppercase tracking-wider shadow-[0_0_20px_rgba(220,38,38,0.7)] transition-all animate-pulse cursor-pointer"
                >
                  Confirm Delete All Teams
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          DELETE SINGLE TEAM MODAL (Super Admin)
          ========================================================================= */}
      {teamToDelete && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-red-500/40 rounded-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95 shadow-xl">
            <div className="flex items-center gap-3 border-b border-white/[0.08] pb-3">
              <div className="w-9 h-9 rounded-xl bg-red-500/20 text-red-400 border border-red-500/40 flex items-center justify-center">
                <Trash2 className="w-4 h-4 text-red-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white uppercase font-display">
                  Delete Squad: {teamToDelete.teamName}
                </h3>
                <span className="text-[10px] font-mono text-[#A1A1AA]">
                  {teamToDelete.registrationId}
                </span>
              </div>
            </div>

            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              Are you sure you want to permanently delete squad <strong className="text-white">{teamToDelete.teamName}</strong>? All associated roster and match slots will be removed.
            </p>

            <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setTeamToDelete(null)}
                className="px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteSingleTeam(teamToDelete.registrationId)}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                Delete Team
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
