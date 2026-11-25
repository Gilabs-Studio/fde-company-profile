import * as React from 'react';
import { cn } from '@/shared/lib/cn';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  shape?: 'rectangle' | 'circle';
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className,
  shape = 'rectangle',
  ...props
}) => {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse bg-surface-raised',
        shape === 'circle' ? 'rounded-circle' : 'rounded-md',
        className
      )}
      {...props}
    />
  );
};

Skeleton.displayName = 'Skeleton';
