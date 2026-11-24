import * as React from 'react';
import type { RequestItem, RequestStatus } from '../types/request.types';
import { Button } from '@/shared/ui/button';

export interface ActionButtonsProps {
  request: RequestItem;
  isStaff: boolean;
  canEdit: boolean;
  isSlotFull?: boolean;
  isTransitioning: boolean;
  onTransition: (targetStatus: RequestStatus, notes?: string) => void;
  onRequestRevision: () => void;
  onEdit: () => void;
  onCancelRequest: () => void;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({
  request,
  isStaff,
  canEdit,
  isSlotFull = false,
  isTransitioning,
  onTransition,
  onRequestRevision,
  onEdit,
  onCancelRequest,
}) => {
  const { status } = request;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Edit button: allowed for client/staff only during inbox */}
      {canEdit && status === 'inbox' && (
        <Button
          variant="outline"
          size="sm"
          onClick={onEdit}
          disabled={isTransitioning}
          className="cursor-pointer"
        >
          <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
            />
          </svg>
          Ubah Request
        </Button>
      )}

      {/* Client & Staff: in_review actions */}
      {status === 'in_review' && (
        <>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onTransition('done')}
            isLoading={isTransitioning}
            loadingText="Menyelesaikan..."
            className="cursor-pointer"
          >
            <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
            Terima & Selesaikan
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onRequestRevision}
            disabled={isTransitioning}
            className="cursor-pointer text-warning border-warning/40 hover:bg-warning-subtle"
          >
            <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            Minta Revisi
          </Button>
        </>
      )}

      {/* Staff-only transitions */}
      {isStaff && (
        <>
          {status === 'inbox' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => onTransition('planned')}
              isLoading={isTransitioning}
              loadingText="Memproses..."
              className="cursor-pointer"
            >
              Rencanakan
            </Button>
          )}

          {status === 'planned' && (
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => onTransition('active')}
                disabled={isSlotFull || isTransitioning}
                isLoading={isTransitioning}
                loadingText="Mengaktifkan..."
                title={isSlotFull ? 'Slot kapasitas aktif organisasi penuh' : undefined}
                className="cursor-pointer"
              >
                Mulai Kerjakan (Aktifkan)
              </Button>
              {isSlotFull && (
                <span className="text-xs text-danger font-medium">Slot penuh</span>
              )}
            </div>
          )}

          {status === 'active' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => onTransition('in_review')}
              isLoading={isTransitioning}
              loadingText="Mengirim..."
              className="cursor-pointer"
            >
              Kirim ke Review
            </Button>
          )}

          {status === 'parked' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onTransition('planned')}
              isLoading={isTransitioning}
              loadingText="Mengembalikan..."
              className="cursor-pointer"
            >
              Kembalikan ke Terencana
            </Button>
          )}

          {/* Any status except parked, done, cancelled can be parked */}
          {status !== 'parked' && status !== 'done' && status !== 'cancelled' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onTransition('parked')}
              disabled={isTransitioning}
              className="cursor-pointer text-text-muted hover:text-text"
            >
              Parkir
            </Button>
          )}
        </>
      )}

      {/* Cancel action: allowed during inbox or planned */}
      {(status === 'inbox' || status === 'planned') && (
        <Button
          variant="outline"
          size="sm"
          onClick={onCancelRequest}
          disabled={isTransitioning}
          className="cursor-pointer text-danger border-danger/30 hover:bg-danger-subtle"
        >
          Batalkan Request
        </Button>
      )}
    </div>
  );
};
