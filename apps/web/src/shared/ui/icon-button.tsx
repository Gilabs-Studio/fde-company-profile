"use client";
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';
import { Spinner } from './spinner';

export const iconButtonVariants = cva(
  'inline-flex items-center justify-center transition-all duration-200 cursor-pointer disabled:pointer-events-none disabled:opacity-50 select-none active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-focus-ring focus-visible:outline-offset-2',
  {
    variants: {
      variant: {
        primary:
          'bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary-hover border border-border-subtle',
        destructive:
          'bg-danger text-danger-foreground hover:bg-danger-hover shadow-sm',
        outline:
          'border border-border bg-surface text-text hover:bg-surface-raised',
        ghost:
          'text-text hover:bg-surface-raised',
      },
      size: {
        sm: 'w-9 h-9 text-sm rounded-md',
        md: 'w-11 h-11 min-h-[44px] min-w-[44px] text-base rounded-md',
        lg: 'w-12 h-12 text-lg rounded-lg',
      },
      shape: {
        square: 'rounded-md',
        circle: 'rounded-circle',
      },
    },
    defaultVariants: {
      variant: 'ghost',
      size: 'md',
      shape: 'square',
    },
  }
);

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof iconButtonVariants> {
  'aria-label': string;
  isLoading?: boolean;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      className,
      variant,
      size,
      shape,
      isLoading = false,
      disabled,
      children,
      type = 'button',
      'aria-label': ariaLabel,
      ...props
    },
    ref
  ) => {
    return (
      <button
        type={type}
        disabled={disabled || isLoading}
        aria-busy={isLoading}
        aria-label={ariaLabel}
        className={cn(iconButtonVariants({ variant, size, shape, className }))}
        ref={ref}
        {...props}
      >
        {isLoading ? <Spinner size={size === 'lg' ? 'md' : 'sm'} /> : children}
      </button>
    );
  }
);

IconButton.displayName = 'IconButton';
