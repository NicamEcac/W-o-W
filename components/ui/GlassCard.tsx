import React from 'react';
import { cn } from '@/lib/utils';

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'surface' | 'glow' | 'interactive';
  hoverEffect?: boolean;
}

export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(
  (
    {
      className,
      variant = 'default',
      hoverEffect = false,
      children,
      ...props
    },
    ref
  ) => {
    const variantStyles = {
      default:
        'bg-[#121212]/80 backdrop-blur-md border border-white/[0.08] shadow-[0_8px_30px_rgb(0,0,0,0.4)]',
      surface:
        'bg-[#0B0B0B]/90 backdrop-blur-lg border border-white/[0.06] shadow-[0_4px_24px_rgb(0,0,0,0.5)]',
      glow:
        'bg-[#121212]/85 backdrop-blur-md border border-[#C1121F]/30 shadow-[0_0_30px_-5px_rgba(193,18,31,0.2)]',
      interactive:
        'bg-[#121212]/75 backdrop-blur-md border border-white/[0.08] hover:border-[#C1121F]/40 hover:bg-[#151515]/90 hover:shadow-[0_8px_32px_rgba(193,18,31,0.15)] transition-all duration-300',
    }[variant];

    return (
      <div
        ref={ref}
        className={cn(
          'rounded-xl p-6 relative overflow-hidden transition-all duration-200',
          variantStyles,
          hoverEffect && 'hover:border-white/20 hover:-translate-y-0.5 transition-transform duration-200',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

GlassCard.displayName = 'GlassCard';
