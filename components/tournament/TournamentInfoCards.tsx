import React from 'react';
import { Users, Layers, Swords, Trophy, Shield, UserPlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TOURNAMENT_CONFIG, TournamentFormatConfig } from '@/lib/tournament';

export interface TournamentInfoCardsProps {
  config?: TournamentFormatConfig;
  className?: string;
}

export const TournamentInfoCards: React.FC<TournamentInfoCardsProps> = ({
  config = TOURNAMENT_CONFIG.formatConfig,
  className,
}) => {
  const cards = [
    {
      id: 'info-teams',
      label: 'TEAMS',
      value: `${config.teamsCount} Teams`,
      subtext: 'Verified competitive squads',
      icon: Users,
    },
    {
      id: 'info-groups',
      label: 'GROUP STAGE',
      value: `${config.groupsCount} Groups`,
      subtext: '4 squads per group round-robin',
      icon: Layers,
    },
    {
      id: 'info-series',
      label: 'GROUP MATCHES',
      value: config.groupFormat,
      subtext: 'BO3 from the knockouts, BO5 final',
      icon: Swords,
    },
    {
      id: 'info-playoffs',
      label: 'PLAYOFF SYSTEM',
      value: config.playoffFormat,
      subtext: 'Upper & Lower bracket paths',
      icon: Trophy,
    },
    {
      id: 'info-main-players',
      label: 'ROSTER SQUAD',
      value: `${config.mainPlayersPerTeam} Main Players`,
      subtext: 'Designated starting lineup',
      icon: Shield,
    },
    {
      id: 'info-substitutes',
      label: 'RESERVES',
      value: `Up to ${config.substitutesPerTeam} Substitutes`,
      subtext: 'Official backup players',
      icon: UserPlus,
    },
  ];

  return (
    <div
      id="tournament-info-cards-grid"
      className={cn('grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4', className)}
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            id={card.id}
            className="group relative overflow-hidden flex flex-col justify-between p-4 sm:p-5 min-h-[150px] bg-[#0A0A0A] border border-white/[0.07] border-t-2 border-t-white/10 hover:border-t-[#E11D2E] hover:bg-[#100607] transition-all duration-200"
          >
            {/* Top icon and label */}
            <div className="flex items-center justify-between mb-3">
              <span className="font-tech text-[10px] font-bold tracking-[0.24em] uppercase text-[#E63946]">
                {card.label}
              </span>
              <div className="w-8 h-8 border border-white/10 flex items-center justify-center text-white/60 group-hover:text-white group-hover:bg-[#E11D2E] group-hover:border-[#E11D2E] transition-colors">
                <Icon className="w-4 h-4" />
              </div>
            </div>

            {/* Value & subtext */}
            <div>
              <h4 className="font-impact text-2xl sm:text-[1.7rem] uppercase text-white leading-[0.95]">
                {card.value}
              </h4>
              <p className="mt-2 font-tech text-[11px] text-[#8A8A93] tracking-wide leading-normal line-clamp-2">
                {card.subtext}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
