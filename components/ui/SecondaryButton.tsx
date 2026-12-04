import React from 'react';
import { Button, ButtonProps } from './Button';
import { cn } from '@/lib/utils';

export interface SecondaryButtonProps extends Omit<ButtonProps, 'variant'> {
  bordered?: boolean;
}

export const SecondaryButton = React.forwardRef<HTMLButtonElement, SecondaryButtonProps>(
  ({ className, bordered = true, children, ...props }, ref) => {
    return (
      <Button
        ref={ref}
        variant="secondary"
        className={cn(
          bordered && 'border border-white/10 hover:border-white/20',
          className
        )}
        {...props}
      >
        {children}
      </Button>
    );
  }
);

SecondaryButton.displayName = 'SecondaryButton';
