import * as React from 'react';
import type { Payment } from '../types/billing.types';
import { Dialog } from '@/shared/ui/dialog';
import { Button } from '@/shared/ui/button';
import { Textarea } from '@/shared/ui/textarea';
import { StatusPill } from '@/shared/ui/status-pill';
import { formatRupiah, formatDateTime } from '@/shared/lib/format';

export interface StaffPaymentReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: Payment | null;
  onConfirm: (paymentId: string) => Promise<void>;
  onReject: (paymentId: string, reviewNote: string) => Promise<void>;
  onDownloadProof: (paymentId: string) => void;
  isConfirming: boolean;
  isRejecting: boolean;
  reviewError?: string | null;
}

export const StaffPaymentReviewModal: React.FC<StaffPaymentReviewModalProps> = ({
  isOpen,
  onClose,
  payment,
  onConfirm,
  onReject,
  onDownloadProof,
  isConfirming,
  isRejecting,
  reviewError,
}) => {
  const [isRejectMode, setIsRejectMode] = React.useState(false);
  const [rejectNote, setRejectNote] = React.useState('');
  const [noteError, setNoteError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!isOpen) {
      setIsRejectMode(false);
      setRejectNote('');
      setNoteError(null);
    }
  }, [isOpen]);

  if (!payment) return null;

  const handleConfirm = async () => {
    try {
      await onConfirm(payment.id);
      onClose();
    } catch {
      // Handled via props
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNoteError(null);

    const trimmed = rejectNote.trim();
    if (trimmed.length < 5) {
      setNoteError('Catatan penolakan wajib diisi minimal 5 karakter agar klien mengerti alasan penolakan.');
      return;
    }

    try {
      await onReject(payment.id, trimmed);
      onClose();
    } catch {
      // Handled via props
    }
  };

  const isLoading = isConfirming || isRejecting;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={isLoading ? () => {} : onClose}
      size="md"
      aria-labelledby="payment-review-title"
    >
      <div className="p-6 space-y-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 id="payment-review-title" className="text-lg font-bold text-text">
              Tinjau Pembayaran
            </h2>
            <StatusPill status={payment.status === 'confirmed' ? 'active' : payment.status === 'rejected' ? 'danger' : 'pending'}>
              {payment.status === 'confirmed' ? 'Lunas' : payment.status === 'rejected' ? 'Ditolak' : 'Menunggu Review'}
            </StatusPill>
          </div>
          <p className="text-xs text-text-muted mt-1">
            Pembayaran untuk tagihan <span className="font-mono font-semibold text-text">{payment.invoice?.number || payment.invoice_id}</span>
          </p>
        </div>

        {/* Informasi Pembayaran */}
        <div className="rounded-lg border border-border bg-surface-raised p-4 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-text-muted">Nominal Transfer:</span>
            <span className="font-bold text-primary text-sm">{formatRupiah(payment.amount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">Waktu Pembayaran:</span>
            <span className="font-medium text-text">{formatDateTime(payment.paid_date)}</span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-border-subtle">
            <span className="text-text-muted">Berkas Bukti Transfer:</span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onDownloadProof(payment.id)}
              className="cursor-pointer text-xs"
            >
              Unduh & Periksa Berkas
            </Button>
          </div>
        </div>

        {reviewError && (
          <div className="rounded-lg border border-danger/30 bg-danger-subtle p-3 text-xs text-danger">
            {reviewError}
          </div>
        )}

        {/* Form Penolakan jika dalam mode tolak */}
        {isRejectMode ? (
          <form onSubmit={handleRejectSubmit} className="space-y-3 pt-2 border-t border-border">
            <div className="space-y-1">
              <label htmlFor="reject-note" className="text-xs font-semibold text-text">
                Alasan Penolakan Bukti Pembayaran <span className="text-danger">*</span>
              </label>
              <Textarea
                id="reject-note"
                placeholder="Contoh: Bukti transfer tidak mencantumkan nama rekening tujuan atau tidak terbaca jelas."
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                disabled={isLoading}
                rows={3}
                className="w-full text-xs"
                required
              />
              <span className="text-xs text-text-subtle block">
                Catatan ini akan dikirimkan kepada klien sebagai penjelasan.
              </span>
            </div>

            {noteError && (
              <div className="rounded-lg border border-danger/30 bg-danger-subtle p-2 text-xs text-danger">
                {noteError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsRejectMode(false)}
                disabled={isLoading}
                className="cursor-pointer min-h-[44px]"
              >
                Batal Menolak
              </Button>
              <Button
                type="submit"
                variant="destructive"
                size="sm"
                disabled={isLoading}
                className="cursor-pointer min-h-[44px]"
              >
                {isRejecting ? 'Menolak...' : 'Konfirmasi Tolak Pembayaran'}
              </Button>
            </div>
          </form>
        ) : (
          /* Pilihan Aksi Biasa */
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isLoading}
              className="cursor-pointer min-h-[44px]"
            >
              Tutup
            </Button>
            {payment.status === 'pending' && (
              <>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setIsRejectMode(true)}
                  disabled={isLoading}
                  className="cursor-pointer min-h-[44px]"
                >
                  Tolak Pembayaran
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleConfirm}
                  disabled={isLoading}
                  className="cursor-pointer min-h-[44px]"
                >
                  {isConfirming ? 'Mengonfirmasi...' : 'Konfirmasi Pembayaran (Lunas)'}
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
};

StaffPaymentReviewModal.displayName = 'StaffPaymentReviewModal';
