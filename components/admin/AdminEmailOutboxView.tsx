import React, { useState } from 'react';
import { previewEmailHtml } from '@/lib/email/templates';
import {
  Mail,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  Eye,
  X,
  RotateCw,
  AlertCircle,
  ShieldAlert,
  AlertTriangle,
  Play,
} from 'lucide-react';
import { useAdminStore } from '@/lib/admin/adminStore';
import { EmailLogEntry } from '@/types/admin';

export const AdminEmailOutboxView: React.FC = () => {
  const { emailOutbox, retryEmail, testEmailSystem, role } = useAdminStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [viewingEmail, setViewingEmail] = useState<EmailLogEntry | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [feedback, setFeedback] = useState<{ id?: string; success: boolean; msg: string; details?: string } | null>(null);

  const handleTestSystem = async () => {
    setIsTesting(true);
    setFeedback(null);
    try {
      const res = await testEmailSystem();
      if (res.status === 'SUCCESS') {
        setFeedback({
          success: true,
          msg: '✓ Google Apps Script email dispatch verified successfully! Test email delivered to usavpn127@gmail.com.',
        });
      } else if (res.status === 'QUOTA_EXCEEDED') {
        setFeedback({
          success: false,
          msg: '⚠️ Google Email Quota Exceeded: Service invoked too many times. System cooldown active.',
          details: res.details || res.message,
        });
      } else if (res.status === 'AUTHORIZATION_REQUIRED') {
        setFeedback({
          success: false,
          msg: '🛑 Authorization Required: Missing permission "https://www.googleapis.com/auth/script.send_mail". Please authorize the project in Google Apps Script.',
          details: res.details || res.message,
        });
      } else {
        setFeedback({
          success: false,
          msg: `❌ Test Failed: ${res.message || 'Unable to dispatch test email.'}`,
          details: res.details,
        });
      }
    } catch (e: any) {
      setFeedback({
        success: false,
        msg: `Test execution failed: ${e?.message || 'Network failure'}`,
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleRetry = async (emailId: string) => {
    setRetryingId(emailId);
    setFeedback(null);
    try {
      const res = await retryEmail(emailId);
      if (res.success) {
        setFeedback({ id: emailId, success: true, msg: 'Email dispatched successfully via centralized email service!' });
      } else if (res.status === 'QUOTA_EXCEEDED') {
        setFeedback({
          id: emailId,
          success: false,
          msg: 'Google email quota/rate limit reached. Please wait for cooldown before retrying.',
        });
      } else if (res.status === 'AUTHORIZATION_REQUIRED') {
        setFeedback({
          id: emailId,
          success: false,
          msg: 'Apps Script authorization required for scope https://www.googleapis.com/auth/script.send_mail.',
        });
      } else {
        setFeedback({ id: emailId, success: false, msg: res.error || 'Retry attempt failed.' });
      }
    } catch (e: any) {
      setFeedback({ id: emailId, success: false, msg: e?.message || 'Unexpected retry error.' });
    } finally {
      setRetryingId(null);
      setTimeout(() => setFeedback(null), 8000);
    }
  };

  const filtered = emailOutbox.filter((mail) => {
    return (
      mail.to.toLowerCase().includes(searchTerm.toLowerCase()) ||
      mail.teamName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      mail.registrationId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      mail.subject.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-tech text-[10px] uppercase font-bold tracking-[0.26em] text-white bg-[#E11D2E] pl-2.5 pr-4 py-1 clip-slant">
              CENTRAL EMAIL SERVICE
            </span>
            <span className="text-xs text-[#A1A1AA] font-mono">
              infinitylanka.lk@gmail.com
            </span>
          </div>
          <h1 className="font-impact text-4xl sm:text-5xl uppercase leading-[0.95] text-white mt-1">
            Automated Tournament Notifications
          </h1>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Single centralized service with quota rate-limit guard, idempotency protection, and safe fallback.
          </p>
        </div>

        <div className="flex items-center gap-2.5 text-xs font-mono">
          <button
            type="button"
            onClick={handleTestSystem}
            disabled={isTesting}
            className="px-3.5 py-1.5 rounded-xl bg-[#C1121F] hover:bg-[#E63946] disabled:opacity-50 text-white font-bold transition-all shadow-sm flex items-center gap-2"
            title="Send a safe verification test to usavpn127@gmail.com (Requirement 7)"
          >
            {isTesting ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isTesting ? 'Testing...' : 'Test Email System'}</span>
          </button>
          <span className="px-3 py-1.5 rounded-lg bg-[#141414] border border-white/10 text-white font-semibold">
            {emailOutbox.length} Dispatched Emails
          </span>
        </div>
      </div>

      {/* Apps Script Authorization Notice & Resolution Guide */}
      {emailOutbox.some((m) => m.status === 'AUTHORIZATION_REQUIRED') && (
        <div className="p-4 rounded-xl border border-amber-500/40 bg-gradient-to-r from-amber-950/40 via-[#181208] to-black text-xs text-amber-200 space-y-2.5 shadow-lg">
          <div className="flex items-center gap-2 font-bold text-amber-400">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="uppercase tracking-wider">Google Apps Script Authorization Required for Email Dispatch</span>
          </div>
          <p className="text-[11.5px] text-white/90 leading-relaxed">
            Google Apps Script requires a one-time authorization by the project owner to allow sending emails through the Google Mail service (<code className="px-1 py-0.5 rounded bg-black/60 font-mono text-[10px] text-amber-300">https://www.googleapis.com/auth/script.send_mail</code>).
          </p>
          <div className="p-3 rounded-lg bg-black/50 border border-white/10 space-y-1.5 text-[11px] text-[#D4D4D8]">
            <p className="font-semibold text-white">How to authorize in 3 simple steps:</p>
            <ol className="list-decimal list-inside space-y-1 pl-1">
              <li>Open your project in Google Apps Script editor (<a href="https://script.google.com" target="_blank" rel="noopener noreferrer" className="text-[#E63946] underline hover:text-[#FF6B6B]">script.google.com</a>).</li>
              <li>Select any function (e.g. <span className="font-mono text-amber-300">initDatabase</span> or <span className="font-mono text-amber-300">testEmailDispatch</span>) from the top toolbar dropdown and click <strong>Run</strong>.</li>
              <li>Follow the Google OAuth popup: click <strong>Review Permissions</strong> &rarr; Select your Google account &rarr; <strong>Advanced</strong> &rarr; <strong>Go to Whispers of War Backend (unsafe)</strong> &rarr; <strong>Allow</strong>.</li>
            </ol>
          </div>
          <p className="text-[10px] text-[#A1A1AA]">
            Once authorized, all queued/failed notification emails below can be delivered immediately by clicking the <strong>Retry</strong> button.
          </p>
        </div>
      )}

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs space-y-1 ${
            feedback.success
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
              : feedback.msg.includes('Quota')
              ? 'bg-amber-950/40 border-amber-500/40 text-amber-300'
              : 'bg-red-950/40 border-red-500/40 text-red-300'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {feedback.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : feedback.msg.includes('Quota') ? (
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400" />
            )}
            <span>{feedback.msg}</span>
          </div>
          {feedback.details && (
            <p className="text-[11px] font-mono text-white/70 pl-6 break-words">
              {feedback.details}
            </p>
          )}
        </div>
      )}

      {/* Search Filter */}
      <div className="relative w-full sm:w-80">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#71717A]" />
        <input
          type="text"
          placeholder="Search by recipient, team, or subject..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#111111] border border-white/10 text-white placeholder-[#52525B] text-xs focus:outline-none focus:border-[#E63946]"
        />
      </div>

      {/* Email Outbox List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-[#71717A] bg-[#0C0C0C] rounded-2xl border border-white/[0.06]">
            No emails dispatched yet. Approve registrations, schedule matches, or enter results to trigger automated emails.
          </div>
        ) : (
          filtered.map((mail, idx) => {
            const isWinner = mail.type === 'MATCH_WINNER';
            const isLoser = mail.type === 'MATCH_LOSER';
            const isApproval = mail.type === 'APPROVAL';
            const isMatchNotice = mail.type === 'MATCH_SCHEDULED';

            const status = mail.status || 'SENT';
            const isQuota = status === 'QUOTA_EXCEEDED';
            const isAuth = status === 'AUTHORIZATION_REQUIRED';
            const isFailed = status === 'FAILED';
            const isSent = status === 'SENT';
            const isDup = status === 'DUPLICATE' || status === 'SKIPPED';

            return (
              <div
                key={`${mail.id}-${idx}`}
                className="p-4 rounded-2xl bg-[#0C0C0C] border border-white/[0.06] hover:border-white/15 transition-all text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      isWinner
                        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        : isLoser
                        ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                        : isApproval
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : isQuota
                        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        : isAuth || isFailed
                        ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                        : 'bg-red-500/15 text-red-400 border border-red-500/30'
                    }`}
                  >
                    {isQuota ? (
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                    ) : isAuth ? (
                      <ShieldAlert className="w-4 h-4 text-red-400" />
                    ) : (
                      <Mail className="w-4 h-4" />
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-white text-xs">{mail.subject}</span>
                      <span
                        className={`text-[9px] font-mono uppercase font-bold px-1.5 py-0.5 rounded ${
                          isWinner
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                            : isLoser
                            ? 'bg-blue-500/20 text-blue-400 border border-blue-500/40'
                            : isApproval
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : isMatchNotice
                            ? 'bg-purple-500/20 text-purple-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}
                      >
                        {mail.type}
                      </span>

                      {/* Status Badge */}
                      <span
                        className={`text-[9px] font-mono uppercase font-bold px-1.5 py-0.5 rounded border ${
                          isSent
                            ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/30'
                            : isQuota
                            ? 'bg-amber-950/60 text-amber-400 border-amber-500/30'
                            : isAuth
                            ? 'bg-red-950/60 text-red-300 border-red-500/30'
                            : isDup
                            ? 'bg-zinc-800 text-zinc-300 border-zinc-700'
                            : 'bg-red-950/60 text-red-400 border-red-500/30'
                        }`}
                      >
                        {status}
                      </span>
                    </div>

                    <div className="text-[11px] text-[#A1A1AA] flex items-center gap-2 flex-wrap">
                      <span>
                        To: <strong className="text-white">{mail.to}</strong>
                      </span>
                      <span>•</span>
                      <span>
                        Team: <strong className="text-white">{mail.teamName}</strong>
                      </span>
                      <span>•</span>
                      <span className="font-mono text-[#E63946]">{mail.registrationId}</span>
                    </div>

                    <div className="text-[10px] text-[#71717A] flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-[#E63946]" />
                      <span>{new Date(mail.sentAt).toLocaleString()}</span>
                      <span>•</span>
                      <span>From: {mail.from}</span>
                      {mail.error && (
                        <>
                          <span>•</span>
                          <span className="text-red-400 font-mono truncate max-w-xs" title={mail.error}>
                            Notice: {mail.error}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleRetry(mail.id)}
                    disabled={retryingId === mail.id}
                    className="px-3 py-1.5 rounded-lg bg-[#C1121F]/20 hover:bg-[#C1121F]/30 border border-[#E63946]/40 text-[#E63946] hover:text-white text-xs font-bold transition-colors flex items-center gap-1.5"
                    title="Retry dispatching this email"
                  >
                    <RotateCw className={`w-3.5 h-3.5 ${retryingId === mail.id ? 'animate-spin' : ''}`} />
                    <span>{retryingId === mail.id ? 'Retrying...' : 'Retry Email'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewingEmail(mail)}
                    className="px-3 py-1.5 rounded-lg bg-[#181818] hover:bg-white/10 text-white text-xs font-bold transition-colors flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#E63946]" />
                    <span>View Email</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Email Viewer Modal */}
      {viewingEmail && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="text-sm font-bold text-white uppercase font-display">
                  {viewingEmail.subject}
                </h3>
                <p className="text-xs text-[#A1A1AA] font-mono mt-0.5">
                  From: {viewingEmail.from} → To: {viewingEmail.to}
                </p>
                {viewingEmail.status && (
                  <p className="text-[11px] font-mono mt-1 text-white/70">
                    Status: <strong className="text-white">{viewingEmail.status}</strong>
                    {viewingEmail.error ? ` • Note: ${viewingEmail.error}` : ''}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setViewingEmail(null)}
                className="p-1 rounded-lg text-[#71717A] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#141414] border border-white/[0.06] text-xs font-mono text-[#D4D4D8] max-h-96 overflow-y-auto whitespace-pre-wrap">
              <div
                dangerouslySetInnerHTML={{
                  __html: viewingEmail.htmlContent ? previewEmailHtml(viewingEmail.htmlContent) : `<p class="text-white">${viewingEmail.preview || viewingEmail.subject}</p>`,
                }}
                className="prose prose-invert max-w-none text-xs"
              />
            </div>

            <div className="flex justify-between items-center pt-2">
              <button
                type="button"
                onClick={() => handleRetry(viewingEmail.id)}
                disabled={retryingId === viewingEmail.id}
                className="px-4 py-2 rounded-xl bg-[#C1121F] hover:bg-[#E63946] text-xs font-bold text-white transition-colors flex items-center gap-1.5"
              >
                <RotateCw className={`w-3.5 h-3.5 ${retryingId === viewingEmail.id ? 'animate-spin' : ''}`} />
                <span>{retryingId === viewingEmail.id ? 'Sending...' : 'Retry Sending Now'}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingEmail(null)}
                className="px-4 py-2 rounded-xl bg-[#1C1C1E] text-xs font-bold text-white hover:bg-white/10"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
