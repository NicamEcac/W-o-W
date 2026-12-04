import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ArrowButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'red' | 'white' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  /** Show the separate outlined arrow box next to the main block */
  arrowBox?: boolean;
}

/**
 * Slanted call-to-action button: a solid parallelogram label followed by an
 * outlined arrow box, as used in the hero and navigation.
 */
export const ArrowButton = React.forwardRef<HTMLButtonElement, ArrowButtonProps>(
  ({ variant = 'red', size = 'md', arrowBox = true, className, children, type = 'button', ...props }, ref) => {
    const sizes = {
      sm: { block: 'h-10 pl-5 pr-8 text-[11px]', box: 'h-10 w-12', icon: 'w-4 h-4' },
      md: { block: 'h-12 pl-7 pr-10 text-xs', box: 'h-12 w-14', icon: 'w-5 h-5' },
      lg: { block: 'h-14 sm:h-16 pl-8 sm:pl-10 pr-12 sm:pr-14 text-xs sm:text-sm', box: 'h-14 sm:h-16 w-16 sm:w-[4.5rem]', icon: 'w-5 h-5 sm:w-6 sm:h-6' },
    }[size];

    const blockColors = {
      red: 'bg-[#E11D2E] text-white group-hover:bg-[#F0283A] shadow-[0_10px_40px_-10px_rgba(225,29,46,0.8)]',
      white: 'bg-white text-[#0A0A0A] group-hover:bg-[#F2F2F2]',
      dark: 'bg-[#141414] text-white border border-white/10 group-hover:bg-[#1C1C1C]',
    }[variant];

    const boxColors = {
      red: 'border-white/70 text-white group-hover:border-white group-hover:bg-white/5',
      white: 'border-white/70 text-white group-hover:border-white',
      dark: 'border-[#E63946]/70 text-[#E63946] group-hover:border-[#E63946]',
    }[variant];

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'group inline-flex items-stretch select-none cursor-pointer focus-visible:outline-none',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          className
        )}
        {...props}
      >
        <span
          className={cn(
            'wow-sweep clip-slant inline-flex items-center font-tech font-bold uppercase tracking-[0.18em] transition-colors duration-200',
            'group-focus-visible:ring-2 group-focus-visible:ring-white',
            sizes.block,
            blockColors
          )}
        >
          {children}
          {!arrowBox && <ArrowUpRight className={cn('ml-3 shrink-0 text-[#E11D2E]', sizes.icon)} />}
        </span>
        {arrowBox && (
          <span
            className={cn(
              '-ml-2 inline-flex items-center justify-center border transition-all duration-200 skew-x-[-17deg]',
              sizes.box,
              boxColors
            )}
          >
            <ArrowUpRight
              className={cn(
                'skew-x-[17deg] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5',
                sizes.icon
              )}
            />
          </span>
        )}
      </button>
    );
  }
);

ArrowButton.displayName = 'ArrowButton';
