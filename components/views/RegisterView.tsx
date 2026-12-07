import React from 'react';
import { PageContainer, SectionTitle } from '@/components/ui';
import { RegistrationForm } from '@/components/forms/RegistrationForm';
import { TournamentCountdown } from '@/components/tournament/TournamentCountdown';
import { ArrowButton } from '@/components/ui/ArrowButton';
import { useAdminStore } from '@/lib/admin/adminStore';
import { useRegistrationWindow } from '@/lib/tournament/registrationWindow';
import { NavigationItemKey } from '@/types';

export interface RegisterViewProps {
  onNavigate?: (tab: NavigationItemKey) => void;
}

export const RegisterView: React.FC<RegisterViewProps> = ({ onNavigate }) => {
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
