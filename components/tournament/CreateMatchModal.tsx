import React, { useState, useMemo } from 'react';
import {
  X,
  Swords,
  Calendar,
  Clock,
  Shield,
  Layers,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Video,
} from 'lucide-react';
import { useAdminStore } from '@/lib/admin/adminStore';
import { TournamentStage, MatchFormat } from '@/types';
import { cn } from '@/lib/utils';

interface CreateMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultStage?: TournamentStage;
  defaultGroup?: 'A' | 'B' | 'C' | 'D';
}

export const CreateMatchModal: React.FC<CreateMatchModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultStage = 'GROUP_STAGE',
  defaultGroup = 'A',
}) => {
  const { createMatch, registrations, role } = useAdminStore();

  const [stage, setStage] = useState<TournamentStage>(defaultStage);
  const [group, setGroup] = useState<'A' | 'B' | 'C' | 'D'>(defaultGroup);
  const [teamAType, setTeamAType] = useState<'SELECT' | 'CUSTOM'>('SELECT');
  const [teamBType, setTeamBType] = useState<'SELECT' | 'CUSTOM'>('SELECT');

  const [selectedTeamAId, setSelectedTeamAId] = useState<string>('');
  const [customTeamAName, setCustomTeamAName] = useState<string>('');
  const [customTeamATag, setCustomTeamATag] = useState<string>('');

  const [selectedTeamBId, setSelectedTeamBId] = useState<string>('');
  const [customTeamBName, setCustomTeamBName] = useState<string>('');
  const [customTeamBTag, setCustomTeamBTag] = useState<string>('');

  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState<string>('18:00');
  const [format, setFormat] = useState<MatchFormat>('BO3');
  const [streamUrl, setStreamUrl] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Filter approved teams
  const approvedTeams = useMemo(() => {
    return registrations.filter((r) => r.status === 'APPROVED');
  }, [registrations]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Resolve Team A
    let teamAData: { id: string; name: string; tag: string; logoUrl?: string };
    if (teamAType === 'SELECT') {
      const found = approvedTeams.find((t) => t.registrationId === selectedTeamAId);
      if (!found) {
        setError('Please select Team A or choose custom team name.');
        return;
      }
      teamAData = {
        id: found.registrationId,
        name: found.teamName,
        tag: found.clanName || found.teamName.slice(0, 3).toUpperCase(),
        logoUrl: found.teamLogoUrl || found.teamLogoBase64,
      };
    } else {
      if (!customTeamAName.trim()) {
        setError('Please enter a name for Team A.');
        return;
      }
      teamAData = {
        id: `custom-team-a-${Date.now()}`,
        name: customTeamAName.trim(),
        tag: customTeamATag.trim() || customTeamAName.slice(0, 3).toUpperCase(),
      };
    }

    // Resolve Team B
    let teamBData: { id: string; name: string; tag: string; logoUrl?: string };
    if (teamBType === 'SELECT') {
      const found = approvedTeams.find((t) => t.registrationId === selectedTeamBId);
      if (!found) {
        setError('Please select Team B or choose custom team name.');
        return;
      }
      teamBData = {
        id: found.registrationId,
        name: found.teamName,
        tag: found.clanName || found.teamName.slice(0, 3).toUpperCase(),
        logoUrl: found.teamLogoUrl || found.teamLogoBase64,
      };
    } else {
      if (!customTeamBName.trim()) {
        setError('Please enter a name for Team B.');
        return;
      }
      teamBData = {
        id: `custom-team-b-${Date.now()}`,
        name: customTeamBName.trim(),
        tag: customTeamBTag.trim() || customTeamBName.slice(0, 3).toUpperCase(),
      };
    }

    if (teamAData.name.toLowerCase() === teamBData.name.toLowerCase()) {
      setError('Team A and Team B cannot be the same squad.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = createMatch({
        stage,
        group: stage === 'GROUP_STAGE' ? group : undefined,
        teamA: teamAData,
        teamB: teamBData,
        date,
        time,
        format,
        streamUrl: streamUrl.trim() || undefined,
        notes: notes.trim() || undefined,
        status: 'UPCOMING',
      });

      if (!res.success) {
        setError(res.error || 'Failed to schedule match.');
        setIsSubmitting(false);
        return;
      }

      setIsSubmitting(false);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-2xl bg-[#0D0D0D] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between bg-[#121212]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C1121F]/20 border border-[#E63946]/40 flex items-center justify-center text-[#E63946]">
              <Swords className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-display uppercase tracking-wider flex items-center gap-2">
                <span>Create Official Match</span>
                {role === 'SUPER_ADMIN' && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px] font-bold">
                    SUPERADMIN
                  </span>
                )}
              </h2>
              <p className="text-xs text-[#71717A]">
                Schedule and assign new tournament fixtures to stages and groups
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#71717A] hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Tournament Stage & Group */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#A1A1AA] uppercase tracking-wider mb-1.5">
                Tournament Stage
              </label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as TournamentStage)}
                className="w-full px-3 py-2 rounded-xl bg-[#161616] border border-white/10 text-white text-xs font-semibold focus:outline-none focus:border-[#E63946]"
              >
                <option value="GROUP_STAGE">Group Stage (BO1)</option>
                <option value="KNOCKOUT_STAGE">Knockout Stage (BO3)</option>
                <option value="DOUBLE_ELIMINATION">Double Elimination (BO3)</option>
                <option value="GRAND_FINALS">Grand Final (BO5)</option>
              </select>
            </div>

            {stage === 'GROUP_STAGE' ? (
              <div>
                <label className="block text-xs font-bold text-[#A1A1AA] uppercase tracking-wider mb-1.5">
                  Group Assignment
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['A', 'B', 'C', 'D'] as const).map((grp) => (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => setGroup(grp)}
                      className={cn(
                        'py-2 rounded-xl font-mono text-xs font-bold transition-all border',
                        group === grp
                          ? 'bg-[#C1121F] text-white border-[#E63946] shadow-[0_0_10px_rgba(230,57,70,0.3)]'
                          : 'bg-[#161616] text-[#A1A1AA] border-white/10 hover:border-white/20'
                      )}
                    >
                      Group {grp}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-[#A1A1AA] uppercase tracking-wider mb-1.5">
                  Playoff Bracket
                </label>
                <div className="px-3 py-2 rounded-xl bg-[#161616] border border-white/10 text-[#A1A1AA] text-xs font-mono">
                  Double Elimination Playoff Bracket
                </div>
              </div>
            )}
          </div>

          {/* Team A Configuration */}
          <div className="p-4 rounded-xl bg-[#141414] border border-white/5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#E63946]" />
                <span>Team A (Blue Side)</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTeamAType('SELECT')}
                  className={cn(
                    'text-[10px] font-bold px-2 py-0.5 rounded transition-all',
                    teamAType === 'SELECT'
                      ? 'bg-[#E63946]/20 text-[#E63946] border border-[#E63946]/40'
                      : 'text-[#71717A] hover:text-white'
                  )}
                >
                  Select Approved
                </button>
                <button
                  type="button"
                  onClick={() => setTeamAType('CUSTOM')}
                  className={cn(
                    'text-[10px] font-bold px-2 py-0.5 rounded transition-all',
                    teamAType === 'CUSTOM'
                      ? 'bg-[#E63946]/20 text-[#E63946] border border-[#E63946]/40'
                      : 'text-[#71717A] hover:text-white'
                  )}
                >
                  Custom Name
                </button>
              </div>
            </div>

            {teamAType === 'SELECT' ? (
              <select
                value={selectedTeamAId}
                onChange={(e) => setSelectedTeamAId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1B1B1B] border border-white/10 text-white text-xs font-semibold focus:outline-none focus:border-[#E63946]"
              >
                <option value="">-- Choose Approved Squad --</option>
                {approvedTeams.map((team, idx) => (
                  <option key={`teamA-${team.registrationId}-${idx}`} value={team.registrationId}>
                    {team.teamName} ({team.clanName || 'NO TAG'}) {team.group ? `[Group ${team.group}]` : '[Unassigned]'}
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Team Name (e.g. Apex Legends)"
                  value={customTeamAName}
                  onChange={(e) => setCustomTeamAName(e.target.value)}
                  className="col-span-2 px-3 py-2 rounded-xl bg-[#1B1B1B] border border-white/10 text-white text-xs placeholder-[#71717A] focus:outline-none focus:border-[#E63946]"
                />
                <input
                  type="text"
                  placeholder="Tag (e.g. APX)"
                  value={customTeamATag}
                  onChange={(e) => setCustomTeamATag(e.target.value.toUpperCase())}
                  className="px-3 py-2 rounded-xl bg-[#1B1B1B] border border-white/10 text-white text-xs placeholder-[#71717A] focus:outline-none focus:border-[#E63946]"
                />
              </div>
            )}
          </div>

          {/* Team B Configuration */}
          <div className="p-4 rounded-xl bg-[#141414] border border-white/5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-amber-500" />
                <span>Team B (Red Side)</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTeamBType('SELECT')}
                  className={cn(
                    'text-[10px] font-bold px-2 py-0.5 rounded transition-all',
                    teamBType === 'SELECT'
                      ? 'bg-[#E63946]/20 text-[#E63946] border border-[#E63946]/40'
                      : 'text-[#71717A] hover:text-white'
                  )}
                >
                  Select Approved
                </button>
                <button
                  type="button"
                  onClick={() => setTeamBType('CUSTOM')}
                  className={cn(
                    'text-[10px] font-bold px-2 py-0.5 rounded transition-all',
                    teamBType === 'CUSTOM'
                      ? 'bg-[#E63946]/20 text-[#E63946] border border-[#E63946]/40'
                      : 'text-[#71717A] hover:text-white'
                  )}
                >
                  Custom Name
                </button>
              </div>
            </div>

            {teamBType === 'SELECT' ? (
              <select
                value={selectedTeamBId}
                onChange={(e) => setSelectedTeamBId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1B1B1B] border border-white/10 text-white text-xs font-semibold focus:outline-none focus:border-[#E63946]"
              >
                <option value="">-- Choose Approved Squad --</option>
                {approvedTeams.map((team, idx) => (
                  <option key={`teamB-${team.registrationId}-${idx}`} value={team.registrationId}>
                    {team.teamName} ({team.clanName || 'NO TAG'}) {team.group ? `[Group ${team.group}]` : '[Unassigned]'}
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Team Name (e.g. Celestial Wolves)"
                  value={customTeamBName}
                  onChange={(e) => setCustomTeamBName(e.target.value)}
                  className="col-span-2 px-3 py-2 rounded-xl bg-[#1B1B1B] border border-white/10 text-white text-xs placeholder-[#71717A] focus:outline-none focus:border-[#E63946]"
                />
                <input
                  type="text"
                  placeholder="Tag (e.g. CLW)"
                  value={customTeamBTag}
                  onChange={(e) => setCustomTeamBTag(e.target.value.toUpperCase())}
                  className="px-3 py-2 rounded-xl bg-[#1B1B1B] border border-white/10 text-white text-xs placeholder-[#71717A] focus:outline-none focus:border-[#E63946]"
                />
              </div>
            )}
          </div>

          {/* Schedule Details (Date, Time, Format) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#A1A1AA] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-[#E63946]" />
                <span>Match Date</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#161616] border border-white/10 text-white text-xs font-mono focus:outline-none focus:border-[#E63946]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#A1A1AA] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-[#E63946]" />
                <span>Time (SLT GMT+5:30)</span>
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#161616] border border-white/10 text-white text-xs font-mono focus:outline-none focus:border-[#E63946]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#A1A1AA] uppercase tracking-wider mb-1.5">
                Format
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(['BO1', 'BO3', 'BO5'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={cn(
                      'py-2 rounded-xl font-mono text-xs font-bold border transition-all',
                      format === fmt
                        ? 'bg-[#C1121F] text-white border-[#E63946]'
                        : 'bg-[#161616] text-[#A1A1AA] border-white/10 hover:border-white/20'
                    )}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Optional Stream / Broadcast URL & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#A1A1AA] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Video className="w-3 h-3 text-purple-400" />
                <span>Broadcast Stream URL (Optional)</span>
              </label>
              <input
                type="url"
                placeholder="https://youtube.com/live/..."
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#161616] border border-white/10 text-white text-xs placeholder-[#71717A] focus:outline-none focus:border-[#E63946]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#A1A1AA] uppercase tracking-wider mb-1.5">
                Official Notes (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Opening Day Main Stage Fixture"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#161616] border border-white/10 text-white text-xs placeholder-[#71717A] focus:outline-none focus:border-[#E63946]"
              />
            </div>
          </div>

          {/* Footer Action Buttons */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#161616] hover:bg-white/10 text-xs font-bold text-[#A1A1AA] hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-[#C1121F] hover:bg-[#D90429] text-xs font-bold text-white shadow-[0_0_15px_rgba(193,18,31,0.4)] transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <Swords className="w-4 h-4" />
              <span>{isSubmitting ? 'Scheduling Match...' : 'Schedule Match'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
