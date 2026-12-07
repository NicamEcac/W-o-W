import React, { useState } from 'react';
import { PageContainer, SectionTitle, GlassCard, Badge } from '@/components/ui';
import { RegistrationForm } from '@/components/forms/RegistrationForm';
import { TournamentCountdown } from '@/components/tournament/TournamentCountdown';
import { ArrowButton } from '@/components/ui/ArrowButton';
import { useAdminStore } from '@/lib/admin/adminStore';
import { useRegistrationWindow } from '@/lib/tournament/registrationWindow';
import { isAppsScriptConfigured } from '@/lib/api/registration';
import {
  ShieldAlert,
  HelpCircle,
  Database,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Flame,
  CheckCircle2,
} from 'lucide-react';
import { NavigationItemKey } from '@/types';

export interface RegisterViewProps {
  onNavigate?: (tab: NavigationItemKey) => void;
}

export const RegisterView: React.FC<RegisterViewProps> = ({ onNavigate }) => {
  const [showConfigHelper, setShowConfigHelper] = useState(false);
  const isConnected = isAppsScriptConfigured();
  const { settings } = useAdminStore();
  const regWindow = useRegistrationWindow(settings);

  return (
    <div id="register-view-page" className="w-full py-8 sm:py-12">
      <PageContainer>
        {/* Section Title */}
        <SectionTitle
          badge="OFFICIAL REGISTRATION PORTAL"
          title="ENLIST YOUR SQUAD"
          subtitle="Submit your Mobile Legends lineup (5 players, up to 2 substitutes) for Whispers of War. Managed by Infinity LK Esports."
        />

        {/* Backend Connectivity Status Indicator */}
        <div className="max-w-4xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#0C0C0C] border border-white/[0.06] text-xs">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isConnected ? 'bg-emerald-400 shadow-[0_0_8px_#34D399]' : 'bg-[#E63946] animate-pulse'
              }`}
            />
            <span className="text-[#A1A1AA]">
              Backend Pipeline:{' '}
              <strong className={isConnected ? 'text-emerald-400' : 'text-white'}>
                {isConnected ? 'Google Apps Script Live Web App' : 'Local Verification Mode Active'}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowConfigHelper(!showConfigHelper)}
            className="flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-white transition-colors"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#E63946]" />
            <span>Deployment Details</span>
            {showConfigHelper ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Collapsible Apps Script & Sheets Guide */}
        {showConfigHelper && (
          <div className="max-w-4xl mx-auto mb-8 p-5 rounded-xl bg-[#090909] border border-[#C1121F]/40 text-xs text-[#A1A1AA] space-y-3">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
              <span className="font-bold text-white uppercase tracking-wider font-display">
                GOOGLE APPS SCRIPT BACKEND CONFIGURATION
              </span>
              <span className="text-[10px] text-[#E63946] font-mono">
                Sheets ID: 15IxsD90BDV4xAYrHUDRPTHkAINdkp2tt0NPqR06lm4E
              </span>
            </div>
            <p className="leading-relaxed">
              The backend logic is packaged in <code className="text-white">scripts/apps-script/Code.gs</code>.
              It auto-initializes the 6 Google Sheets (<strong>Teams, Players, Matches, Standings, Settings, Admins</strong>),
              uploads files into Google Drive (<code className="text-white">1uplgF_eqHEfMhR6RXdnAhi7ldmIjuS19</code>),
              enforces the <code className="text-white">TEAM_LIMIT</code> (default: 16), and dispatches tournament-themed confirmation emails via Gmail.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-[11px]">
              <span>Admin Alert Email: <strong className="text-white">infinitylanka.lk@gmail.com</strong></span>
              <span>Organization Sender: <strong className="text-white">infinitylanka.lk@gmail.com</strong></span>
              <span>Environment Variable: <code className="text-[#E63946]">VITE_GOOGLE_APPS_SCRIPT_URL</code></span>
            </div>
          </div>
        )}

        {/* Main Multi-Step Registration Form (hidden once registration has closed) */}
        {regWindow.isOpen ? (
          <>
            {regWindow.deadline && (
              <TournamentCountdown
                mode="registration"
                targetDate={regWindow.deadline}
                className="max-w-4xl mx-auto mb-6"
              />
            )}
            <RegistrationForm
              onCancel={() => onNavigate?.('HOME')}
              onSuccessReturnHome={() => onNavigate?.('HOME')}
            />
          </>
        ) : (
          <div className="relative max-w-4xl mx-auto overflow-hidden border border-white/[0.09] bg-[#080808] p-8 sm:p-12 text-center isolate">
            <div aria-hidden="true" className="absolute inset-0 bg-tech-grid opacity-50 -z-10" />
            <img
              src="/assets/brand/wow-mark.png"
              alt=""
              aria-hidden="true"
              className="absolute right-[-40px] top-1/2 -translate-y-1/2 h-[140%] w-auto opacity-[0.08] -z-10"
            />
            <p className="font-tech text-[11px] font-bold tracking-[0.28em] uppercase text-[#E63946]">Registration closed</p>
            <h2 className="mt-3 font-impact text-5xl sm:text-6xl uppercase text-white leading-none">The roster is locked</h2>
            <p className="mt-4 font-tech text-sm text-[#A1A1AA] max-w-md mx-auto tracking-wide">
              {regWindow.deadlinePassed && regWindow.deadline
                ? `Registration closed on ${regWindow.deadline.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Colombo' })} (Sri Lanka time).`
                : 'Registration is currently closed.'}{' '}
              Follow the teams and matches as the tournament unfolds.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <ArrowButton onClick={() => onNavigate?.('TEAMS')}>VIEW TEAMS</ArrowButton>
            </div>
          </div>
        )}
      </PageContainer>
    </div>
  );
};
