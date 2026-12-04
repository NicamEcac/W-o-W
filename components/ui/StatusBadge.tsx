import React from 'react';
import { cn } from '@/lib/utils';
import { StatusBadgeVariant } from '@/types';

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: StatusBadgeVariant | string;
  pulse?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  pulse = true,
  className,
  ...props
}) => {
  const normalized = status.toLowerCase();

  const getStyle = () => {
    switch (normalized) {
      case 'live':
        return {
          bg: 'bg-[#7F1D1D]/30 border-[#E63946]/60 text-[#E63946]',
          dot: 'bg-[#E63946]',
          showPulse: true,
          label: 'LIVE NOW',
        };
      case 'upcoming':
      case 'scheduled':
        return {
          bg: 'bg-[#451a03]/30 border-[#d97706]/50 text-[#fbbf24]',
          dot: 'bg-[#f59e0b]',
          showPulse: false,
          label: 'UPCOMING',
        };
      case 'completed':
        return {
          bg: 'bg-[#064e3b]/30 border-[#059669]/50 text-[#34d399]',
          dot: 'bg-[#10b981]',
          showPulse: false,
          label: 'COMPLETED',
        };
      case 'open':
      case 'registration open':
        return {
          bg: 'bg-[#7F1D1D]/25 border-[#C1121F]/50 text-[#FFFFFF]',
          dot: 'bg-[#E63946]',
          showPulse: true,
          label: 'REGISTRATION OPEN',
        };
      case 'closed':
      case 'registration closed':
        return {
          bg: 'bg-[#27272a]/40 border-white/10 text-[#A1A1AA]',
          dot: 'bg-[#71717a]',
          showPulse: false,
          label: 'REGISTRATION CLOSED',
        };
      case 'pending':
        return {
          bg: 'bg-[#3f3f46]/30 border-white/10 text-[#d4d4d8]',
          dot: 'bg-[#a1a1aa]',
          showPulse: false,
          label: 'PENDING',
        };
      default:
        return {
          bg: 'bg-[#181818] border-white/10 text-[#A1A1AA]',
          dot: 'bg-[#71717a]',
          showPulse: false,
          label: status.toUpperCase(),
        };
    }
  };

  const style = getStyle();

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border whitespace-nowrap select-none',
        style.bg,
        className
      )}
      {...props}
    >
      <span className="relative flex h-2 w-2">
        {pulse && style.showPulse && (
          <span className={cn('animate-ping absolute inline-flex h-full w-full rounded-full opacity-75', style.dot)} />
        )}
        <span className={cn('relative inline-flex rounded-full h-2 w-2', style.dot)} />
      </span>
      <span>{style.label}</span>
    </span>
  );
};
