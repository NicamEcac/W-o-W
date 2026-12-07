/**
 * Homepage matches section: a scoreboard for the live match or latest result,
 * then the recent results and the next matches.
 */
import React from 'react';
import { Calendar, ChevronRight, Clock, Crown, Swords } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TournamentMatch } from '@/types';
import { MatchFeed, isFinished } from '@/lib/tournament/progress';
import { SecondaryButton } from '@/components/ui/SecondaryButton';

export interface UpcomingMatchesPreviewProps {
  feed: MatchFeed;
  onViewAllMatches?: () => void;
  className?: string;
}

const LIST_SIZE = 4;

function winnerOf(m: TournamentMatch): 'A' | 'B' | null {
  if (!isFinished(m)) return null;
  const id = m.winnerId || m.walkoverWinnerId;
  if (id && id === m.teamA.id) return 'A';
  if (id && id === m.teamB.id) return 'B';
  if (m.seriesScoreA === m.seriesScoreB) return null;
  return m.seriesScoreA > m.seriesScoreB ? 'A' : 'B';
}

const matchLabel = (m: TournamentMatch) => m.formattedMatchNumber || `MATCH ${String(m.matchNumber).padStart(2, '0')}`;
const matchDate = (m: TournamentMatch) => m.displayDate || m.date || 'TBD';

