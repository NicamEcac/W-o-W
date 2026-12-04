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
          bg: 'bg-[#E11D2E] border-[#E11D2E] border-l-white text-white',
          dot: 'bg-white',
          showPulse: true,
          label: 'LIVE NOW',
        };
      case 'upcoming':
      case 'scheduled':
        return {
          bg: 'bg-black/60 border-white/12 border-l-[#F59E0B] text-[#FBBF24]',
          dot: 'bg-[#f59e0b]',
          showPulse: false,
          label: 'UPCOMING',
        };
      case 'completed':
        return {
          bg: 'bg-black/60 border-white/12 border-l-[#10B981] text-[#34D399]',
          dot: 'bg-[#10b981]',
          showPulse: false,
          label: 'COMPLETED',
        };
      case 'open':
      case 'registration open':
        return {
          bg: 'bg-black/60 border-white/12 border-l-[#E63946] text-white',
          dot: 'bg-[#E63946]',
          showPulse: true,
          label: 'REGISTRATION OPEN',
        };
      case 'closed':
      case 'registration closed':
        return {
          bg: 'bg-black/60 border-white/10 border-l-[#71717A] text-[#A1A1AA]',
          dot: 'bg-[#71717a]',
          showPulse: false,
          label: 'REGISTRATION CLOSED',
        };
      case 'pending':
        return {
          bg: 'bg-black/60 border-white/10 border-l-[#A1A1AA] text-[#D4D4D8]',
          dot: 'bg-[#a1a1aa]',
          showPulse: false,
          label: 'PENDING',
        };
      default:
        return {
          bg: 'bg-black/60 border-white/10 text-[#A1A1AA]',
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
        'inline-flex items-center gap-2 px-2.5 py-1 rounded-[2px] font-tech text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] border border-l-2 whitespace-nowrap select-none',
        style.bg,
        className
      )}
      {...props}
    >
      <span className="relative flex h-1.5 w-1.5">
        {pulse && style.showPulse && (
          <span className={cn('animate-ping absolute inline-flex h-full w-full rounded-full opacity-75', style.dot)} />
        )}
        <span className={cn('relative inline-flex rounded-full h-1.5 w-1.5', style.dot)} />
      </span>
      <span>{style.label}</span>
    </span>
  );
};
