import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'crimson' | 'surface' | 'outline' | 'dark';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'surface',
  size = 'md',
  icon,
  children,
  className,
  ...props
}) => {
  const sizeClasses = {
    sm: 'text-[11px] px-2.5 py-0.5 font-semibold',
    md: 'text-xs px-3 py-1 font-semibold',
  }[size];

  const variantClasses = {
    crimson:
      'bg-[#7F1D1D]/30 text-[#E63946] border border-[#C1121F]/40 shadow-[0_0_12px_rgba(193,18,31,0.15)]',
    surface:
      'bg-[#181818] text-[#FFFFFF] border border-white/10',
    outline:
      'bg-transparent text-[#A1A1AA] border border-white/15',
    dark:
      'bg-[#0B0B0B] text-[#A1A1AA] border border-white/5',
  }[variant];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full uppercase tracking-wider whitespace-nowrap select-none',
        sizeClasses,
        variantClasses,
        className
      )}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
