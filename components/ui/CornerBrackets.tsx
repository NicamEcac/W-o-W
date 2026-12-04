import React from 'react';
import { cn } from '@/lib/utils';

export interface CornerBracketsProps {
  /** Size of each corner arm in px */
  size?: number;
  /** Tailwind border colour class */
  colorClass?: string;
  /** Which corners to draw */
  corners?: Array<'tl' | 'tr' | 'bl' | 'br'>;
  className?: string;
  inset?: number;
}

/**
 * Thin "HUD" corner brackets drawn inside a relatively-positioned parent.
 */
export const CornerBrackets: React.FC<CornerBracketsProps> = ({
  size = 14,
  colorClass = 'border-[#E63946]/70',
  corners = ['tl', 'tr', 'bl', 'br'],
  className,
  inset = 10,
}) => {
  const base = cn('absolute pointer-events-none', colorClass);
  const style = { width: size, height: size } as React.CSSProperties;
  return (
    <span aria-hidden="true" className={cn('absolute inset-0 pointer-events-none', className)}>
      {corners.includes('tl') && (
        <span className={cn(base, 'border-t border-l')} style={{ ...style, top: inset, left: inset }} />
      )}
      {corners.includes('tr') && (
        <span className={cn(base, 'border-t border-r')} style={{ ...style, top: inset, right: inset }} />
      )}
      {corners.includes('bl') && (
        <span className={cn(base, 'border-b border-l')} style={{ ...style, bottom: inset, left: inset }} />
      )}
      {corners.includes('br') && (
        <span className={cn(base, 'border-b border-r')} style={{ ...style, bottom: inset, right: inset }} />
      )}
    </span>
  );
};
