import * as React from 'react';
import type {
  RequestDetail,
  RequestStatusHistory,
  RequestComment,
  RequestStatus,
} from '../types/request.types';
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogContent,
} from '@/shared/ui/dialog';
import { Badge } from '@/shared/ui/badge';
import { StatusPill } from '@/shared/ui/status-pill';
import { Tabs, TabList, TabTrigger, TabPanel } from '@/shared/ui/tabs';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { FormField, FieldLabel, FieldError } from '@/shared/ui/form-field';
import { Textarea } from '@/shared/ui/textarea';
import { Button } from '@/shared/ui/button';
import { ActionButtons } from './ActionButtons';
import { RequestTimeline } from './RequestTimeline';
import { RequestComments } from './RequestComments';
import {
  STATUS_LABELS,
  KIND_LABELS,
  PRIORITY_LABELS,
  getStatusBadgeVariant,
  getPriorityBadgeVariant,
  formatRequestNumber,
} from '../utils/status.utils';
import { formatDate } from '@/shared/lib/format';

export interface RequestDetailViewProps {
  isOpen: boolean;
  onClose: () => void;
  request: RequestDetail | null;
  history: RequestStatusHistory[];
  comments: RequestComment[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string | null;
  onTransition: (targetStatus: RequestStatus, notes?: string) => Promise<void> | void;
  onEdit: () => void;
  onAddComment: (data: { body: string; is_internal?: boolean }) => Promise<void> | void;
  isTransitioning: boolean;
  isAddingComment: boolean;
  transitionError?: string | null;
  commentError?: string | null;
  isStaff: boolean;
  canEdit: boolean;
  isSlotFull?: boolean;
}

export const RequestDetailView: React.FC<RequestDetailViewProps> = ({
  isOpen,
  onClose,
  request,
  history,
  comments,
  isLoading,
  isError: _isError,
  errorMessage: _errorMessage,
  onTransition,
  onEdit,
  onAddComment,
  isTransitioning,
  isAddingComment,
  transitionError,
  commentError,
  isStaff,
  canEdit,
  isSlotFull = false,
}) => {
  const [activeTab, setActiveTab] = React.useState('details');
  const [isRevisionOpen, setIsRevisionOpen] = React.useState(false);
  const [revisionNotes, setRevisionNotes] = React.useState('');
  const [revisionError, setRevisionError] = React.useState<string | null>(null);
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = React.useState(false);

  if (!isOpen || !request) return null;

  const isSlotFullError =
    transitionError?.includes('BACKLOG_SLOT_FULL') ||
    transitionError?.toLowerCase().includes('slot') ||
    transitionError?.toLowerCase().includes('kapasitas');

  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revisionNotes.trim() || revisionNotes.trim().length < 5) {
      setRevisionError('Catatan revisi minimal 5 karakter');
      return;
    }
    setRevisionError(null);
    await onTransition('active', revisionNotes.trim());
    setIsRevisionOpen(false);
    setRevisionNotes('');
  };

  const handleConfirmCancel = async () => {
    await onTransition('cancelled');
    setIsCancelConfirmOpen(false);
  };

  return (
    <>
      <Dialog
        isOpen={isOpen}
        onClose={onClose}
        size="xl"
        aria-labelledby="request-detail-title"
      >
        <DialogHeader className="border-b border-border pb-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-text-muted">
                {formatRequestNumber(request.request_number)}
              </span>
              <StatusPill status="neutral">{KIND_LABELS[request.kind]}</StatusPill>
              <Badge variant={getPriorityBadgeVariant(request.priority)}>
                {PRIORITY_LABELS[request.priority]}
              </Badge>
              <Badge variant={getStatusBadgeVariant(request.status)}>
                {STATUS_LABELS[request.status]}
              </Badge>
            </div>

            <ActionButtons
              request={request}
              isStaff={isStaff}
              canEdit={canEdit}
              isSlotFull={isSlotFull}
              isTransitioning={isTransitioning}
              onTransition={onTransition}
              onRequestRevision={() => setIsRevisionOpen(true)}
              onEdit={onEdit}
              onCancelRequest={() => setIsCancelConfirmOpen(true)}
            />
          </div>

          <DialogTitle id="request-detail-title" className="text-xl font-bold text-text">
            {request.title}
          </DialogTitle>

          {/* Friendly BACKLOG_SLOT_FULL banner */}
          {transitionError && (
            <div
              role="alert"
              className="p-3 text-xs rounded-md bg-danger-subtle text-danger border border-danger/20 flex items-start gap-2"
            >
              <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <div>
                <span className="font-semibold block">
                  {isSlotFullError
                    ? 'Kapasitas Pengerjaan Aktif Penuh'
                    : 'Gagal Memperbarui Status'}
                </span>
                <p>
                  {isSlotFullError
                    ? 'Kapasitas slot pengerjaan aktif organisasi Anda saat ini telah mencapai batas maksimal. Selesaikan request yang sedang berjalan atau upgrade paket untuk menambah kapasitas.'
                    : transitionError}
                </p>
              </div>
            </div>
          )}
        </DialogHeader>

        <DialogContent className="overflow-y-auto pr-1">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabList>
              <TabTrigger value="details">Rincian</TabTrigger>
              <TabTrigger value="comments">
                Diskusi ({comments.length})
              </TabTrigger>
              <TabTrigger value="timeline">
                Riwayat Status ({history.length})
              </TabTrigger>
            </TabList>

            {/* TAB 1: Rincian */}
            <TabPanel value="details" className="space-y-6">
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Deskripsi Kebutuhan
                </h4>
                <div className="p-4 rounded-lg bg-surface-raised border border-border text-sm text-text whitespace-pre-wrap leading-relaxed">
                  {request.description}
                </div>
              </div>

              {request.acceptance_criteria && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Kriteria Penerimaan (Acceptance Criteria)
                  </h4>
                  <div className="p-4 rounded-lg bg-surface-raised border border-border text-sm text-text whitespace-pre-wrap leading-relaxed">
                    {request.acceptance_criteria}
                  </div>
                </div>
              )}

              {/* Metadata Info Grid */}
              <div className="space-y-2 pt-2 border-t border-border">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Informasi Tambahan
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-lg bg-surface-raised border border-border text-xs">
                  <div>
                    <span className="text-text-muted block">Pemohon</span>
                    <span className="font-medium text-text mt-0.5 block truncate">
                      {request.requested_by_name}
                    </span>
                  </div>
                  <div>
                    <span className="text-text-muted block">Tanggal Dibuat</span>
                    <span className="font-medium text-text mt-0.5 block">
                      {formatDate(request.created_at)}
                    </span>
                  </div>
                  <div>
                    <span className="text-text-muted block">Mulai Dikerjakan</span>
                    <span className="font-medium text-text mt-0.5 block">
                      {request.started_at ? formatDate(request.started_at) : 'Belum dimulai'}
                    </span>
                  </div>
                  <div>
                    <span className="text-text-muted block">Selesai Pada</span>
                    <span className="font-medium text-text mt-0.5 block">
                      {request.done_at ? formatDate(request.done_at) : '-'}
                    </span>
                  </div>
                </div>
              </div>
            </TabPanel>

            {/* TAB 2: Diskusi & Komentar */}
            <TabPanel value="comments">
              <RequestComments
                comments={comments}
                isLoading={isLoading}
                onAddComment={onAddComment}
                isAdding={isAddingComment}
                addError={commentError}
                isStaff={isStaff}
              />
            </TabPanel>

            {/* TAB 3: Riwayat Status */}
            <TabPanel value="timeline">
              <RequestTimeline history={history} isLoading={isLoading} />
            </TabPanel>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Revision Notes Modal */}
      <Dialog
        isOpen={isRevisionOpen}
        onClose={() => {
          setIsRevisionOpen(false);
          setRevisionError(null);
        }}
        size="md"
        aria-labelledby="revision-modal-title"
      >
        <form onSubmit={handleRevisionSubmit}>
          <DialogHeader>
            <DialogTitle id="revision-modal-title">Minta Revisi Pekerjaan</DialogTitle>
          </DialogHeader>
          <DialogContent className="space-y-3">
            <p className="text-xs text-text-muted">
              Sampaikan catatan revisi dan perbaikan yang diperlukan kepada tim engineering. Status request akan dikembalikan ke status <strong>Aktif</strong>.
            </p>
            <FormField isRequired isError={Boolean(revisionError)}>
              <FieldLabel>Catatan Revisi</FieldLabel>
              <Textarea
                rows={4}
                placeholder="Jelaskan hal-hal yang belum sesuai dengan kriteria penerimaan..."
                value={revisionNotes}
                onChange={(e) => setRevisionNotes(e.target.value)}
                isError={Boolean(revisionError)}
              />
              {revisionError && <FieldError>{revisionError}</FieldError>}
            </FormField>
          </DialogContent>
          <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setIsRevisionOpen(false);
                setRevisionError(null);
              }}
              disabled={isTransitioning}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isTransitioning}
              loadingText="Mengirim Revisi..."
            >
              Kirim Revisi
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Cancel Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isCancelConfirmOpen}
        onClose={() => setIsCancelConfirmOpen(false)}
        onConfirm={handleConfirmCancel}
        title="Batalkan Request?"
        description="Apakah Anda yakin ingin membatalkan request ini? Request yang dibatalkan tidak akan dilanjutkan dalam pengerjaan sprint."
        confirmLabel="Ya, Batalkan Request"
        cancelLabel="Kembali"
        isDestructive={true}
        isLoading={isTransitioning}
      />
    </>
  );
};