const Logo: React.FC<{ team: TournamentMatch['teamA']; won?: boolean; size: string; text: string }> = ({ team, won, size, text }) => (
  <div
    className={cn(
      'shrink-0 overflow-hidden border bg-gradient-to-br from-[#1A1A1C] to-[#0A0A0A] flex items-center justify-center',
      won ? 'border-[#E63946]' : 'border-white/10',
      size
    )}
    style={{ clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)' }}
  >
    {team.logoUrl ? (
      <img src={team.logoUrl} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
    ) : (
      <span className={cn('font-impact text-white/85 uppercase', text)}>{(team.initials || team.tag || '').slice(0, 3)}</span>
    )}
  </div>
);

/** Big scoreboard for one match. */
const Scoreboard: React.FC<{ match: TournamentMatch; heading: string }> = ({ match, heading }) => {
  const live = match.status === 'LIVE';
  const finished = isFinished(match);
  const winner = winnerOf(match);
  const walkover = match.status === 'WALKOVER' || match.isWalkover;
  const games = walkover ? [] : (match.games || []).filter((g) => g.winnerId || g.scoreA || g.scoreB);

  const side = (key: 'A' | 'B') => {
    const team = key === 'A' ? match.teamA : match.teamB;
    const won = winner === key;
    const lost = winner !== null && !won;
    return (
      <div className={cn('min-w-0 flex flex-col items-center text-center gap-3 sm:gap-4', lost && 'opacity-55')}>
        <Logo team={team} won={won} size="w-16 h-16 sm:w-24 sm:h-24" text="text-2xl sm:text-4xl" />
        <h4 className="w-full font-impact text-xl sm:text-3xl uppercase leading-[0.95] text-white line-clamp-3 break-words">{team.name}</h4>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1 font-tech text-[10px] font-bold uppercase tracking-[0.22em] clip-slant-sm',
            won ? 'bg-[#E11D2E] text-white' : 'invisible'
          )}
        >
          <Crown className="w-3 h-3" /> Winner
        </span>
      </div>
    );
  };

  return (
    <div
      id="featured-match"
      className={cn(
        'relative overflow-hidden isolate bg-[#0A0A0A] border',
        live ? 'border-[#E11D2E] shadow-[0_0_40px_-8px_rgba(225,29,46,0.6)]' : 'border-white/[0.09]'
      )}
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-tech-grid opacity-40" />
      {(winner || live) && (
        <div
          aria-hidden="true"
          className={cn(
            'absolute inset-y-0 w-1/2 -z-10 from-[#E11D2E]/30 to-transparent',
            winner === 'B' ? 'right-0 bg-gradient-to-l' : 'left-0 bg-gradient-to-r'
          )}
        />
      )}

      <div className="flex items-stretch justify-between bg-black/50 border-b border-white/[0.07]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 sm:px-6 py-3 min-w-0">
          <span className="font-impact text-lg uppercase text-white leading-none">{heading}</span>
          <span className="font-tech text-[10px] font-bold uppercase tracking-[0.2em] text-[#E63946]">
            {matchLabel(match)} · {match.format}
          </span>
          <span className="font-tech text-[10px] font-bold uppercase tracking-[0.16em] text-[#71717A]">{match.stageLabel}</span>
        </div>
        <span
          className={cn(
            'shrink-0 inline-flex items-center gap-1.5 pl-6 pr-4 sm:pr-5 font-tech text-[10px] font-bold uppercase tracking-[0.22em] clip-slant-l',
            live ? 'bg-[#E11D2E] text-white' : finished ? 'bg-white text-black' : 'bg-white/10 text-white'
          )}
        >
          {live && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
          {live ? 'Live' : walkover ? 'Walkover' : finished ? 'Final' : match.status === 'POSTPONED' ? 'Postponed' : 'Next'}
        </span>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-8 px-4 sm:px-10 pt-8 pb-6">
        {side('A')}
        {finished || live ? (
          <div className="flex items-center gap-2.5 sm:gap-5 font-impact text-6xl sm:text-8xl leading-none tabular-nums">
            <span className={winner === 'B' ? 'text-[#52525B]' : 'text-white'}>{match.seriesScoreA}</span>
            <span aria-hidden="true" className="w-3 sm:w-6 h-[3px] bg-[#E11D2E]" />
            <span className={winner === 'A' ? 'text-[#52525B]' : 'text-white'}>{match.seriesScoreB}</span>
          </div>
        ) : (
          <span className="font-impact text-3xl sm:text-5xl leading-none text-white bg-[#E11D2E] px-5 py-3 clip-slant-sm">VS</span>
        )}
        {side('B')}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 px-4 sm:px-6 py-3.5 border-t border-white/[0.07] bg-black/40 font-tech text-[11px] uppercase tracking-[0.12em] text-[#A1A1AA]">
        {games.map((g) => (
          <span key={g.gameNumber} className="flex items-center gap-2">
            Game {g.gameNumber} kills
            <strong className="text-white tabular-nums">
              {g.scoreA}–{g.scoreB}
            </strong>
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#E63946]" /> {matchDate(match)}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-[#E63946]" /> {match.time || 'TBD'}
        </span>
      </div>
    </div>
  );
};

/** One compact match: teams stacked, with the score or the start time on the right. */
const MatchRow: React.FC<{ match: TournamentMatch }> = ({ match }) => {
  const finished = isFinished(match);
  const live = match.status === 'LIVE';
  const winner = winnerOf(match);
  const walkover = match.status === 'WALKOVER' || match.isWalkover;

  const team = (key: 'A' | 'B') => {
    const t = key === 'A' ? match.teamA : match.teamB;
    const won = winner === key;
    const lost = winner !== null && !won;
    return (
      <div className="flex items-center gap-3 min-w-0">
        <Logo team={t} won={won} size="w-8 h-8" text="text-xs" />
        <span className={cn('flex-1 min-w-0 truncate font-tech text-sm font-bold uppercase tracking-wide', lost ? 'text-[#71717A]' : 'text-white')}>
          {t.name}
        </span>
        {won && <Crown aria-label="Winner" className="w-3.5 h-3.5 shrink-0 text-[#E63946]" />}
        {(finished || live) && (
          <span className={cn('w-7 text-right font-impact text-2xl leading-none tabular-nums', lost ? 'text-[#52525B]' : 'text-white')}>
            {key === 'A' ? match.seriesScoreA : match.seriesScoreB}
          </span>
        )}
      </div>
    );
  };

  return (
    <li className={cn('bg-[#0A0A0A] border border-l-2', live ? 'border-[#E11D2E]' : finished ? 'border-white/[0.08] border-l-[#E11D2E]' : 'border-white/[0.08] border-l-white/25')}>
      <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-white/[0.06] bg-black/40 font-tech text-[10px] font-bold uppercase tracking-[0.16em]">
        <span className="truncate text-[#A1A1AA]">
          <span className="text-white">{matchLabel(match)}</span> · {match.stageLabel}
        </span>
        <span className={cn('shrink-0', live || walkover ? 'text-[#E63946]' : 'text-[#71717A]')}>
          {live ? 'Live' : walkover ? 'Walkover' : match.status === 'POSTPONED' ? 'Postponed' : match.format}
        </span>
      </div>
      <div className="flex items-center gap-4 px-4 py-3">
        <div className="flex-1 min-w-0 space-y-2">
          {team('A')}
          {team('B')}
        </div>
        {!finished && !live && (
          <div className="shrink-0 pl-4 border-l border-white/[0.08] text-right">
            <span className="block font-impact text-2xl leading-none text-white">{match.time || 'TBD'}</span>
            <span className="block mt-1 font-tech text-[10px] font-bold uppercase tracking-[0.12em] text-[#A1A1AA]">{matchDate(match)}</span>
          </div>
        )}
      </div>
    </li>
  );
};

const MatchList: React.FC<{ title: string; matches: TournamentMatch[] }> = ({ title, matches }) => (
  <div className="min-w-0">
    <div className="flex items-center gap-3 mb-4">
      <h3 className="font-impact text-2xl sm:text-3xl uppercase leading-none text-white">{title}</h3>
      <span className="h-px flex-1 bg-gradient-to-r from-[#E11D2E] to-transparent" />
    </div>
    <ul className="space-y-3">
      {matches.map((m) => (
        <MatchRow key={m.id} match={m} />
      ))}
    </ul>
  </div>
);

export const UpcomingMatchesPreview: React.FC<UpcomingMatchesPreviewProps> = ({ feed, onViewAllMatches, className }) => {
  const featured = feed.live[0] || feed.results[0] || feed.upcoming[0];

  if (!featured) {
    return (
      <div
        id="upcoming-matches-preview"
        className={cn('w-full p-8 bg-[#0B0B0B] border border-white/[0.08] text-center flex flex-col items-center gap-3', className)}
      >
        <Swords className="w-8 h-8 text-[#E63946]" />
        <h4 className="font-impact text-2xl text-white uppercase">Schedule coming soon</h4>
        <p className="text-xs text-[#A1A1AA] max-w-md">Matches appear here as soon as they are published.</p>
      </div>
    );
  }

  const heading = featured.status === 'LIVE' ? 'Live now' : isFinished(featured) ? 'Latest result' : 'Next match';
  const rest = (list: TournamentMatch[]) => list.filter((m) => m.id !== featured.id).slice(0, LIST_SIZE);
  const results = rest(feed.results);
  const upcoming = rest([...feed.live, ...feed.upcoming]);

  return (
    <div id="upcoming-matches-preview" className={cn('w-full flex flex-col gap-8', className)}>
      <Scoreboard match={featured} heading={heading} />

      {(results.length > 0 || upcoming.length > 0) && (
        <div className={cn('grid gap-8', results.length > 0 && upcoming.length > 0 && 'lg:grid-cols-2')}>
          {results.length > 0 && <MatchList title="Recent results" matches={results} />}
          {upcoming.length > 0 && <MatchList title="Up next" matches={upcoming} />}
        </div>
      )}

      {onViewAllMatches && (
        <div className="flex justify-end">
          <SecondaryButton size="sm" onClick={onViewAllMatches} rightIcon={<ChevronRight className="w-3.5 h-3.5" />}>
            VIEW ALL MATCHES
          </SecondaryButton>
        </div>
      )}
    </div>
  );
};
