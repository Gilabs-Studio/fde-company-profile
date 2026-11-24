import * as React from 'react';
import type { RequestItem, PaginationMeta } from '../types/request.types';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/shared/ui/table';
import { Badge } from '@/shared/ui/badge';
import { StatusPill } from '@/shared/ui/status-pill';
import { Skeleton } from '@/shared/ui/skeleton';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Pagination } from '@/shared/ui/pagination';
import {
  STATUS_LABELS,
  KIND_LABELS,
  PRIORITY_LABELS,
  getStatusBadgeVariant,
  getPriorityBadgeVariant,
  formatRequestNumber,
} from '../utils/status.utils';
import { formatDate } from '@/shared/lib/format';

export interface RequestListViewProps {
  requests: RequestItem[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
  onSelectRequest: (request: RequestItem) => void;
  onCreateNew?: () => void;
  canCreate?: boolean;
  meta?: PaginationMeta;
  onPageChange?: (page: number) => void;
}

export const RequestListView: React.FC<RequestListViewProps> = ({
  requests,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onSelectRequest,
  onCreateNew,
  canCreate = true,
  meta,
  onPageChange,
}) => {
  if (isError) {
    return (
      <ErrorState
        title="Gagal Memuat Backlog Request"
        message={errorMessage || 'Terjadi kesalahan saat memuat daftar request. Silakan coba kembali.'}
        onRetry={onRetry}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="rounded-md border border-border bg-surface overflow-hidden">
          <div className="p-4 border-b border-border bg-surface-raised flex items-center gap-4">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-4 w-24 ml-auto" />
          </div>
          <div className="divide-y divide-border-subtle p-2 space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-4 py-3 px-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-64 flex-1" />
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 w-28" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <EmptyState
        title="Belum Ada Request"
        description="Belum ada backlog request yang tersimpan. Mulai tambahkan request baru untuk pengerjaan sprint tim."
        actionLabel={canCreate ? 'Buat Request Baru' : undefined}
        onAction={canCreate ? onCreateNew : undefined}
      />
    );
  }

  return (
    <div className="space-y-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-24">Nomor</TableHead>
            <TableHead>Judul</TableHead>
            <TableHead className="w-28">Jenis</TableHead>
            <TableHead className="w-28">Prioritas</TableHead>
            <TableHead className="w-32">Status</TableHead>
            <TableHead className="w-40 hidden md:table-cell">Pemohon</TableHead>
            <TableHead className="w-36 hidden lg:table-cell">Dibuat</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.map((req) => (
            <TableRow
              key={req.id}
              onClick={() => onSelectRequest(req)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectRequest(req);
                }
              }}
              tabIndex={0}
              role="button"
              className="cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
              aria-label={`Buka detail ${formatRequestNumber(req.request_number)}: ${req.title}`}
            >
              <TableCell className="font-mono text-xs font-semibold text-text-muted">
                {formatRequestNumber(req.request_number)}
              </TableCell>
              <TableCell className="font-medium text-text max-w-xs sm:max-w-md truncate">
                {req.title}
              </TableCell>
              <TableCell>
                <StatusPill status="neutral">{KIND_LABELS[req.kind]}</StatusPill>
              </TableCell>
              <TableCell>
                <Badge variant={getPriorityBadgeVariant(req.priority)}>
                  {PRIORITY_LABELS[req.priority]}
                </Badge>
              </TableCell>
              <TableCell>
                <Badge variant={getStatusBadgeVariant(req.status)}>
                  {STATUS_LABELS[req.status]}
                </Badge>
              </TableCell>
              <TableCell className="hidden md:table-cell text-xs text-text-muted truncate max-w-36">
                {req.requested_by_name}
              </TableCell>
              <TableCell className="hidden lg:table-cell text-xs text-text-muted">
                {formatDate(req.created_at)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {meta && (meta.total_pages ?? 0) > 1 && onPageChange && (
        <Pagination
          currentPage={meta.page}
          totalPages={meta.total_pages ?? 1}
          totalItems={meta.total_items ?? 0}
          pageSize={meta.per_page}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
};
