import React, { useState } from 'react';
import {
  PrimaryButton,
  SecondaryButton,
  Button,
  GlassCard,
  SectionTitle,
  Badge,
  StatusBadge,
  Modal,
  Dialog,
  LoadingSpinner,
  PageContainer,
  AnimatedSection,
} from '@/components/ui';
import {
  TournamentCountdown,
  TournamentInfoCards,
  TournamentFormatTimeline,
  UpcomingMatchesPreview,
  StandingsPreview,
  BracketPreview,
  RegistrationCTA,
} from '@/components/tournament';
import { NavigationItemKey } from '@/types';
import { TOURNAMENT_CONFIG } from '@/lib/tournament';
import { useAdminStore } from '@/lib/admin/adminStore';
import {
  Swords,
  ChevronRight,
  ShieldCheck,
  Trophy,
  ArrowDown,
  Layers,
  Sparkles,
} from 'lucide-react';

export interface HomeViewProps {
  onNavigate: (tab: NavigationItemKey) => void;
  onTriggerSplash?: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  onTriggerSplash,
}) => {
  const { homepage, settings } = useAdminStore();

  // Smooth scroll helper for "VIEW TOURNAMENT"
  const scrollToTournament = () => {
    const el = document.getElementById('tournament-format-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const isRegOpen = settings?.registrationOpen ?? true;

  return (
    <div className="w-full flex flex-col gap-16 sm:gap-20 pb-16">
      {/* ==================================================
          2. HERO SECTION
          ================================================== */}
      <section
        id="hero-section"
        className="relative pt-8 pb-16 md:pt-16 md:pb-24 overflow-hidden bg-[#050505]"
      >
        {/* Subtle Ambient Crimson Atmospheric Lighting */}
        <div
          aria-hidden="true"
          className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[350px] bg-[#C1121F]/15 rounded-full blur-[140px] pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-0 right-1/4 w-[300px] h-[200px] bg-[#E63946]/10 rounded-full blur-[100px] pointer-events-none"
        />

        <PageContainer>
          <div className="relative z-10 flex flex-col items-center text-center max-w-4xl mx-auto">
            {/* Top Status & Organizer Meta */}
            <AnimatedSection direction="down" duration={0.4} className="flex flex-wrap items-center justify-center gap-3 mb-6">
              <StatusBadge status={isRegOpen ? 'open' : 'closed'} />
              <Badge variant="surface" icon={<Swords className="w-3.5 h-3.5 text-[#E63946]" />}>
                {homepage?.announcement || 'MOBILE LEGENDS: BANG BANG'}
              </Badge>
              <Badge variant="outline">
                INFINITY LK ESPORTS
              </Badge>
            </AnimatedSection>

            {/* Tournament Logo */}
            <AnimatedSection direction="up" delay={0.05} duration={0.5} className="mb-6">
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto rounded-2xl bg-[#0E0E0E] border border-[#C1121F]/40 p-2.5 flex items-center justify-center shadow-[0_0_35px_rgba(193,18,31,0.25)] hover:border-[#E63946] transition-colors">
                <img
                  src="/assets/whispers-of-war-logo.png"
                  alt="Whispers of War Logo"
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
            </AnimatedSection>

            {/* Tournament Title & Organizer Tagline */}
            <AnimatedSection direction="up" delay={0.1} duration={0.5}>
              <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black uppercase tracking-tight text-white font-display leading-[0.98]">
                WHISPERS <span className="text-[#E63946] drop-shadow-[0_0_35px_rgba(230,57,70,0.35)]">OF WAR</span>
              </h1>
              <p className="mt-4 text-xs sm:text-sm md:text-base font-bold tracking-[0.25em] text-[#A1A1AA] uppercase">
                ORGANIZED BY <span className="text-white">INFINITY LK ESPORTS</span>
              </p>
            </AnimatedSection>

            {/* Cinematic Hero Subtitle */}
            <AnimatedSection direction="up" delay={0.2} duration={0.5}>
              <p className="mt-5 text-sm sm:text-base md:text-lg text-[#A1A1AA] max-w-2xl mx-auto leading-relaxed">
                {homepage?.heroSubtitle ||
                  `The apex battleground for competitive Mobile Legends squads. ${settings?.teamLimit || 16} elite teams battling across 4 groups and a double-elimination Final Four for ultimate glory and the championship trophy.`}
              </p>
            </AnimatedSection>

            {/* Primary & Secondary Hero CTAs */}
            <AnimatedSection
              direction="up"
              delay={0.3}
              duration={0.5}
              className="mt-8 sm:mt-10 flex flex-wrap items-center justify-center gap-4"
            >
              <PrimaryButton
                size="lg"
                onClick={() => onNavigate('REGISTER')}
                rightIcon={<ChevronRight className="w-4 h-4" />}
                className="shadow-[0_0_25px_rgba(230,57,70,0.35)]"
              >
                REGISTER YOUR TEAM
              </PrimaryButton>

              <SecondaryButton
                size="lg"
                onClick={scrollToTournament}
                rightIcon={<ArrowDown className="w-4 h-4 text-[#A1A1AA]" />}
              >
                VIEW TOURNAMENT
              </SecondaryButton>

              {onTriggerSplash && (
                <Button
                  variant="ghost"
                  size="md"
                  onClick={onTriggerSplash}
                  className="text-xs text-[#71717A] hover:text-white"
                >
                  REPLAY INTRO
                </Button>
              )}
            </AnimatedSection>

            {/* ==================================================
                3. COUNTDOWN COMPONENT
                ================================================== */}
            <AnimatedSection direction="up" delay={0.4} duration={0.5} className="w-full mt-12 sm:mt-16">
              <TournamentCountdown targetDate={TOURNAMENT_CONFIG.dates.tournamentStart} />
            </AnimatedSection>
          </div>
        </PageContainer>
      </section>

      {/* ==================================================
          4. TOURNAMENT INFORMATION CARDS
          ================================================== */}
      <section id="tournament-info-section" className="w-full">
        <PageContainer>
          <SectionTitle
            badge="OFFICIAL SPECIFICATIONS"
            title="TOURNAMENT STRUCTURE"
            subtitle="Governed by official competitive MLBB rulesets and verified by Infinity LK Esports referees."
          />

          <TournamentInfoCards config={TOURNAMENT_CONFIG.formatConfig} />
        </PageContainer>
      </section>

      {/* ==================================================
          5. TOURNAMENT FORMAT & TIMELINE
          ================================================== */}
      <section id="tournament-format-section" className="w-full scroll-mt-24">
        <PageContainer>
          <SectionTitle
            badge="COMPETITIVE PATHWAY"
            title="TOURNAMENT FORMAT"
            subtitle="From squad registration through the grueling group stage to the double elimination Final Four and Grand Final."
          />

          <TournamentFormatTimeline />
        </PageContainer>
      </section>

      {/* ==================================================
          6. UPCOMING MATCHES PREVIEW
          ================================================== */}
      <section id="upcoming-matches-section" className="w-full">
        <PageContainer>
          <SectionTitle
            badge="SCHEDULE PREVIEW"
            title="UPCOMING MATCHES"
            subtitle="First-round group clashes. Broadcast live with official match analytics and caster coverage."
          />

          <UpcomingMatchesPreview
            onViewAllMatches={() => onNavigate('MATCHES')}
          />
        </PageContainer>
      </section>

      {/* ==================================================
          7. STANDINGS & 8. BRACKET PREVIEWS
          ================================================== */}
      <section id="standings-and-brackets-section" className="w-full">
        <PageContainer>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            {/* 7. Standings Preview */}
            <div className="flex flex-col gap-3">
              <div className="mb-2">
                <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#E63946]">
                  LIVE DATA PREVIEW
                </span>
                <h3 className="text-xl sm:text-2xl font-bold font-display uppercase tracking-wide text-white mt-0.5">
                  STANDINGS PREVIEW
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Preview standings for Group A. Teams are ranked by match wins, game differentials, and direct points.
                </p>
              </div>

              <StandingsPreview
                onViewAllStandings={() => onNavigate('STANDINGS')}
              />
            </div>

            {/* 8. Bracket Preview */}
            <div className="flex flex-col gap-3">
              <div className="mb-2">
                <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#E63946]">
                  PLAYOFF ARCHITECTURE
                </span>
                <h3 className="text-xl sm:text-2xl font-bold font-display uppercase tracking-wide text-white mt-0.5">
                  BRACKET PREVIEW
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Knockout stage double elimination schematic. Surviving teams earn second-chance lower bracket resilience.
                </p>
              </div>

              <BracketPreview
                onViewAllBrackets={() => onNavigate('BRACKETS')}
              />
            </div>
          </div>
        </PageContainer>
      </section>

      {/* ==================================================
          9. REGISTRATION CTA
          ================================================== */}
      <section id="registration-cta-wrapper" className="w-full">
        <PageContainer>
          <RegistrationCTA
            onRegisterTeam={() => onNavigate('REGISTER')}
            onViewRules={() => onNavigate('RULES')}
          />
        </PageContainer>
      </section>
    </div>
  );
};
