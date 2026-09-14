import React from 'react';
import { cn } from '@/lib/utils';

export interface SectionTitleProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  subtitle?: string;
  badge?: string;
  align?: 'left' | 'center' | 'right';
}

export const SectionTitle: React.FC<SectionTitleProps> = ({
  title,
  subtitle,
  badge,
  align = 'left',
  className,
  ...props
}) => {
  const alignClass = {
    left: 'text-left items-start',
    center: 'text-center items-center',
    right: 'text-right items-end',
  }[align];

  return (
    <div className={cn('flex flex-col gap-2.5 mb-8', alignClass, className)} {...props}>
      {badge && (
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-[#E63946] bg-[#7F1D1D]/20 border border-[#C1121F]/30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#E63946] animate-pulse" />
          {badge}
        </div>
      )}
      <div className="flex items-center gap-3">
        {align !== 'center' && (
          <span className="w-1.5 h-8 bg-[#C1121F] rounded-full shrink-0 shadow-[0_0_12px_rgba(193,18,31,0.6)]" />
        )}
        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white uppercase font-display">
          {title}
        </h2>
      </div>
      {subtitle && (
        <p className="text-sm sm:text-base text-[#A1A1AA] max-w-2xl leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
};
