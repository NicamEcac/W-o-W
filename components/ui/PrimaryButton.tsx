import React from 'react';
import { Button, ButtonProps } from './Button';
import { cn } from '@/lib/utils';

export interface PrimaryButtonProps extends Omit<ButtonProps, 'variant'> {
  glow?: boolean;
}

export const PrimaryButton = React.forwardRef<HTMLButtonElement, PrimaryButtonProps>(
  ({ className, glow = true, children, ...props }, ref) => {
    return (
      <Button
        ref={ref}
        variant="primary"
        className={cn(
          glow && 'shadow-[0_0_24px_rgba(193,18,31,0.35)] hover:shadow-[0_0_32px_rgba(230,57,70,0.5)]',
          className
        )}
        {...props}
      >
        {children}
      </Button>
    );
  }
);

PrimaryButton.displayName = 'PrimaryButton';
