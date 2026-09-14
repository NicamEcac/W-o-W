import React, { useState } from 'react';
import { PageContainer, SectionTitle, GlassCard, Badge } from '@/components/ui';
import { RegistrationForm } from '@/components/forms/RegistrationForm';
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

  return (
    <div id="register-view-page" className="w-full py-8 sm:py-12">
      <PageContainer>
        {/* Section Title */}
        <SectionTitle
          badge="OFFICIAL REGISTRATION PORTAL"
          title="ENLIST YOUR SQUAD"
          subtitle="Submit your 7-player Mobile Legends lineup for Whispers of War. Managed by Infinity LK Esports."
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

        {/* Main Multi-Step Registration Form */}
        <RegistrationForm
          onCancel={() => onNavigate?.('HOME')}
          onSuccessReturnHome={() => onNavigate?.('HOME')}
        />
      </PageContainer>
    </div>
  );
};
