import React, { useState } from 'react';
import { filledRoster } from '@/lib/api/registration';
import {
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  Mail,
  Users,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { SecondaryButton } from '@/components/ui/SecondaryButton';
import { RegistrationFormData, RegistrationResult } from '@/types';

export interface RegistrationSuccessProps {
  result: RegistrationResult;
  formData: RegistrationFormData;
  onHomeClick: () => void;
  onNewRegistration?: () => void;
  className?: string;
}

export const RegistrationSuccess: React.FC<RegistrationSuccessProps> = ({
  result,
  formData,
  onHomeClick,
  onNewRegistration,
  className,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyId = () => {
    if (result.registrationId) {
      navigator.clipboard.writeText(result.registrationId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div
      id="registration-success-card"
      className={cn(
        'w-full max-w-3xl mx-auto rounded-2xl bg-gradient-to-b from-[#130608] via-[#0B0B0B] to-[#080808] border border-[#C1121F]/50 p-6 sm:p-10 md:p-12 shadow-[0_10px_50px_rgba(193,18,31,0.3)] text-center relative overflow-hidden',
        className
      )}
    >
      {/* Ambient Crimson Glow */}
      <div
        aria-hidden="true"
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#C1121F]/20 rounded-full blur-3xl pointer-events-none"
      />

      <div className="relative z-10 flex flex-col items-center">
        {/* Success Icon */}
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#C1121F]/20 border-2 border-[#E63946] flex items-center justify-center text-[#E63946] mb-6 shadow-[0_0_30px_rgba(230,57,70,0.4)]">
          <CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
        </div>

        {/* Header */}
        <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#E63946] mb-1">
          SUBMISSION CONFIRMED
        </span>
        <h2 className="text-3xl sm:text-4xl font-extrabold font-display uppercase tracking-tight text-white">
          REGISTRATION SUCCESSFUL
        </h2>

        {/* Registration ID & Status Pills */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {/* Registration ID Box */}
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#121212] border border-white/10 shadow-inner">
            <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">REG ID:</span>
            <span className="font-mono text-base sm:text-lg font-black text-white tracking-wider">
              {result.registrationId || 'WOW-2026-PENDING'}
            </span>
            <button
              type="button"
              onClick={handleCopyId}
              title="Copy Registration ID"
              className="ml-1 p-1 rounded-md text-[#A1A1AA] hover:text-white hover:bg-white/10 transition-colors"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Status Badge */}
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F59E0B]/15 border border-[#F59E0B]/40 text-[#F59E0B]">
            <span className="w-2 h-2 rounded-full bg-[#F59E0B] animate-pulse" />
            <span className="text-xs font-black uppercase tracking-wider">
              STATUS: UNDER REVIEW
            </span>
          </div>
        </div>

        {/* Confirmation Email Message */}
        <div className="mt-8 p-4 sm:p-5 rounded-xl bg-[#121212]/80 border border-white/[0.08] max-w-xl text-left flex items-start gap-3.5">
          <Mail className="w-5 h-5 text-[#E63946] shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
            A confirmation email has been sent to{' '}
            <strong className="text-white font-mono">{formData.captainEmail}</strong>.
            If it is in your spam folder, open it and choose &ldquo;Not spam&rdquo; so you don&apos;t miss your match emails.
          </div>
        </div>

        {/* Roster Summary Card */}
        <div className="mt-6 w-full max-w-xl rounded-xl bg-[#0B0B0B] border border-white/[0.06] p-4 sm:p-5 text-left text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
            <span className="font-display font-bold uppercase tracking-wider text-white">
              SQUAD VERIFICATION DETAILS
            </span>
            <span className="text-[11px] text-[#A1A1AA]">
              {filledRoster(formData.players).length} Players Registered (5 Main + {filledRoster(formData.players).length - 5} Subs)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-3">
            <div>
              <span className="text-[#A1A1AA] block text-[10px] uppercase">Team Name</span>
              <span className="font-bold text-white text-sm">{formData.teamName}</span>
              {formData.clanName && (
                <span className="text-[11px] text-[#A1A1AA] block">Clan: {formData.clanName}</span>
              )}
            </div>
            <div>
              <span className="text-[#A1A1AA] block text-[10px] uppercase">Captain</span>
              <span className="font-bold text-white text-sm">{formData.captainName}</span>
              <span className="text-[11px] text-[#A1A1AA] block">IGN: {formData.players[0]?.ign}</span>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-white/[0.04] flex items-center justify-between text-[11px] text-[#A1A1AA]">
            <span>Organizer: Infinity LK Esports</span>
            <span>Tournament: Whispers of War</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <PrimaryButton size="lg" onClick={onHomeClick} rightIcon={<ArrowRight className="w-4 h-4" />}>
            RETURN TO HOMEPAGE
          </PrimaryButton>

          {onNewRegistration && (
            <SecondaryButton size="lg" onClick={onNewRegistration}>
              SUBMIT ANOTHER REGISTRATION
            </SecondaryButton>
          )}
        </div>
      </div>
    </div>
  );
};
