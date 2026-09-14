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
      <div className="w-14 h-14 rounded-2xl bg-[#121212] border border-white/10 flex items-center justify-center text-[#A1A1AA] mb-4 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
        {icon || <ShieldAlert className="w-7 h-7 text-[#A1A1AA]" />}
      </div>
      <h3 className="text-lg font-bold uppercase tracking-wide text-white font-display mb-2">
        {title}
      </h3>
      {description && (
        <p className="text-sm text-[#A1A1AA] max-w-md leading-relaxed mb-6">
          {description}
        </p>
      )}
      {action && <div>{action}</div>}
    </GlassCard>
  );
};
