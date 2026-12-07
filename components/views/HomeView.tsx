import React, { useState, useMemo } from 'react';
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
  RegistrationCTA,
} from '@/components/tournament';
import { HomeHero } from '@/components/tournament/HomeHero';
import { NavigationItemKey } from '@/types';
import { TOURNAMENT_CONFIG } from '@/lib/tournament';
import { getActiveStep, getMatchFeed, getTimeline } from '@/lib/tournament/progress';
import { useTournamentData } from '@/lib/tournament/store';
import { useDoubleEliminationBracket } from '@/lib/tournament/bracketStore';
import { useAdminStore } from '@/lib/admin/adminStore';
import { useRegistrationWindow } from '@/lib/tournament/registrationWindow';
import {
  Swords,
  ChevronRight,
  ShieldCheck,
  Trophy,
  ArrowDown,
  Layers,
  Sparkles,
  Users,
} from 'lucide-react';

export interface HomeViewProps {
  onNavigate: (tab: NavigationItemKey) => void;
  onTriggerSplash?: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  onTriggerSplash,
}) => {
  const { homepage, settings, registrations } = useAdminStore();
  const { matches } = useTournamentData();
  const { bracket } = useDoubleEliminationBracket();

  // Determine if tournament has started or at least one match is published
  const isTournamentStartedOrPublished = useMemo(() => {
    // 1. Check if at least one regular/group/knockout match is explicitly published
    const hasPublishedRegularMatch = matches.some((m) => m.isPublished === true);

    // 2. Check if any double elimination or grand final bracket match is explicitly published
    const allBracketMatches = Object.values(bracket?.allMatches || {});
    const hasPublishedBracketMatch = allBracketMatches.some((m) => m?.isPublished === true);

    // 3. Check if tournament has officially started by status
    const isTournamentStatusStarted =
      Boolean((settings as any)?.isTournamentStarted) ||
      (settings as any)?.tournamentStatus === 'IN_PROGRESS' ||
      (settings as any)?.tournamentStatus === 'COMPLETED';

    return hasPublishedRegularMatch || hasPublishedBracketMatch || isTournamentStatusStarted;
  }, [matches, bracket, settings]);

  // Live, finished and upcoming matches from every stage
  const matchFeed = useMemo(() => getMatchFeed(matches, bracket), [matches, bracket]);

  // Smooth scroll helper for "VIEW TOURNAMENT"
  const scrollToTournament = () => {
    const el = document.getElementById('tournament-format-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const regWindow = useRegistrationWindow(settings);
  const isRegOpen = regWindow.isOpen;
  const teamLimit = settings?.teamLimit || 16;

  const kickoffDate =
    homepage?.countdownDate || (settings as any)?.tournamentDate || TOURNAMENT_CONFIG.dates.tournamentStart;
  const kickoffInFuture = (() => {
    const t = new Date(kickoffDate).getTime();
    return !isNaN(t) && t > Date.now();
  })();

  // Before any match is published the homepage stays short: hero, countdown and the sign-up banner.
  const hasStarted = isTournamentStartedOrPublished;

  const approvedCount = useMemo(
    () => (registrations || []).filter((r: any) => String(r?.status || '').toUpperCase() === 'APPROVED').length,
    [registrations]
  );

  // Only approved teams take a place
  const slotsLeft = Math.max(0, teamLimit - approvedCount);

  const activeStep = useMemo(() => getActiveStep(matches, bracket), [matches, bracket]);
  const timeline = useMemo(() => getTimeline(activeStep), [activeStep]);
  // The hero has 4 steps: registration, groups, knockouts, final four
  const currentStage = Math.min(activeStep, 4);

  return (
    <div className="w-full flex flex-col gap-20 sm:gap-28 pb-16">
      {/* ==================================================
          2. HERO SECTION
          ================================================== */}
      <HomeHero
        title={homepage?.heroTitle || 'WHISPERS OF WAR'}
        kicker={homepage?.heroSubtitle || 'THE APEX MLBB CHAMPIONSHIP'}
        description={
          homepage?.featuredMessage ||
          `${settings?.teamLimit || 16} elite squads. 4 groups. One double-elimination Final Four. One champion.`
        }
        announcement={homepage?.announcement}
        isRegOpen={isRegOpen}
        teamLimit={teamLimit}
        approvedCount={approvedCount}
        totalMatches={34}
        currentStage={currentStage}
        onNavigate={onNavigate}
        onViewTournament={hasStarted ? scrollToTournament : () => onNavigate('RULES')}
        exploreLabel={hasStarted ? 'EXPLORE THE FORMAT' : 'READ THE RULES'}
        hasStarted={hasStarted}
        onTriggerSplash={onTriggerSplash}
      />

      {/* ==================================================
          3. COUNTDOWN
          ================================================== */}
      <section id="countdown-section" className="w-full">
        <PageContainer>
          {hasStarted ? (
            <TournamentCountdown targetDate={kickoffDate} />
          ) : isRegOpen ? (
            <TournamentCountdown
              mode="registration"
              targetDate={regWindow.deadline}
              slotsLeft={slotsLeft}
              slotLimit={teamLimit}
              onRegister={() => onNavigate('REGISTER')}
            />
          ) : kickoffInFuture ? (
            <TournamentCountdown targetDate={kickoffDate} />
          ) : (
            <TournamentCountdown mode="registration" targetDate={new Date(0)} />
          )}
        </PageContainer>
      </section>

      {/* ==================================================
          4. TOURNAMENT INFORMATION CARDS
          ================================================== */}
      {hasStarted && (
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
      )}

      {/* ==================================================
          5. TOURNAMENT FORMAT & TIMELINE
          ================================================== */}
      {hasStarted && (
      <section id="tournament-format-section" className="w-full scroll-mt-24">
        <PageContainer>
          <SectionTitle
            badge="COMPETITIVE PATHWAY"
            title="TOURNAMENT FORMAT"
            subtitle="From squad registration through the grueling group stage to the double elimination Final Four and Grand Final."
          />

          <TournamentFormatTimeline stages={timeline} />
        </PageContainer>
      </section>
      )}

      {/* ==================================================
          6. MATCHES & RESULTS
          (Only displayed once tournament has started or at least one match is published)
          ================================================== */}
      {isTournamentStartedOrPublished && (
        <section id="upcoming-matches-section" className="w-full">
          <PageContainer>
            <SectionTitle
              badge="MATCH CENTER"
              title="MATCHES & RESULTS"
              subtitle="The latest scores and what's coming up next."
            />

            <UpcomingMatchesPreview
              feed={matchFeed}
              onViewAllMatches={() => onNavigate('MATCHES')}
            />
          </PageContainer>
        </section>
      )}

      {/* ==================================================
          7. STANDINGS PREVIEW (top 4)
          ================================================== */}
      {isTournamentStartedOrPublished && (
        <section id="standings-section" className="w-full">
          <PageContainer>
            <SectionTitle
              badge="OVERALL LEADERBOARD"
              title="STANDINGS PREVIEW"
              subtitle="The top 4 teams right now, ranked by points, match wins, round difference and total kills."
            />
            <StandingsPreview onViewAllStandings={() => onNavigate('STANDINGS')} />
          </PageContainer>
        </section>
      )}

      {/* ==================================================
          9. REGISTRATION CTA
          ================================================== */}
      {isRegOpen && (
        <section id="registration-cta-wrapper" className="w-full">
          <PageContainer>
            <RegistrationCTA
              onRegisterTeam={() => onNavigate('REGISTER')}
              onViewRules={() => onNavigate('RULES')}
            />
          </PageContainer>
        </section>
      )}
    </div>
  );
};
