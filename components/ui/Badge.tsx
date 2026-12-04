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
    sm: 'text-[10px] px-2 py-0.5 font-bold',
    md: 'text-[11px] px-2.5 py-1 font-bold',
  }[size];

  const variantClasses = {
    crimson:
      'bg-[#E11D2E]/15 text-[#FF4D5A] border border-[#E11D2E]/50',
    surface:
      'bg-black/60 text-white border border-white/12',
    outline:
      'bg-transparent text-[#A1A1AA] border border-white/15',
    dark:
      'bg-[#0B0B0B] text-[#A1A1AA] border border-white/5',
  }[variant];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[2px] font-tech uppercase tracking-[0.18em] whitespace-nowrap select-none',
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
