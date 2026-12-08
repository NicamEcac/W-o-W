import React, { useMemo } from 'react';
import { PageContainer } from '@/components/ui';
import { getPublicTeamById, PublicTeam } from '@/lib/tournament/teamsData';
import { useTournamentData } from '@/lib/tournament/store';
import { BracketMatch } from '@/types/bracket';
import { bracketToMatch } from '@/lib/tournament/progress';
import { LaneIcon } from '@/components/common/LaneIcon';
import { PlayerCardCarousel } from '@/components/tournament/PlayerCardCarousel';
import {
  ArrowLeft,
  Users,
  Shield,
  Sparkles,
  Gamepad2,
  ShieldCheck,
  Trophy,
  Flame,
  Swords,
  Calendar,
  Clock,
  Award,
  CheckCircle2,
  XCircle,
  Percent,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TeamDetailsViewProps {
  teamId: string;
  onBack: () => void;
}

export const TeamDetailsView: React.FC<TeamDetailsViewProps> = ({
  teamId,
  onBack,
}) => {
  const team = getPublicTeamById(teamId);
  const { overallStandings, matches: groupAndKnockoutMatches, bracketMatches } = useTournamentData();
  // Every stage, including published finals matches
  const matches = useMemo(
    () => [
      ...groupAndKnockoutMatches,
      ...(Object.values(bracketMatches) as BracketMatch[]).filter((m) => m.isPublished === true).map(bracketToMatch),
    ],
    [groupAndKnockoutMatches, bracketMatches]
  );

  // Performance calculations
  const stats = useMemo(() => {
    if (!team) {
      return {
        played: 0,
        wins: 0,
        losses: 0,
        kills: 0,
        points: 0,
        rank: '-',
        winRate: 0,
        teamMatches: [],
        standingRow: null,
      };
    }

    // 1. Overall standings entry
    const standingRow = overallStandings.find(
      (s) =>
        s.teamId === teamId ||
        s.teamName.toLowerCase() === team.name.toLowerCase() ||
        (team.tag && s.teamTag.toLowerCase() === team.tag.toLowerCase())
    );

    // 2. Matches involving this team
    const teamMatches = matches.filter(
      (m) =>
        m.teamA?.id === teamId ||
        m.teamB?.id === teamId ||
        m.teamA?.name?.toLowerCase() === team.name.toLowerCase() ||
        m.teamB?.name?.toLowerCase() === team.name.toLowerCase()
    );

    const completed = teamMatches.filter(
      (m) => m.status === 'COMPLETED' || m.status === 'WALKOVER'
    );

    let calculatedWins = 0;
    let calculatedLosses = 0;
    let calculatedKills = 0;

    completed.forEach((m) => {
      const isTeamA =
        m.teamA?.id === teamId ||
        m.teamA?.name?.toLowerCase() === team.name.toLowerCase();
      const scoreOur = isTeamA ? m.seriesScoreA : m.seriesScoreB;
      const scoreOpp = isTeamA ? m.seriesScoreB : m.seriesScoreA;
      const killsOur = isTeamA ? (m.totalKillsA || 0) : (m.totalKillsB || 0);

      calculatedKills += killsOur;
      if (m.winnerId) {
        if (m.winnerId === (isTeamA ? m.teamA?.id : m.teamB?.id)) {
          calculatedWins++;
        } else {
          calculatedLosses++;
        }
      } else if (scoreOur > scoreOpp) {
        calculatedWins++;
      } else if (scoreOpp > scoreOur) {
        calculatedLosses++;
      }
    });

    const played = Math.max(standingRow?.matchesPlayed ?? 0, standingRow?.played ?? 0, completed.length);
    const wins = Math.max(standingRow?.wins ?? 0, calculatedWins);
    const losses = standingRow?.losses ?? calculatedLosses;
    const kills = Math.max(standingRow?.totalKills ?? 0, calculatedKills);
    const points = standingRow?.points ?? (wins * 3);
    const rank = standingRow?.rank ? `#${standingRow.rank}` : '-';
    const winRate = played > 0 ? Math.round((wins / played) * 100) : 0;

    return {
      played,
      wins,
      losses,
      kills,
      points,
      rank,
      winRate,
      teamMatches,
      standingRow,
    };
  }, [teamId, team, overallStandings, matches]);

  if (!team) {
    return (
      <div className="w-full py-16 min-h-[60vh] flex flex-col items-center justify-center">
        <PageContainer>
          <div className="max-w-md mx-auto text-center p-8 rounded-2xl bg-[#0D0D0D] border border-white/10 shadow-2xl">
            <Users className="w-12 h-12 text-[#71717A] mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">Team Not Found</h2>
            <p className="text-xs text-[#A1A1AA] mb-6">
              The requested team could not be found or has not been approved yet.
            </p>
            <button
              onClick={onBack}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C1121F] hover:bg-[#E63946] text-white text-xs font-bold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to Teams Directory
            </button>
          </div>
        </PageContainer>
      </div>
    );
  }

  const starters = team.players.filter((p) => !p.isSubstitute);
  // Cards show when the admin hasn't hidden them and at least one player uploaded a photo
  const showPlayerCards = team.showPlayerCards !== false && team.players.some((p) => !!p.photoUrl);
  const substitutes = team.players.filter((p) => p.isSubstitute);

  return (
    <div className="w-full py-10 min-h-screen">
      <PageContainer>
        {/* Back navigation */}
        <div className="mb-6">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#141414] hover:bg-white/[0.08] border border-white/10 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#E63946]" />
            <span>Back to Teams Directory</span>
          </button>
        </div>

        {/* Team Banner / Header */}
        <div className="relative bg-[#080808] border border-white/[0.08] p-6 sm:p-10 mb-8 overflow-hidden isolate">
          <div aria-hidden="true" className="absolute inset-0 bg-tech-grid opacity-50 -z-10" />
          <div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 w-[55%] -z-10 bg-gradient-to-br from-[#E11D2E] via-[#9B0F1B] to-[#2A0306] opacity-90"
            style={{ clipPath: 'polygon(40% 0, 100% 0, 100% 100%, 0 100%)' }}
          />
          <img
            src="/assets/brand/wow-mark.png"
            alt=""
            aria-hidden="true"
            className="absolute right-[5%] top-1/2 -translate-y-1/2 h-[140%] w-auto opacity-25 -z-10 pointer-events-none"
          />

          <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
            {/* Team Logo */}
            <div className="w-28 h-28 sm:w-36 sm:h-36 bg-[#0A0A0A] border border-white/15 p-1.5 flex items-center justify-center overflow-hidden shadow-[0_20px_40px_rgba(0,0,0,0.8)] flex-shrink-0" style={{ clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%)' }}>
              {team.logoUrl ? (
                <img
                  src={team.logoUrl}
                  alt={team.name}
                  className="w-full h-full object-cover rounded-xl"
                />
              ) : (
                <span className="font-impact text-5xl text-white">
                  {team.name.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>

            {/* Title & Badges */}
            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[2px] bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-400 uppercase tracking-widest font-mono">
                  <ShieldCheck className="w-3 h-3" />
                  Verified Squad
                </span>
                {team.group && (
                  <span className="px-2.5 py-0.5 rounded-[2px] bg-[#C1121F]/20 border border-[#C1121F]/40 text-[10px] font-bold text-[#E63946] uppercase font-mono">
                    Group {team.group}
                  </span>
                )}
                {(stats.standingRow?.finalPlace === 1 || stats.standingRow?.isTopSeed) && (
                  <span className="px-2.5 py-0.5 rounded-[2px] bg-amber-500/20 border border-amber-500/40 text-[10px] font-black text-amber-300 uppercase font-mono flex items-center gap-1">
                    <Trophy className="w-3 h-3 text-amber-400" />
                    {stats.standingRow.finalPlace === 1 ? 'Champion' : 'Top Seed'}
                  </span>
                )}
              </div>

              <h1 className="font-impact text-5xl sm:text-7xl uppercase text-white leading-[0.9] drop-shadow-[0_8px_30px_rgba(0,0,0,0.7)]">
                {team.name}
              </h1>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-1.5 text-xs text-[#A1A1AA]">
                {team.clanName && (
                  <span className="font-mono">
                    Clan: <strong className="text-white">[{team.clanName}]</strong>
                  </span>
                )}
                <span className="font-mono">
                  Tag: <strong className="text-[#E63946]">{team.tag}</strong>
                </span>
                <span>•</span>
                <span>
                  Official Tournament Standing:{' '}
                  <strong className="text-amber-400 font-mono font-bold">{stats.rank}</strong>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* PLAYER ROSTER: swipeable photo cards, or a simple list when the admin hides them / no photos */}
        <section className="mb-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <p className="flex items-center gap-3 font-tech text-[11px] font-bold uppercase tracking-[0.28em] text-[#E63946]">
                The roster <span className="h-px w-12 bg-[#E63946]" />
              </p>
              <h2 className="mt-2 font-impact text-4xl sm:text-5xl uppercase text-white leading-none">Meet the squad</h2>
            </div>
            <p className="font-tech text-xs uppercase tracking-[0.18em] text-[#71717A]">
              {starters.length} starters · {substitutes.length} substitutes
            </p>
          </div>

          {showPlayerCards ? (
            <div className="relative overflow-hidden border border-white/[0.08] bg-[radial-gradient(ellipse_at_50%_40%,#3A0509_0%,#140204_55%,#070707_100%)] py-8 sm:py-10 isolate">
              <div aria-hidden="true" className="absolute inset-0 bg-tech-grid opacity-40 -z-10" />
              <img
                src="/assets/brand/wow-mark.png"
                alt=""
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[115%] w-auto opacity-[0.06] -z-10 pointer-events-none"
              />
              <div className="absolute top-4 left-5 hidden sm:block font-tech text-[10px] font-bold uppercase tracking-[0.24em] text-white/40 leading-relaxed">
                {team.name}
                <br />
                Official roster
              </div>
              <div className="absolute top-4 right-5 hidden sm:block font-impact text-2xl uppercase tracking-[0.3em] text-white/80">
                {team.tag}
              </div>
              <PlayerCardCarousel
                teamName={team.name}
                players={[...starters, ...substitutes].map((p, i) => ({
                  ign: p.ign,
                  lane: p.isSubstitute ? 'Substitute' : String(p.lane || 'Player'),
                  photoUrl: p.photoUrl,
                  isCaptain: !p.isSubstitute && i === 0,
                  isSubstitute: p.isSubstitute,
                }))}
              />
            </div>
          ) : (
            <div className="space-y-8">
              {/* Main 5 Starters */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Gamepad2 className="w-5 h-5 text-[#E63946]" />
                  <h3 className="font-tech text-[13px] font-bold uppercase tracking-[0.18em] text-white">
                    Starting Lineup (5 Players)
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {starters.map((player, idx) => (
                    <div
                      key={idx}
                      className="bg-[#0A0A0A] border border-white/[0.08] border-l-2 border-l-[#E11D2E] hover:border-white/20 hover:border-l-[#E11D2E] p-4 transition-all duration-200 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#141414] border border-white/10 flex items-center justify-center text-white font-impact text-lg">
                          {idx === 0 ? 'C' : idx + 1}
                        </div>
                        <div>
                          <div className="font-tech text-sm font-bold uppercase tracking-wide text-white flex items-center gap-1.5">
                            <span>{player.ign}</span>
                            {idx === 0 && (
                              <span className="px-1.5 py-0.2 rounded bg-[#C1121F]/20 text-[#E63946] text-[9px] font-bold font-mono">
                                CAPTAIN
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#71717A] mt-0.5">
                            {idx === 0 ? 'Team Captain' : 'Main Starter'}
                          </div>
                        </div>
                      </div>

                      <div>
                        <LaneIcon lane={player.lane} size="sm" showLabel />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Substitutes */}
              {substitutes.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <Users className="w-4 h-4 text-[#71717A]" />
                    <h3 className="text-base font-display font-bold uppercase tracking-wider text-[#A1A1AA]">
                      Substitutes ({substitutes.length})
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {substitutes.map((player, idx) => (
                      <div
                        key={`sub-${idx}`}
                        className="rounded-xl bg-[#090909] border border-white/[0.05] p-4 flex items-center justify-between opacity-85"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-[#141414] border border-white/10 flex items-center justify-center text-[#71717A] font-mono text-xs font-bold">
                            SUB
                          </div>
                          <div>
                            <div className="text-sm font-bold text-[#D4D4D8] font-display tracking-tight">
                              {player.ign}
                            </div>
                            <div className="text-[11px] text-[#71717A] mt-0.5">
                              Official Substitute
                            </div>
                          </div>
                        </div>

                        <div>
                          <LaneIcon lane={player.lane} size="sm" showLabel />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

          )}
        </section>

        {/* PERFORMANCE STATISTICS CARDS */}
        <div className="mb-10 space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#E63946]" />
            <h2 className="text-xs font-bold font-display uppercase tracking-widest text-[#A1A1AA]">
              Tournament Performance & Match Records
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* Matches Played */}
            <div className="p-4 rounded-xl bg-[#0D0D0D] border border-white/[0.08] flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#71717A] flex items-center gap-1">
                <Swords className="w-3 h-3 text-[#E63946]" />
                Matches Played
              </span>
              <span className="font-impact text-4xl sm:text-5xl leading-none text-white mt-3">
                {stats.played}
              </span>
              <span className="text-[10px] text-[#A1A1AA] mt-1">Official Fixtures</span>
            </div>

            {/* Wins */}
            <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                Victories
              </span>
              <span className="font-impact text-4xl sm:text-5xl leading-none text-emerald-400 mt-3">
                {stats.wins}
              </span>
              <span className="text-[10px] text-emerald-400/70 mt-1">Series Won</span>
            </div>

            {/* Losses */}
            <div className="p-4 rounded-xl bg-red-950/20 border border-red-500/30 flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-400 flex items-center gap-1">
                <XCircle className="w-3 h-3 text-red-400" />
                Defeats
              </span>
              <span className="font-impact text-4xl sm:text-5xl leading-none text-red-400 mt-3">
                {stats.losses}
              </span>
              <span className="text-[10px] text-red-400/70 mt-1">Series Lost</span>
            </div>

            {/* Win Rate */}
            <div className="p-4 rounded-xl bg-[#0D0D0D] border border-white/[0.08] flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#71717A] flex items-center gap-1">
                <Percent className="w-3 h-3 text-amber-400" />
                Win Rate
              </span>
              <span className="font-impact text-4xl sm:text-5xl leading-none text-amber-400 mt-3">
                {stats.winRate}%
              </span>
              <span className="text-[10px] text-[#A1A1AA] mt-1">Overall Efficiency</span>
            </div>

            {/* Total Kills */}
            <div className="p-4 rounded-xl bg-[#0D0D0D] border border-white/[0.08] flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#71717A] flex items-center gap-1">
                <Flame className="w-3 h-3 text-[#E63946]" />
                Total Kills
              </span>
              <span className="font-impact text-4xl sm:text-5xl leading-none text-[#E63946] mt-3">
                {stats.kills}
              </span>
              <span className="text-[10px] text-[#A1A1AA] mt-1">Aggression Score</span>
            </div>

            {/* Points */}
            <div className="p-4 rounded-xl bg-gradient-to-b from-[#180A0D] to-[#0D0D0D] border border-[#E63946]/40 flex flex-col justify-between shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#E63946] flex items-center gap-1">
                <Award className="w-3 h-3 text-[#E63946]" />
                Tournament PTS
              </span>
              <span className="font-impact text-4xl sm:text-5xl leading-none text-white mt-3">
                {stats.points}
              </span>
              <span className="text-[10px] text-[#A1A1AA] mt-1">Leaderboard Points</span>
            </div>
          </div>
        </div>

        {/* MATCH FIXTURES & HISTORY */}
        <div className="mb-10 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-[#E63946]" />
              <h2 className="text-xs font-bold font-display uppercase tracking-widest text-[#A1A1AA]">
                Match History & Scheduled Fixtures ({stats.teamMatches.length})
              </h2>
            </div>
          </div>

          {stats.teamMatches.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-[#0D0D0D] border border-white/[0.06] text-xs text-[#71717A]">
              No tournament matches scheduled for this squad yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {stats.teamMatches.map((m) => {
                const isTeamA =
                  m.teamA?.id === teamId ||
                  m.teamA?.name?.toLowerCase() === team.name.toLowerCase();
                const opponent = isTeamA ? m.teamB : m.teamA;
                const ourScore = isTeamA ? m.seriesScoreA : m.seriesScoreB;
                const oppScore = isTeamA ? m.seriesScoreB : m.seriesScoreA;
                const isFinished = m.status === 'COMPLETED' || m.status === 'WALKOVER';
                const won =
                  isFinished &&
                  (m.winnerId
                    ? m.winnerId === (isTeamA ? m.teamA?.id : m.teamB?.id)
                    : ourScore > oppScore);

                return (
                  <div
                    key={`m-${m.id}`}
                    className={cn(
                      'p-4 rounded-xl border flex flex-col justify-between gap-3 bg-[#0B0B0B]',
                      won
                        ? 'border-emerald-500/30 bg-emerald-950/10'
                        : isFinished
                        ? 'border-red-500/20 bg-red-950/10'
                        : 'border-white/[0.08]'
                    )}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-bold text-[#E63946] uppercase">
                        {m.formattedMatchNumber || `Match ${m.matchNumber}`}
                      </span>
                      <span className="text-[#71717A] uppercase text-[10px]">
                        {m.format || 'BO3'} • {m.stageLabel || m.stage}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 py-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs text-[#71717A] uppercase font-bold">VS</span>
                        <div className="min-w-0">
                          <span className="font-bold text-white text-xs block truncate">
                            {opponent?.name || 'TBD'}
                          </span>
                          <span className="text-[10px] text-[#71717A] font-mono">
                            [{opponent?.tag || 'TBD'}]
                          </span>
                        </div>
                      </div>

                      {isFinished ? (
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded text-[10px] font-black uppercase font-mono',
                              won
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                                : 'bg-red-500/20 text-red-400 border border-red-500/40'
                            )}
                          >
                            {won ? 'WON' : 'LOST'}
                          </span>
                          <span className="font-display font-black text-sm text-white">
                            {ourScore} : {oppScore}
                          </span>
                        </div>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-white/[0.05] border border-white/10 text-[10px] font-bold text-amber-300 font-mono uppercase">
                          UPCOMING
                        </span>
                      )}
                    </div>

                    <div className="pt-2 border-t border-white/[0.04] flex items-center justify-between text-[10px] text-[#71717A]">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#E63946]" />
                        <span>{m.displayDate || m.date}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#71717A]" />
                        <span>{m.time} GMT+5:30</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </PageContainer>
    </div>
  );
};
