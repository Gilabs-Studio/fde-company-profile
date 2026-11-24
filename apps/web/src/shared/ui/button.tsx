import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';

export const buttonVariants = cva(
  'inline-flex items-center justify-center font-medium transition-all duration-200 cursor-pointer disabled:pointer-events-none disabled:opacity-50 select-none active:scale-[0.98]',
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
      },
      size: {
        sm: 'h-9 px-3 text-sm rounded-md',
        md: 'min-h-[44px] px-4 py-2 text-base rounded-md', // Memenuhi standar target sentuh min 44px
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
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => {
    return (
      <button
        type={type}
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';
