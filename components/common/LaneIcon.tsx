import React from 'react';
import {
  Coins,
  Shield,
  Flame,
  Compass,
  Axe,
  RefreshCw,
  Users,
  Target,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { MLBBLaneRole } from '@/types';

export interface LaneIconProps {
  lane?: MLBBLaneRole | string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export function normalizeLane(lane?: string): MLBBLaneRole | 'Substitute' {
  if (!lane) return 'Substitute';
  const lower = lane.toLowerCase();
  if (lower.includes('gold')) return 'Gold Lane';
  if (lower.includes('exp')) return 'EXP Lane';
  if (lower.includes('mid')) return 'Mid Lane';
  if (lower.includes('roam')) return 'Roamer';
  if (lower.includes('jung')) return 'Jungler';
  return 'Substitute';
}

export const LANE_CONFIG: Record<
  string,
  {
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    textColor: string;
    bgColor: string;
    borderColor: string;
    glowColor: string;
  }
> = {
  'Gold Lane': {
    label: 'Gold Lane',
    shortLabel: 'GOLD',
    icon: Coins,
    textColor: 'text-amber-400',
    bgColor: 'bg-amber-500/15',
    borderColor: 'border-amber-500/40',
    glowColor: 'shadow-[0_0_10px_rgba(245,158,11,0.3)]',
  },
  'EXP Lane': {
    label: 'EXP Lane',
    shortLabel: 'EXP',
    icon: Shield,
    textColor: 'text-emerald-400',
    bgColor: 'bg-emerald-500/15',
    borderColor: 'border-emerald-500/40',
    glowColor: 'shadow-[0_0_10px_rgba(16,185,129,0.3)]',
  },
  'Mid Lane': {
    label: 'Mid Lane',
    shortLabel: 'MID',
    icon: Flame,
    textColor: 'text-purple-400',
    bgColor: 'bg-purple-500/15',
    borderColor: 'border-purple-500/40',
    glowColor: 'shadow-[0_0_10px_rgba(168,85,247,0.3)]',
  },
  Roamer: {
    label: 'Roamer',
    shortLabel: 'ROAM',
    icon: Compass,
    textColor: 'text-cyan-400',
    bgColor: 'bg-cyan-500/15',
    borderColor: 'border-cyan-500/40',
    glowColor: 'shadow-[0_0_10px_rgba(6,182,212,0.3)]',
  },
  Jungler: {
    label: 'Jungler',
    shortLabel: 'JUNGLE',
    icon: Axe,
    textColor: 'text-[#E63946]',
    bgColor: 'bg-[#C1121F]/15',
    borderColor: 'border-[#E63946]/40',
    glowColor: 'shadow-[0_0_10px_rgba(230,57,70,0.3)]',
  },
  Substitute: {
    label: 'Substitute',
    shortLabel: 'SUB',
    icon: Users,
    textColor: 'text-[#A1A1AA]',
    bgColor: 'bg-white/[0.05]',
    borderColor: 'border-white/10',
    glowColor: 'shadow-none',
  },
};

export const LaneIcon: React.FC<LaneIconProps> = ({
  lane,
  size = 'md',
  showLabel = false,
  className,
}) => {
  const norm = normalizeLane(lane);
  const cfg = LANE_CONFIG[norm] || LANE_CONFIG['Substitute'];
  const IconComponent = cfg.icon;

  const sizeClasses = {
    xs: 'w-3 h-3',
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  const badgePadding = {
    xs: 'px-1.5 py-0.5 text-[9px] gap-1',
    sm: 'px-2 py-0.5 text-[10px] gap-1.5',
    md: 'px-2.5 py-1 text-xs gap-1.5',
    lg: 'px-3 py-1.5 text-sm gap-2',
  };

  if (!showLabel) {
    return (
      <span
        title={cfg.label}
        className={cn(
          'inline-flex items-center justify-center rounded p-1 border transition-colors',
          cfg.bgColor,
          cfg.borderColor,
          cfg.textColor,
          className
        )}
      >
        <IconComponent className={sizeClasses[size]} />
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-lg border font-bold uppercase tracking-wider transition-all',
        cfg.bgColor,
        cfg.borderColor,
        cfg.textColor,
        badgePadding[size],
        className
      )}
    >
      <IconComponent className={sizeClasses[size]} />
      <span>{cfg.label}</span>
    </span>
  );
};
