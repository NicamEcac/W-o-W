import React, { useState } from 'react';
import {
  Mail,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  Eye,
  X,
  ExternalLink,
} from 'lucide-react';
import { useAdminStore } from '@/lib/admin/adminStore';
import { EmailLogEntry } from '@/types/admin';

export const AdminEmailOutboxView: React.FC = () => {
  const { emailOutbox } = useAdminStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [viewingEmail, setViewingEmail] = useState<EmailLogEntry | null>(null);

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
            <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/30">
              GMAILAPP OUTBOX LOG
            </span>
            <span className="text-xs text-[#A1A1AA] font-mono">
              infinitylanka.lk@gmail.com
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-wider font-display text-white mt-1">
            Automated Tournament Notifications
          </h1>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Audit history of all captain approval and rejection correspondence dispatched from Infinity LK Esports.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-3 py-1.5 rounded-lg bg-[#141414] border border-white/10 text-white font-semibold">
            {emailOutbox.length} Dispatched Emails
          </span>
        </div>
      </div>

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
            No emails dispatched yet. Approve or reject team registrations to trigger automated emails.
          </div>
        ) : (
          filtered.map((mail) => {
            const isApproval = mail.type === 'APPROVAL';

            return (
              <div
                key={mail.id}
                className="p-4 rounded-2xl bg-[#0C0C0C] border border-white/[0.06] hover:border-white/15 transition-all text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      isApproval
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'bg-red-500/15 text-red-400 border border-red-500/30'
                    }`}
                  >
                    <Mail className="w-4 h-4" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-xs">{mail.subject}</span>
                      <span
                        className={`text-[9px] font-mono uppercase font-bold px-1.5 py-0.5 rounded ${
                          isApproval
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}
                      >
                        {mail.type}
                      </span>
                    </div>

                    <div className="text-[11px] text-[#A1A1AA] flex items-center gap-2">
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
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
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
                dangerouslySetInnerHTML={{ __html: viewingEmail.htmlContent }}
                className="prose prose-invert max-w-none text-xs"
              />
            </div>

            <div className="flex justify-end pt-2">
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
