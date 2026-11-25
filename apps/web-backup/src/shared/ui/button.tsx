import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';
import { Spinner } from './spinner';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 cursor-pointer disabled:pointer-events-none disabled:opacity-50 select-none active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-focus-ring focus-visible:outline-offset-2',
  {
    variants: {
      variant: {
        primary:
          'bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm hover:shadow',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary-hover border border-border-subtle',
        destructive:
          'bg-danger text-danger-foreground hover:bg-danger-hover shadow-sm',
        outline:
          'border border-border bg-surface text-text hover:bg-surface-raised',
        ghost:
          'text-text hover:bg-surface-raised',
        link:
          'text-primary underline-offset-4 hover:underline p-0 h-auto active:scale-100',
      },
      size: {
        sm: 'h-9 px-3 text-sm rounded-md',
        md: 'min-h-[44px] px-4 py-2 text-base rounded-md',
        lg: 'h-12 px-6 py-3 text-lg rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
  loadingText?: string;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      isLoading = false,
      loadingText,
      iconLeft,
      iconRight,
      disabled,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    return (
      <button
        type={type}
        disabled={disabled || isLoading}
        aria-busy={isLoading}
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      >
        {isLoading && <Spinner size={size === 'lg' ? 'md' : 'sm'} />}
        {!isLoading && iconLeft && <span className="inline-flex shrink-0">{iconLeft}</span>}
        <span>{isLoading && loadingText ? loadingText : children}</span>
        {!isLoading && iconRight && <span className="inline-flex shrink-0">{iconRight}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
