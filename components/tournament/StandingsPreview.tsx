import React from 'react';
import { Trophy, ChevronRight, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PREVIEW_STANDINGS, PreviewStanding } from '@/lib/tournament';
import { SecondaryButton } from '@/components/ui/SecondaryButton';

export interface StandingsPreviewProps {
  standings?: PreviewStanding[];
  onViewAllStandings?: () => void;
  className?: string;
}

export const StandingsPreview: React.FC<StandingsPreviewProps> = ({
  standings = PREVIEW_STANDINGS,
  onViewAllStandings,
  className,
}) => {
  return (
    <div id="standings-preview" className={cn('w-full flex flex-col gap-4', className)}>
      {/* Table Container */}
      <div className="w-full rounded-xl bg-[#0B0B0B] border border-white/[0.08] overflow-hidden shadow-[0_4px_25px_rgba(0,0,0,0.5)]">
        {/* Table Top Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 sm:p-5 border-b border-white/[0.06] bg-[#0E0E0E] gap-2">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-4 h-4 text-[#E63946]" />
            <h4 className="text-sm font-bold font-display uppercase tracking-wide text-white">
              GROUP A STANDINGS PREVIEW
            </h4>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#C1121F]/20 text-[#E63946] border border-[#C1121F]/30">
              TOP 2 ADVANCE TO PLAYOFFS
            </span>
          </div>
        </div>

        {/* Live sync disclaimer bar */}
        <div className="px-4 py-2 bg-[#120708] border-b border-[#C1121F]/20 flex items-center gap-2 text-xs text-[#E63946]">
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span className="text-[11px] leading-tight text-[#E63946]/90">
            Preview Dataset. Live scores and standings will synchronize directly from official Google Sheets scorecards during matches.
          </span>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[520px]">
            <thead>
              <tr className="border-b border-white/[0.06] bg-[#080808] text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider">
                <th className="py-3 px-4 w-16 text-center">Rank</th>
                <th className="py-3 px-4">Team</th>
                <th className="py-3 px-4 text-center w-20">Played</th>
                <th className="py-3 px-4 text-center w-20">Wins</th>
                <th className="py-3 px-4 text-center w-20">Losses</th>
                <th className="py-3 px-4 text-center w-20 text-white">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] text-xs">
              {standings.map((item) => {
                const isAdvancing = item.rank <= 2;

                return (
                  <tr
                    key={item.rank}
                    className="hover:bg-white/[0.02] transition-colors group"
                  >
                    {/* Rank */}
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={cn(
                          'inline-flex items-center justify-center w-6 h-6 rounded font-display font-black text-xs',
                          isAdvancing
                            ? 'bg-[#C1121F]/20 text-[#E63946] border border-[#E63946]/30'
                            : 'bg-[#121212] text-[#A1A1AA]'
                        )}
                      >
                        {item.rank}
                      </span>
                    </td>

                    {/* Team */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#141414] border border-white/10 flex items-center justify-center font-display font-bold text-[10px] text-white">
                          {item.team.initials}
                        </div>
                        <div>
                          <span className="font-bold text-white text-sm group-hover:text-[#E63946] transition-colors">
                            {item.team.name}
                          </span>
                          <span className="ml-2 text-[10px] font-mono text-[#A1A1AA] uppercase">
                            [{item.team.tag}]
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Played */}
                    <td className="py-3.5 px-4 text-center text-[#A1A1AA] font-mono">
                      {item.played}
                    </td>

                    {/* Wins */}
                    <td className="py-3.5 px-4 text-center font-bold text-white font-mono">
                      {item.wins}
                    </td>

                    {/* Losses */}
                    <td className="py-3.5 px-4 text-center text-[#A1A1AA] font-mono">
                      {item.losses}
                    </td>

                    {/* Points */}
                    <td className="py-3.5 px-4 text-center font-black text-white font-display text-sm">
                      <span className="px-2 py-0.5 rounded bg-white/[0.04]">
                        {item.points}
                      </span>
                    </td>
                  </tr>
                );
              })}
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
            VIEW COMPLETE GROUP STANDINGS
          </SecondaryButton>
        </div>
      )}
    </div>
  );
};
