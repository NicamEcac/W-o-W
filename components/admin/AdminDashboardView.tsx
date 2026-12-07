import React from 'react';
import {
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  Swords,
  Calendar,
  Activity,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Trophy,
  Flame,
  Settings as SettingsIcon,
  Mail,
  FileText,
} from 'lucide-react';
import { useAdminStore } from '@/lib/admin/adminStore';
import { useTournamentData } from '@/lib/tournament/store';
import { AdminTab } from './AdminLayout';

interface AdminDashboardViewProps {
  onNavigateTab: (tab: AdminTab) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ onNavigateTab }) => {
  const { user, role, settings, registrations, auditLogs, emailOutbox } = useAdminStore();
  const { matches } = useTournamentData();

  const isSuperAdmin = role === 'SUPER_ADMIN';

  // Metrics Calculation (Requirement 6)
  const totalRegistrations = registrations.length;
  const approvedTeams = registrations.filter((r) => r.status === 'APPROVED').length;
  const pendingRegistrations = registrations.filter(
    (r) => r.status === 'UNDER_REVIEW' || (r.status as string) === 'PENDING'
  ).length;
  const rejectedTeams = registrations.filter((r) => r.status === 'REJECTED').length;

  const matchesCompleted = matches.filter(
    (m) => m.status === 'COMPLETED' || m.status === 'WALKOVER'
  ).length;
  const matchesUpcoming = matches.filter(
    (m) => m.status === 'UPCOMING' || m.status === 'SCHEDULED' || m.status === 'LIVE'
  ).length;

  const tournamentStatusText = settings.registrationOpen
    ? 'REGISTRATION ACTIVE'
    : 'IN PROGRESS • BRACKETS';

  return (
    <div id="admin-dashboard-root" className="space-y-8 animate-in fade-in duration-300">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden bg-[#080808] border border-white/[0.08] p-6 sm:p-8 isolate">
        <div aria-hidden="true" className="absolute inset-0 bg-tech-grid opacity-50 -z-10" />
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 w-[45%] -z-10 bg-gradient-to-br from-[#E11D2E] via-[#9B0F1B] to-[#3A0509] opacity-90"
          style={{ clipPath: 'polygon(35% 0, 100% 0, 100% 100%, 0 100%)' }}
        />
        <img
          src="/assets/brand/wow-mark.png"
          alt=""
          aria-hidden="true"
          className="absolute right-[6%] top-1/2 -translate-y-1/2 h-[130%] w-auto opacity-30 -z-10 pointer-events-none [filter:drop-shadow(0_20px_30px_rgba(0,0,0,0.8))]"
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-tech text-[10px] uppercase font-bold tracking-[0.24em] pl-2.5 pr-4 py-1 bg-[#E11D2E] text-white clip-slant">
                ADMIN CONSOLE
              </span>
              <span className="text-xs text-[#A1A1AA]">
                Season 2026 • Infinity LK Esports
              </span>
            </div>
            <h1 className="font-impact text-4xl sm:text-5xl uppercase leading-[0.95] text-white">
              Welcome back, {user?.name || 'Administrator'}
            </h1>
            <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-2xl leading-relaxed">
              Real-time administrative hub for Whispers of War. Manage team rosters,
              BO3 game results, walkover declarations, group assignments, and tournament rules.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigateTab('RESULTS')}
              className="pl-4 pr-6 py-3 bg-white hover:bg-[#F2F2F2] text-black font-tech text-xs font-bold uppercase tracking-[0.18em] flex items-center gap-2 transition-all clip-slant"
            >
              <Swords className="w-4 h-4" />
              <span>Enter Match Results</span>
            </button>

            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => onNavigateTab('REGISTRATIONS')}
                className="px-4 py-3 bg-black/60 hover:bg-black/80 border border-white/20 text-white font-tech text-xs font-bold uppercase tracking-[0.18em] flex items-center gap-2 transition-all"
              >
                <Users className="w-4 h-4 text-[#E63946]" />
                <span>Review Registrations ({pendingRegistrations})</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* METRIC GRID (Requirement 6) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {/* Total Teams / Capacity */}
        <div className="relative p-5 bg-[#0A0A0A] border border-white/[0.08] border-t-2 border-t-white/10 hover:border-t-[#E11D2E] hover:border-[#C1121F]/40 transition-all">
          <div className="flex items-center justify-between text-[#A1A1AA] mb-2">
            <span className="font-tech text-[10px] font-bold uppercase tracking-[0.22em]">Total Teams</span>
            <Users className="w-4 h-4 text-[#E63946]" />
          </div>
          <div className="font-impact text-5xl font-normal leading-none mt-1 text-white">
            {totalRegistrations}{' '}
            <span className="text-xs text-[#71717A] font-normal font-sans">
              registered
            </span>
          </div>
          <div className="text-[10px] text-[#A1A1AA] mt-1">
            {settings.teamLimit - approvedTeams > 0
              ? `${settings.teamLimit - approvedTeams} of ${settings.teamLimit} places left to approve`
              : `All ${settings.teamLimit} places approved`}
          </div>
        </div>

        {/* Approved Teams */}
        <div className="relative p-5 bg-[#0A0A0A] border border-white/[0.08] border-t-2 border-t-white/10 hover:border-t-[#E11D2E] hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between text-[#A1A1AA] mb-2">
            <span className="font-tech text-[10px] font-bold uppercase tracking-[0.22em]">Approved Teams</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="font-impact text-5xl font-normal leading-none mt-1 text-emerald-400">
            {approvedTeams}
          </div>
          <div className="text-[10px] text-[#A1A1AA] mt-1">
            Confirmed for tournament bracket
          </div>
        </div>

        {/* Pending Registrations */}
        <div className="relative p-5 bg-[#0A0A0A] border border-white/[0.08] border-t-2 border-t-white/10 hover:border-t-[#E11D2E] hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between text-[#A1A1AA] mb-2">
            <span className="font-tech text-[10px] font-bold uppercase tracking-[0.22em]">Pending Review</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="font-impact text-5xl font-normal leading-none mt-1 text-amber-400">
            {pendingRegistrations}
          </div>
          <div className="text-[10px] text-[#A1A1AA] mt-1">
            {pendingRegistrations > 0 ? 'Requires admin review' : 'No backlog'}
          </div>
        </div>

        {/* Rejected Teams */}
        <div className="relative p-5 bg-[#0A0A0A] border border-white/[0.08] border-t-2 border-t-white/10 hover:border-t-[#E11D2E] hover:border-red-500/40 transition-all">
          <div className="flex items-center justify-between text-[#A1A1AA] mb-2">
            <span className="font-tech text-[10px] font-bold uppercase tracking-[0.22em]">Rejected Teams</span>
            <XCircle className="w-4 h-4 text-red-400" />
          </div>
          <div className="font-impact text-5xl font-normal leading-none mt-1 text-red-400">
            {rejectedTeams}
          </div>
          <div className="text-[10px] text-[#A1A1AA] mt-1">
            Reasons logged & notified
          </div>
        </div>

        {/* Matches Completed */}
        <div className="relative p-5 bg-[#0A0A0A] border border-white/[0.08] border-t-2 border-t-white/10 hover:border-t-[#E11D2E] hover:border-blue-500/40 transition-all">
          <div className="flex items-center justify-between text-[#A1A1AA] mb-2">
            <span className="font-tech text-[10px] font-bold uppercase tracking-[0.22em]">Matches Finished</span>
            <Trophy className="w-4 h-4 text-blue-400" />
          </div>
          <div className="font-impact text-5xl font-normal leading-none mt-1 text-white">
            {matchesCompleted}
          </div>
          <div className="text-[10px] text-[#A1A1AA] mt-1">
            Standings & differential computed
          </div>
        </div>

        {/* Upcoming Matches */}
        <div className="relative p-5 bg-[#0A0A0A] border border-white/[0.08] border-t-2 border-t-white/10 hover:border-t-[#E11D2E] hover:border-purple-500/40 transition-all">
          <div className="flex items-center justify-between text-[#A1A1AA] mb-2">
            <span className="font-tech text-[10px] font-bold uppercase tracking-[0.22em]">Upcoming Matches</span>
            <Calendar className="w-4 h-4 text-purple-400" />
          </div>
          <div className="font-impact text-5xl font-normal leading-none mt-1 text-white">
            {matchesUpcoming}
          </div>
          <div className="text-[10px] text-[#A1A1AA] mt-1">
            Scheduled across groups & playoffs
          </div>
        </div>

        {/* Current Tournament Status */}
        <div className="relative p-5 bg-[#0A0A0A] border border-white/[0.08] border-t-2 border-t-white/10 hover:border-t-[#E11D2E] hover:border-[#C1121F]/40 transition-all col-span-2">
          <div className="flex items-center justify-between text-[#A1A1AA] mb-2">
            <span className="font-tech text-[10px] font-bold uppercase tracking-[0.22em]">Tournament Status</span>
            <Activity className="w-4 h-4 text-[#E63946]" />
          </div>
          <div className="text-lg font-black text-white font-display flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399] animate-pulse" />
            <span>{tournamentStatusText}</span>
          </div>
          <div className="text-[10px] text-[#A1A1AA] mt-1">
            Kickoff: {new Date(settings.tournamentDate).toLocaleDateString()} • Format: {settings.defaultMatchDuration}m duration
          </div>
        </div>
      </div>

      {/* QUICK WORKSPACE SECTIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Recent Matches Awaiting Score Entry */}
        <div className="lg:col-span-2 rounded-2xl bg-[#0B0B0B] border border-white/[0.08] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <div className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-[#E63946]" />
              <h2 className="font-tech text-[13px] font-bold uppercase tracking-[0.18em] text-white">
                Upcoming Matches & Live Score Entry
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('RESULTS')}
              className="text-xs text-[#E63946] hover:text-white flex items-center gap-1 font-semibold"
            >
              <span>Manage All Matches</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {matches.slice(0, 4).map((m, idx) => {
              const isFinished = m.status === 'COMPLETED' || m.status === 'WALKOVER';
              return (
                <div
                  key={`dash-match-${m.id}-${idx}`}
                  className="p-3.5 rounded-xl bg-[#121212] border border-white/[0.04] hover:border-[#C1121F]/30 transition-all flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-mono font-bold px-2 py-1 rounded bg-white/5 text-[#A1A1AA]">
                      {m.formattedMatchNumber}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        <span>{m.teamA.name}</span>
                        <span className="text-[#E63946] font-mono">
                          {isFinished ? `${m.seriesScoreA} - ${m.seriesScoreB}` : 'vs'}
                        </span>
                        <span>{m.teamB.name}</span>
                      </div>
                      <div className="text-[10px] text-[#71717A]">
                        {m.stageLabel} • {m.displayDate} {m.time}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                        m.status === 'COMPLETED'
                          ? 'bg-blue-500/15 text-blue-400'
                          : m.status === 'WALKOVER'
                          ? 'bg-amber-500/15 text-amber-400'
                          : 'bg-emerald-500/15 text-emerald-400'
                      }`}
                    >
                      {m.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('RESULTS')}
                      className="px-2.5 py-1 rounded-lg bg-[#1C1C1E] hover:bg-[#C1121F] text-white text-[10px] font-bold transition-colors"
                    >
                      Edit Score
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Recent Audit Activity */}
        <div className="rounded-2xl bg-[#0B0B0B] border border-white/[0.08] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#E63946]" />
              <h2 className="font-tech text-[13px] font-bold uppercase tracking-[0.18em] text-white">
                Recent Audit Trail
              </h2>
            </div>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => onNavigateTab('AUDIT')}
                className="text-xs text-[#E63946] hover:text-white font-semibold"
              >
                View Full
              </button>
            )}
          </div>

          <div className="space-y-3">
            {auditLogs.slice(0, 5).map((log, idx) => (
              <div
                key={`dash-log-${log.id}-${idx}`}
                className="p-3 rounded-xl bg-[#121212] border border-white/[0.04] text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-[11px] font-mono">
                    {log.action}
                  </span>
                  <span className="text-[10px] text-[#71717A]">
                    {new Date(log.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="text-[11px] text-[#A1A1AA] truncate">
                  Target: <strong className="text-white">{log.target}</strong>
                </div>
                <div className="text-[10px] text-[#71717A] flex items-center justify-between">
                  <span>By: {log.adminName}</span>
                  <span
                    className={`font-mono ${
                      log.adminRole === 'SUPER_ADMIN' ? 'text-[#E63946]' : 'text-amber-400'
                    }`}
                  >
                    {log.adminRole}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
