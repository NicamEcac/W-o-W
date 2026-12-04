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
    <div className={cn('relative flex flex-col gap-3 mb-10', alignClass, className)} {...props}>
      {badge && (
        <div className="inline-flex items-center gap-3 font-tech text-[11px] sm:text-xs font-bold uppercase tracking-[0.28em] text-[#E63946]">
          {align === 'center' && <span className="h-px w-8 sm:w-12 bg-[#E63946]" />}
          <span>{badge}</span>
          <span className="h-px w-8 sm:w-14 bg-[#E63946]" />
        </div>
      )}
      <h2 className="font-impact uppercase text-white text-[2.4rem] leading-[0.95] sm:text-5xl lg:text-6xl max-w-4xl break-words">
        {title}
      </h2>
      {subtitle && (
        <p className="font-tech text-sm sm:text-[15px] text-[#A1A1AA] max-w-2xl leading-relaxed tracking-wide">
          {subtitle}
        </p>
      )}
    </div>
  );
};
