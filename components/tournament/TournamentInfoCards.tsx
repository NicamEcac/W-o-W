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
      label: 'SERIES FORMAT',
      value: config.groupFormat,
      subtext: 'Competitive draft mode',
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
      value: `${config.substitutesPerTeam} Substitutes`,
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
            className="group relative flex flex-col justify-between p-4 sm:p-5 rounded-xl bg-[#0B0B0B] border border-white/[0.07] hover:border-[#C1121F]/50 transition-all duration-200 hover:-translate-y-0.5"
          >
            {/* Top icon and label */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#A1A1AA]">
                {card.label}
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#121212] border border-white/[0.06] flex items-center justify-center text-[#E63946] group-hover:bg-[#C1121F]/10 group-hover:border-[#C1121F]/30 transition-colors">
                <Icon className="w-4 h-4" />
              </div>
            </div>

            {/* Value & subtext */}
            <div>
              <h4 className="text-base sm:text-lg font-bold font-display text-white tracking-wide leading-snug group-hover:text-white transition-colors">
                {card.value}
              </h4>
              <p className="mt-1 text-[11px] text-[#A1A1AA] leading-normal line-clamp-2">
                {card.subtext}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
