import React from 'react';
import { cn } from '@/lib/utils';
import { LoadingSpinner } from './LoadingSpinner';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      type = 'button',
      ...props
    },
    ref
  ) => {
    // 2x padding ratio strictly followed: py-2 px-4, py-2.5 px-5, py-3 px-6
    const sizeClasses = {
      sm: 'py-2 px-4 text-xs font-semibold uppercase tracking-[0.14em]',
      md: 'py-2.5 px-5 text-sm font-semibold uppercase tracking-[0.14em]',
      lg: 'py-3.5 px-7 text-base font-bold uppercase tracking-[0.14em]',
    }[size];

    const variantClasses = {
      primary:
        'bg-[#C1121F] text-white hover:bg-[#E63946] active:bg-[#7F1D1D] shadow-[0_4px_20px_rgba(193,18,31,0.25)] border border-[#C1121F]/40 hover:border-[#E63946]',
      secondary:
        'bg-[#121212] text-white hover:bg-[#1c1c1c] active:bg-[#0e0e0e] border border-white/10 hover:border-white/20',
      outline:
        'bg-transparent text-white border border-[#C1121F]/50 hover:border-[#E63946] hover:bg-[#C1121F]/10 active:bg-[#C1121F]/20',
      ghost:
        'bg-transparent text-[#A1A1AA] hover:text-white hover:bg-white/5 active:bg-white/10 border border-transparent',
      danger:
        'bg-[#7F1D1D] text-white hover:bg-[#C1121F] active:bg-[#521313] border border-[#C1121F]/50',
    }[variant];

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center rounded-[4px] font-tech whitespace-nowrap transition-all duration-200 cursor-pointer select-none',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E63946] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505]',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.98]',
          sizeClasses,
          variantClasses,
          className
        )}
        {...props}
      >
        {isLoading ? (
          <span className="inline-flex items-center gap-2">
            <LoadingSpinner size="sm" />
            <span>Processing...</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-2">
            {leftIcon && <span className="shrink-0">{leftIcon}</span>}
            <span>{children}</span>
            {rightIcon && <span className="shrink-0">{rightIcon}</span>}
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
