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
  BracketPreview,
  RegistrationCTA,
} from '@/components/tournament';
import { HomeHero } from '@/components/tournament/HomeHero';
import { NavigationItemKey } from '@/types';
import { TOURNAMENT_CONFIG, PreviewMatch } from '@/lib/tournament';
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

  // Transform published matches into preview matches for UpcomingMatchesPreview
  const publishedPreviewMatches = useMemo<PreviewMatch[]>(() => {
    const published = matches.filter((m) => m.isPublished === true);
    if (published.length === 0) return [];
    return published.slice(0, 6).map((m) => ({
      id: m.id,
      matchNumber: m.formattedMatchNumber || `MATCH ${String(m.matchNumber).padStart(2, '0')}`,
      stage: m.stage ? m.stage.replace(/_/g, ' ') : 'GROUP STAGE',
      date: m.date || 'TBD',
      time: m.time || 'TBD',
      format: (m.format as 'BO1' | 'BO3' | 'BO5') || 'BO3',
      status: (m.status as any) || 'UPCOMING',
      teamA: {
        name: m.teamA?.name || 'TBD',
        tag: m.teamA?.tag || m.teamA?.initials || 'TBD',
        initials: m.teamA?.initials || m.teamA?.tag || 'TBD',
        logoUrl: m.teamA?.logoUrl,
      },
      teamB: {
        name: m.teamB?.name || 'TBD',
        tag: m.teamB?.tag || m.teamB?.initials || 'TBD',
        initials: m.teamB?.initials || m.teamB?.tag || 'TBD',
        logoUrl: m.teamB?.logoUrl,
      },
    }));
  }, [matches]);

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

  // Slots already taken by teams that are still in the running (pending or approved)
  const takenSlots = useMemo(
    () =>
      (registrations || []).filter((r: any) => {
        const st = String(r?.status || '').toUpperCase();
        return st !== 'REJECTED' && st !== 'DISQUALIFIED';
      }).length,
    [registrations]
  );
  const slotsLeft = Math.max(0, teamLimit - takenSlots);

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

  // 1 = registration, 2 = groups, 3 = knockouts, 4 = final four / grand final
  const currentStage = useMemo(() => {
    const bracketPublished = Object.values(bracket?.allMatches || {}).some((m: any) => m?.isPublished === true);
    if (bracketPublished) return 4;
    const published = matches.filter((m) => m.isPublished === true);
    if (published.some((m) => String(m.stage || '').includes('KNOCKOUT'))) return 3;
    if (published.length > 0) return 2;
    return 1;
  }, [matches, bracket]);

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

          <TournamentFormatTimeline />
        </PageContainer>
      </section>
      )}

      {/* ==================================================
          6. UPCOMING MATCHES PREVIEW
          (Only displayed once tournament has started or at least one match is published)
          ================================================== */}
      {isTournamentStartedOrPublished && (
        <section id="upcoming-matches-section" className="w-full">
          <PageContainer>
            <SectionTitle
              badge="SCHEDULE PREVIEW"
              title="UPCOMING MATCHES"
              subtitle="First-round group clashes. Broadcast live with official match analytics and caster coverage."
            />

            <UpcomingMatchesPreview
              matches={publishedPreviewMatches}
              onViewAllMatches={() => onNavigate('MATCHES')}
            />
          </PageContainer>
        </section>
      )}

      {/* ==================================================
          7. STANDINGS & 8. BRACKET PREVIEWS
          (Only displayed once tournament has started or at least one match is published)
          ================================================== */}
      {isTournamentStartedOrPublished && (
        <section id="standings-and-brackets-section" className="w-full">
          <PageContainer>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
              {/* 7. Standings Preview */}
              <div className="flex flex-col gap-3">
                <div className="mb-2">
                  <span className="font-tech text-[11px] uppercase font-bold tracking-[0.28em] text-[#E63946]">
                    OVERALL LEADERBOARD
                  </span>
                  <h3 className="font-impact text-4xl sm:text-5xl uppercase text-white leading-none mt-2">
                    STANDINGS PREVIEW
                  </h3>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    Complete tournament standings across all 16 teams. Ranked by points, match wins, round differential, and total kills.
                  </p>
                </div>

                <StandingsPreview
                  onViewAllStandings={() => onNavigate('STANDINGS')}
                />
              </div>

              {/* 8. Bracket Preview */}
              <div className="flex flex-col gap-3">
                <div className="mb-2">
                  <span className="font-tech text-[11px] uppercase font-bold tracking-[0.28em] text-[#E63946]">
                    PLAYOFF ARCHITECTURE
                  </span>
                  <h3 className="font-impact text-4xl sm:text-5xl uppercase text-white leading-none mt-2">
                    BRACKET PREVIEW
                  </h3>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    Final Four double elimination bracket. The highest-ranked squad selects their opening playoff opponent under the Top Seed Choice rule.
                  </p>
                </div>

                <BracketPreview
                  onViewAllBrackets={() => onNavigate('BRACKETS')}
                />
              </div>
            </div>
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
