import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';

export const badgeVariants = cva(
  'inline-flex items-center justify-center font-medium transition-colors select-none rounded-md',
  {
    variants: {
      variant: {
        primary: 'bg-primary/10 text-primary border border-primary/20',
        secondary: 'bg-secondary text-secondary-foreground border border-border-subtle',
        success: 'bg-success-subtle text-success border border-success/20',
        warning: 'bg-warning-subtle text-warning-foreground border border-warning/30',
        danger: 'bg-danger-subtle text-danger border border-danger/20',
        info: 'bg-info-subtle text-info border border-info/20',
        neutral: 'bg-surface-raised text-text-muted border border-border',
      },
      size: {
        sm: 'text-xs px-2 py-0.5',
        md: 'text-xs px-2.5 py-1',
        lg: 'text-sm px-3 py-1.5',
      },
    },
    defaultVariants: {
      variant: 'neutral',
      size: 'md',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export const Badge: React.FC<BadgeProps> = ({ className, variant, size, children, ...props }) => {
  return (
    <span className={cn(badgeVariants({ variant, size, className }))} {...props}>
      {children}
    </span>
  );
};

Badge.displayName = 'Badge';
