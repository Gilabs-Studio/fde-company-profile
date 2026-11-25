import * as React from 'react';
import type { Invoice } from '../types/billing.types';
import { Dialog } from '@/shared/ui/dialog';
import { Button } from '@/shared/ui/button';
import { MAX_FILE_SIZE, ACCEPTED_FILE_TYPES } from '../schemas/billing.schema';
import { formatRupiah } from '@/shared/lib/format';

export interface PaymentUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
  onUpload: (file: File) => Promise<void>;
  isUploading: boolean;
  uploadProgress?: number;
  uploadError?: string | null;
}

export const PaymentUploadModal: React.FC<PaymentUploadModalProps> = ({
  isOpen,
  onClose,
  invoice,
  onUpload,
  isUploading,
  uploadProgress = 0,
  uploadError,
}) => {
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [isDragOver, setIsDragOver] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Reset state when modal closes
  React.useEffect(() => {
    if (!isOpen) {
      setSelectedFile(null);
      setValidationError(null);
      setIsDragOver(false);
    }
  }, [isOpen]);

  const validateAndSetFile = (file: File) => {
    setValidationError(null);

    if (file.size > MAX_FILE_SIZE) {
      setValidationError('Ukuran berkas melebihi batas maksimal 5 MB.');
      return;
    }

    if (!ACCEPTED_FILE_TYPES.includes(file.type)) {
      setValidationError('Format berkas tidak didukung. Harap pilih berkas PNG, JPG, JPEG, atau PDF.');
      return;
    }

    setSelectedFile(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || isUploading) return;
    try {
      await onUpload(selectedFile);
      onClose();
    } catch {
      // Error ditangani oleh prop uploadError dari hook
    }
  };

  if (!invoice) return null;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={isUploading ? () => {} : onClose}
      size="md"
      aria-labelledby="upload-proof-title"
      aria-describedby="upload-proof-desc"
    >
      <div className="p-6 space-y-5">
        <div>
          <h2 id="upload-proof-title" className="text-lg font-bold text-text">
            Unggah Bukti Pembayaran
          </h2>
          <p id="upload-proof-desc" className="text-xs text-text-muted mt-1">
            Tagihan <span className="font-mono font-semibold text-text">{invoice.number}</span> senilai{' '}
            <span className="font-bold text-primary">{formatRupiah(invoice.total)}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Area Drag & Drop Berkas */}
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer min-h-36 flex flex-col items-center justify-center gap-2 ${
              isDragOver
                ? 'border-primary bg-primary/5'
                : 'border-border hover:border-primary/50 bg-surface-raised'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf"
              onChange={handleFileChange}
              className="hidden"
              disabled={isUploading}
            />

            {selectedFile ? (
              <div className="space-y-1">
                <span className="text-sm font-semibold text-text block truncate max-w-xs">
                  {selectedFile.name}
                </span>
                <span className="text-xs text-text-muted block">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </span>
                <span className="text-xs text-primary underline block cursor-pointer">
                  Klik untuk mengganti berkas
                </span>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-sm font-medium text-text">
                  Tarik berkas ke sini atau <span className="text-primary underline">pilih dari perangkat</span>
                </p>
                <p className="text-xs text-text-subtle">
                  Format yang didukung: PNG, JPG, JPEG, PDF (Maks. 5 MB)
                </p>
              </div>
            )}
          </div>

          {/* Validasi Error Klien */}
          {validationError && (
            <div className="rounded-lg border border-danger/30 bg-danger-subtle p-3 text-xs text-danger">
              {validationError}
            </div>
          )}

          {/* Error dari API Server */}
          {uploadError && (
            <div className="rounded-lg border border-danger/30 bg-danger-subtle p-3 text-xs text-danger">
              {uploadError}
            </div>
          )}

          {/* Indikator Kemajuan Upload (Semantic HTML5 Progress) */}
          {isUploading && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-text-muted">
                <span>Mengunggah bukti transfer...</span>
                <span>{uploadProgress}%</span>
              </div>
              <progress
                value={uploadProgress}
                max={100}
                aria-label="Kemajuan unggah bukti transfer"
                className="w-full h-2 rounded-full overflow-hidden accent-primary"
              />
            </div>
          )}

          {/* Tombol Aksi */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isUploading}
              className="cursor-pointer min-h-[44px]"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={!selectedFile || isUploading}
              className="cursor-pointer min-h-[44px]"
            >
              {isUploading ? 'Sedang Mengunggah...' : 'Kirim Bukti Pembayaran'}
            </Button>
          </div>
        </form>
      </div>
    </Dialog>
  );
};

PaymentUploadModal.displayName = 'PaymentUploadModal';
