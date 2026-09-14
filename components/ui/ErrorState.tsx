import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GlassCard } from './GlassCard';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'System Error Occurred',
  message,
  onRetry,
  className,
}) => {
  return (
    <GlassCard
      variant="surface"
      className={cn(
        'flex flex-col items-center justify-center text-center py-12 px-6 border-[#7F1D1D]/50 bg-[#0B0B0B]/90',
        className
      )}
    >
      <div className="w-12 h-12 rounded-xl bg-[#7F1D1D]/20 border border-[#C1121F]/40 flex items-center justify-center text-[#E63946] mb-4">
        <AlertCircle className="w-6 h-6" />
      </div>

      <h3 className="text-lg font-bold uppercase tracking-wide text-white font-display mb-2">
        {title}
      </h3>

      <p className="text-sm text-[#A1A1AA] max-w-md leading-relaxed mb-6">
        {message}
      </p>

      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          leftIcon={<RefreshCw className="w-4 h-4" />}
        >
          Try Again
        </Button>
      )}
    </GlassCard>
  );
};
