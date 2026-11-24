import * as React from 'react';
import type { RequestItem } from '../types/request.types';
import { Card } from '@/shared/ui/card';
import { Badge } from '@/shared/ui/badge';
import { StatusPill } from '@/shared/ui/status-pill';
import {
  KIND_LABELS,
  PRIORITY_LABELS,
  getPriorityBadgeVariant,
  formatRequestNumber,
} from '../utils/status.utils';
import { formatDate } from '@/shared/lib/format';

export interface RequestCardProps {
  request: RequestItem;
  onClick: () => void;
}

export const RequestCard: React.FC<RequestCardProps> = ({ request, onClick }) => {
  return (
    <Card
      className="p-3.5 bg-surface-raised border border-border hover:border-border-strong cursor-pointer transition-all duration-200 active:scale-[0.98] space-y-2.5 focus-visible:ring-2 focus-visible:ring-focus-ring"
      tabIndex={0}
      role="button"
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      aria-label={`Lihat detail request ${formatRequestNumber(request.request_number)}: ${request.title}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold text-text-muted">
          {formatRequestNumber(request.request_number)}
        </span>
        <Badge variant={getPriorityBadgeVariant(request.priority)}>
          {PRIORITY_LABELS[request.priority]}
        </Badge>
      </div>

      <h4 className="text-sm font-semibold text-text line-clamp-2 leading-snug">
        {request.title}
      </h4>

      <div className="flex items-center justify-between gap-2 pt-1 border-t border-border-subtle text-xs text-text-muted">
        <StatusPill status="neutral">{KIND_LABELS[request.kind]}</StatusPill>
        <span className="truncate max-w-32" title={request.requested_by_name}>
          {formatDate(request.created_at)}
        </span>
      </div>
    </Card>
  );
};
