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
        'bg-[#0C0C0C]/90 backdrop-blur-md border border-white/[0.08] shadow-[0_8px_30px_rgb(0,0,0,0.4)]',
      surface:
        'bg-[#0B0B0B]/90 backdrop-blur-lg border border-white/[0.06] shadow-[0_4px_24px_rgb(0,0,0,0.5)]',
      glow:
        'bg-gradient-to-br from-[#1A0507] to-[#0A0A0A] border border-[#E11D2E]/35 shadow-[0_0_40px_-12px_rgba(225,29,46,0.45)]',
      interactive:
        'bg-[#0C0C0C]/90 backdrop-blur-md border border-white/[0.08] hover:border-[#E11D2E]/50 hover:bg-[#120607] hover:shadow-[0_12px_40px_-10px_rgba(225,29,46,0.35)] transition-all duration-300',
    }[variant];

    return (
      <div
        ref={ref}
        className={cn(
          'rounded-[3px] p-6 relative overflow-hidden transition-all duration-200',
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
