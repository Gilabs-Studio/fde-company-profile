import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';

export const statusPillVariants = cva(
  'inline-flex items-center gap-1.5 font-medium transition-colors select-none rounded-full px-2.5 py-1 text-xs border',
  {
    variants: {
      status: {
        active: 'bg-success-subtle text-success border-success/20',
        success: 'bg-success-subtle text-success border-success/20',
        pending: 'bg-warning-subtle text-warning-foreground border-warning/30',
        warning: 'bg-warning-subtle text-warning-foreground border-warning/30',
        danger: 'bg-danger-subtle text-danger border-danger/20',
        failed: 'bg-danger-subtle text-danger border-danger/20',
        info: 'bg-info-subtle text-info border-info/20',
        neutral: 'bg-surface-raised text-text-muted border-border',
      },
    },
    defaultVariants: {
      status: 'neutral',
    },
  }
);

const dotColorMap = {
  active: 'bg-success',
  success: 'bg-success',
  pending: 'bg-warning',
  warning: 'bg-warning',
  danger: 'bg-danger',
  failed: 'bg-danger',
  info: 'bg-info',
  neutral: 'bg-text-muted',
};

export interface StatusPillProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof statusPillVariants> {
  showDot?: boolean;
}

export const StatusPill: React.FC<StatusPillProps> = ({
  className,
  status = 'neutral',
  showDot = true,
  children,
  ...props
}) => {
  const dotColor = dotColorMap[status || 'neutral'];

  return (
    <span className={cn(statusPillVariants({ status, className }))} {...props}>
      {showDot && (
        <span
          className={cn('w-1.5 h-1.5 rounded-circle shrink-0', dotColor)}
          aria-hidden="true"
        />
      )}
      <span>{children}</span>
    </span>
  );
};

StatusPill.displayName = 'StatusPill';
