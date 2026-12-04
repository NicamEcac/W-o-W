import React, { useState } from 'react';
import {
  ClipboardList,
  Search,
  Filter,
  ShieldCheck,
  User,
  Clock,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useAdminStore } from '@/lib/admin/adminStore';

export const AdminAuditView: React.FC = () => {
  const { auditLogs } = useAdminStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('ALL');

  const filteredLogs = auditLogs.filter((log) => {
    const matchesSearch =
      log.adminEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.adminName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.target.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAction = actionFilter === 'ALL' || log.action === actionFilter;

    return matchesSearch && matchesAction;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/30">
              AUDIT COMPLIANCE TRAIL
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-wider font-display text-white mt-1">
            Administrative Audit Log
          </h1>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Immutable trace of all match score entries, walkover declarations, registration approvals, and configuration changes.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-3 py-1.5 rounded-lg bg-[#141414] border border-white/10 text-white font-semibold">
            {auditLogs.length} Logged Events
          </span>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#71717A]" />
          <input
            type="text"
            placeholder="Search by admin, match, or target..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#111111] border border-white/10 text-white placeholder-[#52525B] text-xs focus:outline-none focus:border-[#E63946]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {[
            'ALL',
            'UPDATE_MATCH_RESULT',
            'WALKOVER_DECLARED',
            'APPROVE_REGISTRATION',
            'REJECT_REGISTRATION',
            'UPDATE_SETTINGS',
          ].map((act) => (
            <button
              key={act}
              type="button"
              onClick={() => setActionFilter(act)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                actionFilter === act
                  ? 'bg-[#C1121F] text-white shadow-[0_0_12px_rgba(193,18,31,0.4)]'
                  : 'bg-[#141414] text-[#A1A1AA] hover:text-white border border-white/5'
              }`}
            >
              {act === 'ALL'
                ? 'All Actions'
                : act
                    .replace(/_/g, ' ')
                    .toLowerCase()
                    .replace(/^\w/, (c) => c.toUpperCase())}
            </button>
          ))}
        </div>
      </div>

      {/* AUDIT LOGS LIST (Requirement 18) */}
      <div className="space-y-3">
        {filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-[#71717A] bg-[#0C0C0C] rounded-2xl border border-white/[0.06]">
            No audit records matching criteria.
          </div>
        ) : (
          filteredLogs.map((log) => {
            const isMatchChange =
              log.action === 'UPDATE_MATCH_RESULT' || log.action === 'WALKOVER_DECLARED';
            const isApproval = log.action === 'APPROVE_REGISTRATION';
            const isRejection = log.action === 'REJECT_REGISTRATION';

            return (
              <div
                key={log.id}
                className="p-4 rounded-2xl bg-[#0C0C0C] border border-white/[0.06] hover:border-white/15 transition-all text-xs space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.04] pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                        isApproval
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : isRejection
                          ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                          : isMatchChange
                          ? 'bg-[#C1121F]/15 text-[#E63946] border border-[#C1121F]/30'
                          : 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                      }`}
                    >
                      {log.action}
                    </span>

                    <span className="font-bold text-white text-xs">{log.target}</span>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-[#71717A]">
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="w-3 h-3 text-[#E63946]" />
                      {new Date(log.timestamp).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </div>
                </div>

                {/* Old vs New Result (Requirement 18) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-[#121212] border border-white/[0.03]">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#71717A] block mb-0.5">
                      Old / Previous State:
                    </span>
                    <span className="text-[#A1A1AA] font-mono text-[11px]">
                      {log.oldResult || 'N/A (Initial Record)'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-0.5">
                      Updated / Committed State:
                    </span>
                    <span className="text-white font-mono text-[11px] font-semibold">
                      {log.newResult || 'Committed'}
                    </span>
                  </div>
                </div>

                {/* Admin Attribution */}
                <div className="flex items-center justify-between text-[11px] text-[#71717A] pt-1">
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#E63946]" />
                    <span className="text-white font-medium">{log.adminName}</span>
                    <span>({log.adminEmail})</span>
                  </div>
                  <span
                    className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                      log.adminRole === 'SUPER_ADMIN'
                        ? 'bg-[#C1121F]/20 text-[#E63946]'
                        : 'bg-amber-500/20 text-amber-400'
                    }`}
                  >
                    {log.adminRole}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
