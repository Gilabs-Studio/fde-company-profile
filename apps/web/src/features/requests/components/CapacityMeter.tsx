import * as React from 'react';
import type { CapacityData } from '../types/request.types';
import { Card } from '@/shared/ui/card';
import { Badge } from '@/shared/ui/badge';
import { STATUS_LABELS } from '../utils/status.utils';

export interface CapacityMeterProps {
  capacity: CapacityData | null;
  isLoading?: boolean;
  isSlotFull?: boolean;
}

export const CapacityMeter: React.FC<CapacityMeterProps> = ({
  capacity,
  isLoading = false,
  isSlotFull = false,
}) => {
  if (isLoading) {
    return (
      <Card className="p-4 space-y-3 bg-surface-raised border border-border">
        <div className="h-5 w-48 bg-surface-sunken animate-pulse rounded" />
        <div className="h-3 w-full bg-surface-sunken animate-pulse rounded" />
      </Card>
    );
  }

  if (!capacity) {
    return null;
  }

  const used = capacity.active_slots_used;
  const limit = capacity.active_slot_limit;
  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const full = isSlotFull || used >= limit;

  return (
    <Card className="p-4 bg-surface-raised border border-border space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <span className="text-sm font-semibold text-text">Kapasitas Task Aktif</span>
          <Badge variant={full ? 'danger' : used > 0 ? 'primary' : 'neutral'}>
            {used} dari {limit} Task Aktif
          </Badge>
        </div>
        <div className="flex items-center space-x-2 text-xs text-text-muted">
          <span>{STATUS_LABELS.inbox}: {capacity.status_counts.inbox || 0}</span>
          <span>•</span>
          <span>{STATUS_LABELS.planned}: {capacity.status_counts.planned || 0}</span>
          <span>•</span>
          <span>{STATUS_LABELS.in_review}: {capacity.status_counts.in_review || 0}</span>
          <span>•</span>
          <span>{STATUS_LABELS.done}: {capacity.status_counts.done || 0}</span>
        </div>
      </div>

      {/* Progress Bar using Semantic Surface and Primary/Danger Tokens */}
      <div
        className="w-full h-2.5 rounded-full bg-surface-sunken overflow-hidden"
        role="progressbar"
        aria-valuenow={used}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-label="Kapasitas slot task aktif"
      >
        <div
          className={`h-full transition-all duration-300 ${
            full ? 'bg-danger' : 'bg-primary'
          } ${
            percent === 0
              ? 'w-0'
              : percent <= 25
                ? 'w-1/4'
                : percent <= 50
                  ? 'w-1/2'
                  : percent <= 75
                    ? 'w-3/4'
                    : 'w-full'
          }`}
        />
      </div>

      {/* Friendly Notification for BACKLOG_SLOT_FULL */}
      {full && (
        <div className="p-2.5 rounded-md border border-border bg-surface text-xs text-text-muted flex items-center justify-between gap-2">
          <p>
            <strong className="text-danger">Kapasitas Penuh ({used}/{limit}):</strong> Semua slot task aktif sedang dikerjakan tim rekayasa. Task berikutnya dapat dimasukkan ke status terencana dan akan diproses segera setelah slot tersedia.
          </p>
        </div>
      )}
    </Card>
  );
};
