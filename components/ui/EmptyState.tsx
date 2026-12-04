import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GlassCard } from './GlassCard';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
}) => {
  return (
    <GlassCard
      variant="surface"
      className={cn('flex flex-col items-center justify-center text-center py-16 px-6', className)}
    >
      <img src="/assets/brand/wow-mark.png" alt="" aria-hidden="true" className="absolute right-[-30px] top-1/2 -translate-y-1/2 h-[140%] w-auto opacity-[0.05] pointer-events-none" />
      <div className="relative w-14 h-14 bg-black border border-[#E63946]/40 flex items-center justify-center text-[#A1A1AA] mb-5">
        {icon || <ShieldAlert className="w-7 h-7 text-[#A1A1AA]" />}
      </div>
      <h3 className="relative font-impact text-2xl sm:text-3xl uppercase text-white mb-2">
        {title}
      </h3>
      {description && (
        <p className="relative text-sm text-[#A1A1AA] max-w-md leading-relaxed mb-6 tracking-wide">
          {description}
        </p>
      )}
      {action && <div>{action}</div>}
    </GlassCard>
  );
};
