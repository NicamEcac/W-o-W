import React, { useState, useMemo } from 'react';
import { previewEmailHtml } from '@/lib/email/templates';
import {
  Mail,
  Send,
  Users,
  Calendar,
  Clock,
  MapPin,
  Paperclip,
  CheckCircle2,
  AlertCircle,
  Eye,
  FileText,
  Save,
  RotateCcw,
  Sparkles,
  Shield,
  Search,
} from 'lucide-react';
import { useAdminStore } from '@/lib/admin/adminStore';
import { generateAnnouncementEmail, dispatchEmailNotification } from '@/lib/email';
import { RegisteredTeamRecord } from '@/types/admin';
import { getStoredMatches } from '@/lib/tournament/store';
import { getContenderIds } from '@/lib/tournament/results';
import { cn } from '@/lib/utils';
import { safeSetItem, safeGetItem, safeRemoveItem } from '@/lib/storage/quotaManager';

export const AdminMailboxView: React.FC = () => {
  const { registrations, user, sendTournamentAnnouncement } = useAdminStore();

  const [recipientType, setRecipientType] = useState<
    'ALL' | 'GROUP_A' | 'GROUP_B' | 'GROUP_C' | 'GROUP_D' | 'KNOCKOUT' | 'CONTENDERS' | 'GRAND_FINAL' | 'CUSTOM'
  >('ALL');
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [subject, setSubject] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [importantDate, setImportantDate] = useState('');
  const [importantTime, setImportantTime] = useState('');
  const [venue, setVenue] = useState('');
  const [attachmentName, setAttachmentName] = useState('');

  const [statusNotice, setStatusNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [teamSearch, setTeamSearch] = useState('');

  const approvedTeams = useMemo(() => {
    return registrations.filter((r) => r.status === 'APPROVED');
  }, [registrations]);

  // Contenders for Finals: the 4 knockout winners, once every knockout is finished
  const contenderIds = useMemo(() => getContenderIds(getStoredMatches()), [approvedTeams, recipientType]);

  // Calculate recipients based on selection
  const recipientTeams = useMemo(() => {
    switch (recipientType) {
      case 'ALL':
        return approvedTeams;
      case 'GROUP_A':
        return approvedTeams.filter((r) => r.group === 'A');
      case 'GROUP_B':
        return approvedTeams.filter((r) => r.group === 'B');
      case 'GROUP_C':
        return approvedTeams.filter((r) => r.group === 'C');
      case 'GROUP_D':
        return approvedTeams.filter((r) => r.group === 'D');
      case 'CONTENDERS':
        return approvedTeams.filter((r) => contenderIds.includes(r.registrationId));
      case 'CUSTOM':
        return approvedTeams.filter((r) => selectedTeamIds.includes(r.registrationId));
      default:
        return approvedTeams;
    }
  }, [approvedTeams, recipientType, selectedTeamIds, contenderIds]);

  // Generate live preview HTML
  const previewPayload = useMemo(() => {
    const sampleTeam = recipientTeams[0] || approvedTeams[0] || {
      captainName: 'Team Captain',
      captainEmail: 'captain@example.com',
      teamName: 'Valiant Esports',
    };

    return generateAnnouncementEmail({
      captainName: sampleTeam.captainName || 'Team Captain',
      captainEmail: sampleTeam.captainEmail || 'captain@example.com',
      teamName: sampleTeam.teamName || 'Valiant Esports',
      subject: subject || 'Tournament Notice',
      messageBody: messageBody || 'Enter your message in the composer to preview it here...',
      importantDate: importantDate || undefined,
      importantTime: importantTime || undefined,
      venue: venue || undefined,
      attachmentName: attachmentName || undefined,
    });
  }, [recipientTeams, approvedTeams, subject, messageBody, importantDate, importantTime, venue, attachmentName]);

  const handleSaveDraft = () => {
    const draft = {
      recipientType,
      selectedTeamIds,
      subject,
      messageBody,
      importantDate,
      importantTime,
      venue,
      attachmentName,
      savedAt: new Date().toISOString(),
    };
    safeSetItem('wow_mailbox_draft', JSON.stringify(draft));
    setStatusNotice({ type: 'success', message: 'Mailbox draft successfully saved locally.' });
    setTimeout(() => setStatusNotice(null), 4000);
  };

  const handleLoadDraft = () => {
    const raw = safeGetItem('wow_mailbox_draft');
    if (!raw) {
      setStatusNotice({ type: 'error', message: 'No saved draft found in local storage.' });
      setTimeout(() => setStatusNotice(null), 4000);
      return;
    }
    try {
      const draft = JSON.parse(raw);
      setRecipientType(draft.recipientType || 'ALL');
      setSelectedTeamIds(draft.selectedTeamIds || []);
      setSubject(draft.subject || '');
      setMessageBody(draft.messageBody || '');
      setImportantDate(draft.importantDate || '');
      setImportantTime(draft.importantTime || '');
      setVenue('');
      setAttachmentName(draft.attachmentName || '');
      setStatusNotice({ type: 'success', message: 'Draft restored into composer.' });
      setTimeout(() => setStatusNotice(null), 4000);
    } catch {
      setStatusNotice({ type: 'error', message: 'Failed to parse saved draft.' });
    }
  };

  const handleSendTestEmail = async () => {
    if (!user?.email) {
      setStatusNotice({ type: 'error', message: 'Admin email not available for test send.' });
      return;
    }
    setIsSending(true);
    setStatusNotice(null);

    try {
      const email = generateAnnouncementEmail({
        captainName: user.name || 'Tournament Admin',
        captainEmail: user.email,
        teamName: 'Super Admin Test',
        subject: `[TEST] ${subject || 'Whispers of War Announcement'}`,
        messageBody: messageBody || 'This is a test notification message.',
        importantDate: importantDate || undefined,
        importantTime: importantTime || undefined,
        venue: venue || undefined,
        attachmentName: attachmentName || undefined,
      });

      const res = await dispatchEmailNotification({
        to: user.email,
        subject: email.subject,
        htmlContent: email.htmlContent,
        textContent: email.textContent,
        type: 'ANNOUNCEMENT',
        teamName: 'Test Admin',
      });

      if (res.success) {
        setStatusNotice({ type: 'success', message: `Test email dispatched to ${user.email}.` });
      } else {
        setStatusNotice({ type: 'error', message: `Test send failed: ${res.error}` });
      }
    } catch (e: any) {
      setStatusNotice({ type: 'error', message: `Error sending test email: ${e.message}` });
    } finally {
      setIsSending(false);
    }
  };

  const handleSendAnnouncement = async () => {
    if (!subject.trim()) {
      setStatusNotice({ type: 'error', message: 'Please provide an announcement subject line.' });
      return;
    }
    if (!messageBody.trim()) {
      setStatusNotice({ type: 'error', message: 'Please write a message body.' });
      return;
    }
    if (recipientTeams.length === 0) {
      setStatusNotice({ type: 'error', message: 'No recipients in selected audience.' });
      return;
    }

    setIsSending(true);
    setStatusNotice(null);

    const res = await sendTournamentAnnouncement({
      recipientType,
      teamIds: recipientType === 'CUSTOM' ? selectedTeamIds : undefined,
      subject,
      messageBody,
      importantDate: importantDate || undefined,
      importantTime: importantTime || undefined,
      venue: venue || undefined,
      attachmentName: attachmentName || undefined,
    });

    setIsSending(false);
    if (res.success) {
      setStatusNotice({
        type: 'success',
        message: `Announcement "${subject}" dispatched to ${res.sentCount} team captain(s). Logged in Email Outbox.`,
      });
      setSubject('');
      setMessageBody('');
      setImportantDate('');
      setImportantTime('');
      setAttachmentName('');
      safeRemoveItem('wow_mailbox_draft');
    } else {
      setStatusNotice({ type: 'error', message: res.error || 'Failed to dispatch announcement.' });
    }
  };

  const toggleSelectTeam = (id: string) => {
    setSelectedTeamIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-[#0D0D0D] border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-[#C1121F]/20 border border-[#C1121F]/40 flex items-center justify-center text-[#E63946]">
              <Mail className="w-4 h-4" />
            </div>
            <h2 className="font-impact text-3xl uppercase tracking-wide leading-none text-white">
              TOURNAMENT MAILBOX
            </h2>
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] font-bold">
              SUPER ADMIN UTILITY
            </span>
          </div>
          <p className="text-xs text-[#A1A1AA]">
            Dispatch targeted announcements, schedules, and alerts directly to team captains with Whispers of War email branding.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLoadDraft}
            className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs text-[#D4D4D8] font-bold flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Load Draft</span>
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs text-[#D4D4D8] font-bold flex items-center gap-1.5 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Draft</span>
          </button>
        </div>
      </div>

      {/* Alert Notices */}
      {statusNotice && (
        <div
          className={cn(
            'p-4 rounded-xl text-xs font-semibold flex items-center gap-2.5 animate-in fade-in',
            statusNotice.type === 'success'
              ? 'bg-emerald-950/30 border border-emerald-500/40 text-emerald-300'
              : 'bg-red-950/30 border border-red-500/40 text-red-300'
          )}
        >
          {statusNotice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{statusNotice.message}</span>
        </div>
      )}

      {/* Main Grid: Composer + Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Composer (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Audience Selector */}
          <div className="p-5 rounded-2xl bg-[#0D0D0D] border border-white/[0.08] space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-[#E63946]" />
                <span>Target Audience</span>
              </span>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/30 px-2 py-0.5 rounded border border-emerald-500/30">
                {recipientTeams.length} Captain(s) Selected
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: 'ALL', label: 'All Captains', count: approvedTeams.length },
                { id: 'GROUP_A', label: 'Group A', count: approvedTeams.filter((t) => t.group === 'A').length },
                { id: 'GROUP_B', label: 'Group B', count: approvedTeams.filter((t) => t.group === 'B').length },
                { id: 'GROUP_C', label: 'Group C', count: approvedTeams.filter((t) => t.group === 'C').length },
                { id: 'GROUP_D', label: 'Group D', count: approvedTeams.filter((t) => t.group === 'D').length },
                {
                  id: 'CONTENDERS',
                  label: 'Contenders for Finals',
                  count: approvedTeams.filter((t) => contenderIds.includes(t.registrationId)).length,
                },
                { id: 'CUSTOM', label: 'Custom Squads', count: selectedTeamIds.length },
              ].map((aud) => (
                <button
                  key={aud.id}
                  type="button"
                  onClick={() => setRecipientType(aud.id as any)}
                  className={cn(
                    'p-2.5 rounded-xl text-left border transition-all flex flex-col justify-between text-xs',
                    recipientType === aud.id
                      ? 'bg-[#C1121F]/15 border-[#E63946] text-white shadow-[0_0_12px_rgba(230,57,70,0.2)]'
                      : 'bg-[#141414] border-white/[0.06] text-[#A1A1AA] hover:border-white/20 hover:text-white'
                  )}
                >
                  <span className="font-bold">{aud.label}</span>
                  <span className="text-[10px] font-mono text-[#71717A] mt-1">{aud.count} Squads</span>
                </button>
              ))}
            </div>

            {/* Custom squad selector if CUSTOM selected */}
            {recipientType === 'CUSTOM' && (
              <div className="p-3 rounded-xl bg-[#141414] border border-white/[0.06] space-y-2 mt-2">
                <div className="flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-[#71717A]" />
                  <input
                    type="text"
                    value={teamSearch}
                    onChange={(e) => setTeamSearch(e.target.value)}
                    placeholder="Search approved squads..."
                    className="w-full bg-transparent text-xs text-white placeholder-[#71717A] focus:outline-none"
                  />
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1 divide-y divide-white/[0.04]">
                  {approvedTeams
                    .filter((t) => t.teamName.toLowerCase().includes(teamSearch.toLowerCase()))
                    .map((t, idx) => {
                      const isSelected = selectedTeamIds.includes(t.registrationId);
                      return (
                        <div
                          key={`${t.registrationId}-${idx}`}
                          onClick={() => toggleSelectTeam(t.registrationId)}
                          className="flex items-center justify-between py-1.5 px-2 hover:bg-white/[0.04] rounded cursor-pointer text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              className="rounded border-white/20 bg-black/40 text-[#E63946] focus:ring-0"
                            />
                            <span className="text-white font-semibold">{t.teamName}</span>
                            {t.group && (
                              <span className="text-[10px] font-mono px-1 rounded bg-white/5 text-[#A1A1AA]">
                                Grp {t.group}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] font-mono text-[#71717A]">{t.captainEmail}</span>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>

          {/* Announcement Composer */}
          <div className="p-5 rounded-2xl bg-[#0D0D0D] border border-white/[0.08] space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2 border-b border-white/[0.06] pb-3">
              <FileText className="w-4 h-4 text-[#E63946]" />
              <span>Announcement Details</span>
            </span>

            {/* Subject */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                Email Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Mandatory Captains Briefing & Knockout Fixtures"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white text-xs font-medium focus:outline-none focus:border-[#E63946]"
              />
            </div>

            {/* Message Body */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                Message Content
              </label>
              <textarea
                rows={7}
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                placeholder="Write your announcement or briefing notice here. Supports clean formatting..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#141414] border border-white/10 text-white text-xs font-normal focus:outline-none focus:border-[#E63946] leading-relaxed"
              />
            </div>

            {/* Highlight Card Fields (Optional Date & Time) */}
            <div className="p-3.5 rounded-xl bg-[#141414] border border-white/[0.06] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Highlight Information Card (Optional)</span>
                </span>
                <span className="text-[10px] text-[#71717A]">
                  Renders in prominent crimson card above message body
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-[#71717A] uppercase mb-1">
                    Important Date
                  </label>
                  <input
                    type="date"
                    value={importantDate}
                    onChange={(e) => setImportantDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#181818] border border-white/10 text-white text-xs font-mono focus:outline-none focus:border-[#E63946]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#71717A] uppercase mb-1">
                    Important Time
                  </label>
                  <input
                    type="time"
                    value={importantTime}
                    onChange={(e) => setImportantTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#181818] border border-white/10 text-white text-xs font-mono focus:outline-none focus:border-[#E63946]"
                  />
                </div>
              </div>

              {/* Attachment Name */}
              <div>
                <label className="block text-[10px] font-bold text-[#71717A] uppercase mb-1 flex items-center gap-1">
                  <Paperclip className="w-3 h-3 text-[#A1A1AA]" />
                  <span>Official Attachment Reference (Optional)</span>
                </label>
                <input
                  type="text"
                  value={attachmentName}
                  onChange={(e) => setAttachmentName(e.target.value)}
                  placeholder="e.g., Whispers_of_War_Rulebook_v2.pdf"
                  className="w-full px-3 py-2 rounded-lg bg-[#181818] border border-white/10 text-white text-xs font-mono focus:outline-none focus:border-[#E63946]"
                />
              </div>
            </div>

            {/* Actions Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSendTestEmail}
                  disabled={isSending}
                  className="px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-white text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  title="Send a sample email to yourself"
                >
                  <Mail className="w-3.5 h-3.5 text-[#E63946]" />
                  <span>Send Test Email</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSendAnnouncement}
                  disabled={isSending || recipientTeams.length === 0}
                  className="px-5 py-2.5 rounded-xl bg-[#C1121F] hover:bg-[#D90429] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-[0_0_20px_rgba(193,18,31,0.4)] transition-all disabled:opacity-40 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {isSending
                      ? 'Dispatching Emails...'
                      : `Dispatch to ${recipientTeams.length} Captain(s)`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Email Preview (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-4 rounded-2xl bg-[#0D0D0D] border border-white/[0.08] shadow-xl space-y-3 sticky top-24">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#E63946]" />
                <span>Live Email Preview</span>
              </span>
              <span className="text-[10px] font-mono text-[#71717A]">
                Whispers of War Template
              </span>
            </div>

            <div className="text-[11px] text-[#A1A1AA] bg-[#141414] p-2.5 rounded-xl border border-white/[0.04] space-y-1">
              <div>
                <span className="text-[#71717A]">To:</span>{' '}
                <strong className="text-white font-mono">
                  {recipientTeams[0]?.captainEmail || 'captain@team.lk'}
                </strong>{' '}
                {recipientTeams.length > 1 && (
                  <span className="text-[#71717A]">(+{recipientTeams.length - 1} other captains)</span>
                )}
              </div>
              <div>
                <span className="text-[#71717A]">Subject:</span>{' '}
                <strong className="text-white">{previewPayload.subject}</strong>
              </div>
            </div>

            {/* Email HTML Frame Container */}
            <div className="rounded-xl overflow-hidden border border-white/10 bg-[#0E0E0E] max-h-[580px] overflow-y-auto">
              <iframe
                title="Announcement Email Preview"
                srcDoc={previewEmailHtml(previewPayload.htmlContent)}
                className="w-full h-[540px] border-none bg-[#050505]"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
