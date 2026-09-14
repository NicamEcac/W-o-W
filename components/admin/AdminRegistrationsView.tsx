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
} from 'lucide-react';
import { useAdminStore } from '@/lib/admin/adminStore';
import { RegisteredTeamRecord, RejectionReasonOption } from '@/types/admin';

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

export const AdminRegistrationsView: React.FC = () => {
  const { registrations, approveRegistration, rejectRegistration } = useAdminStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED'>('ALL');

  // Modal States
  const [viewingTeam, setViewingTeam] = useState<RegisteredTeamRecord | null>(null);
  const [approvingTeam, setApprovingTeam] = useState<RegisteredTeamRecord | null>(null);
  const [assignedGroup, setAssignedGroup] = useState<'A' | 'B' | 'C' | 'D'>('A');

  const [rejectingTeam, setRejectingTeam] = useState<RegisteredTeamRecord | null>(null);
  const [selectedReason, setSelectedReason] = useState<RejectionReasonOption>('Incomplete player information');
  const [customReasonNote, setCustomReasonNote] = useState('');
  const [actionSuccessNotice, setActionSuccessNotice] = useState<string | null>(null);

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

  // Handle Approve Action
  const handleConfirmApproval = () => {
    if (!approvingTeam) return;
    const res = approveRegistration(approvingTeam.registrationId, assignedGroup);
    if (res.success) {
      setActionSuccessNotice(
        `Registration ${approvingTeam.registrationId} approved and assigned to Group ${assignedGroup}. Acceptance email dispatched from infinitylanka.lk@gmail.com.`
      );
      setApprovingTeam(null);
      setTimeout(() => setActionSuccessNotice(null), 6000);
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

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/30">
              SUPER ADMIN CAPABILITY
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-wider font-display text-white mt-1">
            Team Registration Management
          </h1>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Review 7-player rosters, assign groups, and trigger official automated verification notifications.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-3 py-1.5 rounded-lg bg-[#141414] border border-white/10 text-white font-semibold">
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

      {/* Controls Bar: Search & Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#71717A]" />
          <input
            type="text"
            placeholder="Search by team, captain, email, or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#111111] border border-white/10 text-white placeholder-[#52525B] text-xs focus:outline-none focus:border-[#E63946]"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {(['ALL', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-[#C1121F] text-white shadow-[0_0_12px_rgba(193,18,31,0.4)]'
                  : 'bg-[#141414] text-[#A1A1AA] hover:text-white border border-white/5'
              }`}
            >
              {status === 'ALL'
                ? 'All'
                : status === 'UNDER_REVIEW'
                ? 'Pending'
                : status.charAt(0) + status.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* REGISTRATION TABLE (Requirement 7) */}
      <div className="rounded-2xl bg-[#0C0C0C] border border-white/[0.08] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#121212] border-b border-white/[0.08] text-[#A1A1AA] uppercase text-[10px] font-bold tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Team</th>
                <th className="py-3.5 px-4">Captain</th>
                <th className="py-3.5 px-4">Registration ID</th>
                <th className="py-3.5 px-4">Submitted Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#71717A]">
                    No registrations found matching the criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((team) => {
                  const isApproved = team.status === 'APPROVED';
                  const isRejected = team.status === 'REJECTED';
                  const isPending = !isApproved && !isRejected;

                  return (
                    <tr
                      key={team.registrationId}
                      className="hover:bg-white/[0.02] transition-colors"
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
                            {team.group && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 font-mono font-bold">
                                Group {team.group}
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

                      {/* Submitted Date */}
                      <td className="py-3.5 px-4 text-[#A1A1AA]">
                        {new Date(team.submittedAt).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {isApproved && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-mono">
                            <CheckCircle2 className="w-3 h-3" />
                            APPROVED
                          </span>
                        )}
                        {isRejected && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-500/15 text-red-400 border border-red-500/30 font-mono">
                            <XCircle className="w-3 h-3" />
                            REJECTED
                          </span>
                        )}
                        {isPending && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 font-mono">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                            UNDER REVIEW
                          </span>
                        )}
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
                              setAssignedGroup(team.group || 'A');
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
                            className="px-2.5 py-1 rounded-lg bg-red-950/40 hover:bg-red-600 border border-red-500/40 text-red-300 hover:text-white font-bold text-[11px] transition-all"
                            title="Reject Team Registration"
                          >
                            Reject
                          </button>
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

      {/* ==================================================
          MODAL 1: VIEW FULL ROSTER MODAL
          ================================================== */}
      {viewingTeam && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#1A1A1A] border border-white/10 flex items-center justify-center font-bold text-white font-display">
                  {viewingTeam.teamName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white uppercase font-display">
                    {viewingTeam.teamName}
                  </h3>
                  <p className="text-xs text-[#E63946] font-mono">
                    ID: {viewingTeam.registrationId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingTeam(null)}
                className="p-1 rounded-lg text-[#71717A] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Captain Contacts */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#141414] border border-white/[0.04] text-xs">
              <div>
                <span className="text-[10px] text-[#71717A] uppercase font-bold block">
                  Captain Real Name
                </span>
                <span className="font-semibold text-white">{viewingTeam.captainName}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#71717A] uppercase font-bold block">
                  Captain Email
                </span>
                <span className="font-semibold text-white truncate block">
                  {viewingTeam.captainEmail}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#71717A] uppercase font-bold block">
                  WhatsApp Phone
                </span>
                <span className="font-semibold text-white">{viewingTeam.captainPhone}</span>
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

            {/* 7-Player Roster List */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-2.5 flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-[#E63946]" />
                <span>Verified 7-Player Roster (5 Main + 2 Substitutes)</span>
              </h4>
              <div className="space-y-2">
                {viewingTeam.players?.map((player, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-[#141414] border border-white/[0.04] flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded bg-white/5 flex items-center justify-center font-mono text-[10px] font-bold text-[#A1A1AA]">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="font-bold text-white flex items-center gap-2">
                          <span>{player.ign}</span>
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
                    <div className="text-right font-mono text-[11px] text-[#A1A1AA]">
                      ID: <span className="text-white font-bold">{player.mlbbId}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setViewingTeam(null)}
                className="px-4 py-2 rounded-xl bg-[#1C1C1E] text-white text-xs font-bold hover:bg-white/10 transition-colors"
              >
                Close Roster
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================
          MODAL 2: APPROVE REGISTRATION MODAL (Requirement 8)
          ================================================== */}
      {approvingTeam && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-3 border-b border-white/[0.08] pb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase text-white font-display">
                  APPROVE REGISTRATION
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  Confirm team acceptance for tournament bracket
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#141414] border border-white/[0.04] text-xs space-y-1">
              <div>
                Team Name: <strong className="text-white">{approvingTeam.teamName}</strong>
              </div>
              <div>
                Captain: <strong className="text-white">{approvingTeam.captainName}</strong> (
                {approvingTeam.captainEmail})
              </div>
              <div>
                Registration ID:{' '}
                <strong className="text-[#E63946] font-mono">
                  {approvingTeam.registrationId}
                </strong>
              </div>
            </div>

            {/* Group Assignment (Requirement 8) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1.5">
                Assign Tournament Group
              </label>
              <div className="grid grid-cols-4 gap-2">
                {(['A', 'B', 'C', 'D'] as const).map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setAssignedGroup(grp)}
                    className={`py-2 rounded-xl text-xs font-bold font-mono transition-all ${
                      assignedGroup === grp
                        ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                        : 'bg-[#18181B] text-[#A1A1AA] hover:text-white border border-white/10'
                    }`}
                  >
                    Group {grp}
                  </button>
                ))}
              </div>
            </div>

            {/* Email Notification Notice (Requirement 11) */}
            <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30 text-[11px] text-emerald-200/90 leading-relaxed flex items-start gap-2">
              <Mail className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span>
                An official acceptance notification email will be dispatched to{' '}
                <strong>{approvingTeam.captainEmail}</strong> from{' '}
                <code className="text-white">infinitylanka.lk@gmail.com</code> with tournament reminders.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setApprovingTeam(null)}
                className="px-4 py-2 rounded-xl bg-[#1C1C1E] text-xs font-bold text-[#A1A1AA] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmApproval}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm & Send Email</span>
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
                <h3 className="text-sm font-bold uppercase text-white font-display">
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
                className="px-4 py-2 rounded-xl bg-[#1C1C1E] text-xs font-bold text-[#A1A1AA] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRejection}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_20px_rgba(239,68,68,0.3)] transition-all"
              >
                <XCircle className="w-4 h-4" />
                <span>Confirm Rejection</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
