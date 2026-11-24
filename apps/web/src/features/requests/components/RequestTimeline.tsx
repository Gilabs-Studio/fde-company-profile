import * as React from 'react';
import type { RequestStatusHistory } from '../types/request.types';
import { Badge } from '@/shared/ui/badge';
import { Skeleton } from '@/shared/ui/skeleton';
import {
  STATUS_LABELS,
  getStatusBadgeVariant,
} from '../utils/status.utils';
import { formatDate } from '@/shared/lib/format';

export interface RequestTimelineProps {
  history: RequestStatusHistory[];
  isLoading: boolean;
}

export const RequestTimeline: React.FC<RequestTimelineProps> = ({ history, isLoading }) => {
  if (isLoading) {
    return (
      <div className="space-y-4 py-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="w-3 h-3 rounded-full mt-1.5 shrink-0" />
            <div className="space-y-1.5 flex-1">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <p className="text-xs text-text-muted py-4 text-center">
        Belum ada riwayat perubahan status.
      </p>
    );
  }

  return (
    <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
      {history.map((item) => (
        <div key={item.id} className="relative flex flex-col gap-1.5">
          {/* Timeline node dot */}
          <span
            className="absolute -left-6 top-1.5 w-2.5 h-2.5 rounded-full bg-primary ring-4 ring-surface"
            aria-hidden="true"
          />

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-text-muted">
              {item.from_status ? (
                <>
                  <Badge variant={getStatusBadgeVariant(item.from_status)} size="sm">
                    {STATUS_LABELS[item.from_status]}
                  </Badge>
                  <span className="mx-1 text-text-muted">→</span>
                </>
              ) : (
                <span className="mr-1 text-text-muted font-medium">Status Awal:</span>
              )}
              <Badge variant={getStatusBadgeVariant(item.to_status)} size="sm">
                {STATUS_LABELS[item.to_status]}
              </Badge>
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-text-muted">
            <span className="font-medium text-text">{item.changed_by_name}</span>
            <span>•</span>
            <span>{formatDate(item.created_at)}</span>
          </div>

          {item.notes && (
            <div className="mt-1 p-2.5 rounded-md bg-surface-raised border border-border text-xs text-text">
              <span className="font-semibold text-text-muted block mb-0.5">Catatan:</span>
              <p className="whitespace-pre-wrap">{item.notes}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
