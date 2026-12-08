import React from 'react';
import { Trophy, ChevronRight, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTournamentData } from '@/lib/tournament/store';
import { SecondaryButton } from '@/components/ui/SecondaryButton';

export interface StandingsPreviewProps {
  onViewAllStandings?: () => void;
  className?: string;
}

export const StandingsPreview: React.FC<StandingsPreviewProps> = ({
  onViewAllStandings,
  className,
}) => {
  const { overallStandings } = useTournamentData();
  const topTeams = overallStandings.slice(0, 4);

  return (
    <div id="standings-preview" className={cn('w-full flex flex-col gap-4', className)}>
      {/* Table Container */}
      <div className="w-full rounded-2xl bg-[#0B0B0B] border border-white/[0.08] overflow-hidden shadow-[0_10px_35px_rgba(0,0,0,0.5)] flex flex-col">
        {/* Table Top Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 sm:p-5 border-b border-white/[0.06] bg-[#0E0E0E] gap-2">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-4 h-4 text-[#E63946]" />
            <div>
              <h4 className="text-sm sm:text-base font-bold font-display uppercase tracking-wide text-white">
                TOP 4 TEAMS
              </h4>
              <span className="text-[10px] text-[#A1A1AA] uppercase tracking-wider block">
                Overall Tournament Leaderboard
              </span>
            </div>
          </div>

        </div>

        {/* Responsive Table with smooth scroll */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead className="sticky top-0 z-10">
              <tr className="border-b border-white/[0.08] bg-[#0E0E0E] text-[10px] font-bold text-[#A1A1AA] uppercase tracking-wider">
                <th className="py-2.5 px-3 w-12 text-center">Rank</th>
                <th className="py-2.5 px-3">Team</th>
                <th className="py-2.5 px-3 text-center w-16">Group</th>
                <th className="py-2.5 px-3 text-center w-14">P</th>
                <th className="py-2.5 px-3 text-center w-14">W</th>
                <th className="py-2.5 px-3 text-center w-14">L</th>
                <th className="py-2.5 px-3 text-center w-16">Kills</th>
                <th className="py-2.5 px-3 text-center w-16 text-[#E63946]">PTS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] text-xs">
              {topTeams.length > 0 ? (
                topTeams.map((item, idx) => {
                  const rankNum = item.rank || idx + 1;
                  const isTop4 = rankNum <= 4;
                  // The final four stay fully visible after they are knocked out
                  const isEliminated = Boolean(item.isEliminated) && !item.finalPlace;

                  return (
                    <tr
                      key={`${item.teamId || item.teamTag || item.teamName}-${idx}`}
                      className={cn(
                        'transition-colors hover:bg-white/[0.03]',
                        isEliminated ? 'opacity-40 grayscale' : 'opacity-100',
                        isTop4 && !isEliminated ? 'bg-white/[0.01]' : ''
                      )}
                    >
                      {/* Rank */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={cn(
                            'inline-flex items-center justify-center w-6 h-6 rounded-md font-display font-black text-xs',
                            isTop4 && !isEliminated
                              ? 'bg-[#C1121F]/20 text-[#E63946] border border-[#E63946]/30 shadow-[0_0_8px_rgba(230,57,70,0.2)]'
                              : 'bg-[#141414] text-[#A1A1AA]'
                          )}
                        >
                          {rankNum}
                        </span>
                      </td>

                      {/* Team Name & Tag */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {item.logoUrl ? (
                            <img
                              src={item.logoUrl}
                              alt={item.teamName}
                              className="w-6 h-6 rounded-md object-contain border border-white/10 shrink-0"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-md bg-[#161616] border border-white/10 flex items-center justify-center font-display font-bold text-[9px] text-white shrink-0">
                              {item.initials || item.teamTag?.slice(0, 3) || 'SQD'}
                            </div>
                          )}
                          <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-white text-xs truncate">
                              {item.teamName}
                            </span>
                            {item.teamTag && (
                              <span className="text-[10px] font-mono text-[#A1A1AA] uppercase">
                                [{item.teamTag}]
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Group */}
                      <td className="py-3 px-3 text-center">
                        {item.group ? (
                          <span className="whitespace-nowrap px-2 py-0.5 rounded bg-white/[0.04] text-[10px] font-mono font-bold text-white border border-white/[0.08]">
                            Grp {item.group}
                          </span>
                        ) : (
                          <span className="text-[10px] text-[#71717A]">-</span>
                        )}
                      </td>

                      {/* Matches Played */}
                      <td className="py-3 px-3 text-center text-[#A1A1AA] font-mono text-[11px]">
                        {item.matchesPlayed}
                      </td>

                      {/* Wins */}
                      <td className="py-3 px-3 text-center font-bold text-emerald-400 font-mono text-[11px]">
                        {item.wins}
                      </td>

                      {/* Losses */}
                      <td className="py-3 px-3 text-center text-[#71717A] font-mono text-[11px]">
                        {item.losses}
                      </td>

                      {/* Total Kills */}
                      <td className="py-3 px-3 text-center text-[#D4D4D8] font-mono text-[11px]">
                        <span className="inline-flex items-center gap-1">
                          <Flame className="w-3 h-3 text-[#E63946] opacity-75" />
                          {item.totalKills}
                        </span>
                      </td>

                      {/* Points */}
                      <td className="py-3 px-3 text-center font-black text-white font-display text-xs">
                        <span className="whitespace-nowrap px-2 py-0.5 rounded bg-[#C1121F]/20 text-[#E63946] border border-[#E63946]/30">
                          {item.points} PTS
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-[#71717A]">
                    No tournament teams or standings data available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer Navigation */}
      {onViewAllStandings && (
        <div className="flex justify-end mt-1">
          <SecondaryButton
            size="sm"
            onClick={onViewAllStandings}
            rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
          >
            VIEW FULL STANDINGS
          </SecondaryButton>
        </div>
      )}
    </div>
  );
};
