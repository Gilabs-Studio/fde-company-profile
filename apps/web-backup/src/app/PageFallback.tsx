import * as React from 'react';
import { Skeleton } from '@/shared/ui/skeleton';

export const PageFallback: React.FC = () => {
  return (
    <div className="w-full space-y-6 animate-fade-in" aria-busy="true" aria-label="Memuat konten...">
      {/* Header Skeleton */}
      <div className="space-y-2 pb-6 border-b border-border-subtle">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>

      {/* Content Skeleton Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Skeleton className="h-32 w-full rounded-lg" />
        <Skeleton className="h-32 w-full rounded-lg" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>

      {/* Main Table / List Skeleton */}
      <Skeleton className="h-64 w-full rounded-lg" />
    </div>
  );
};
