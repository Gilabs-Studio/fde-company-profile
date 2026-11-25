import * as React from 'react';
import type { RequestItem, RequestStatus } from '../types/request.types';
import { RequestCard } from './RequestCard';
import { Skeleton } from '@/shared/ui/skeleton';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Badge } from '@/shared/ui/badge';
import { STATUS_LABELS, getStatusBadgeVariant } from '../utils/status.utils';

export interface RequestBoardViewProps {
  requests: RequestItem[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
  onSelectRequest: (request: RequestItem) => void;
  onCreateNew?: () => void;
  canCreate?: boolean;
}

const BOARD_COLUMNS: RequestStatus[] = [
  'inbox',
  'planned',
  'active',
  'in_review',
  'done',
  'parked',
  'cancelled',
];

export const RequestBoardView: React.FC<RequestBoardViewProps> = ({
  requests,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onSelectRequest,
  onCreateNew,
  canCreate = true,
}) => {
  if (isError) {
    return (
      <ErrorState
        title="Gagal Memuat Papan Backlog"
        message={errorMessage || 'Terjadi kendala saat memuat data papan kanban.'}
        onRetry={onRetry}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-4">
        {[1, 2, 3, 4, 5].map((col) => (
          <div
            key={col}
            className="w-72 shrink-0 rounded-lg border border-border bg-surface-raised p-3 space-y-3"
          >
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-6 rounded-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-24 w-full rounded-md" />
              <Skeleton className="h-24 w-full rounded-md" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <EmptyState
        title="Belum Ada Request"
        description="Belum ada backlog request yang tersimpan. Tambahkan request baru untuk mengisi papan pengerjaan."
        actionLabel={canCreate ? 'Buat Request Baru' : undefined}
        onAction={canCreate ? onCreateNew : undefined}
      />
    );
  }

  // Group requests by status
  const requestsByStatus = BOARD_COLUMNS.reduce((acc, status) => {
    acc[status] = requests.filter((r) => r.status === status);
    return acc;
  }, {} as Record<RequestStatus, RequestItem[]>);

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 pt-1">
      {BOARD_COLUMNS.map((status) => {
        const items = requestsByStatus[status] || [];
        return (
          <section
            key={status}
            aria-label={`Kolom ${STATUS_LABELS[status]}`}
            className="w-72 shrink-0 rounded-lg border border-border bg-surface flex flex-col"
          >
            {/* Column Header */}
            <div className="p-3 border-b border-border bg-surface-raised flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <Badge variant={getStatusBadgeVariant(status)} size="sm">
                  {STATUS_LABELS[status]}
                </Badge>
              </div>
              <span className="text-xs font-mono font-medium text-text-muted bg-surface px-2 py-0.5 rounded-full border border-border-subtle">
                {items.length}
              </span>
            </div>

            {/* Column Content */}
            <div className="p-2 space-y-2.5 overflow-y-auto flex-1">
              {items.length === 0 ? (
                <div className="py-8 text-center text-xs text-text-muted border border-dashed border-border-subtle rounded-md">
                  Kosong
                </div>
              ) : (
                items.map((item) => (
                  <RequestCard
                    key={item.id}
                    request={item}
                    onClick={() => onSelectRequest(item)}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
};
