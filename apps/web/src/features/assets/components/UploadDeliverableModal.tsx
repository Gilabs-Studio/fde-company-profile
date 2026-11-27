import * as React from 'react';
import { FileArchive, ImagePlus, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { FileUploadPreview } from '@/shared/ui/file-preview';
import { cn } from '@/shared/lib/cn';
import type {
  AssetCategory,
  AssetFolderSummary,
  AssetRetentionPolicy,
  UploadAssetPayload,
} from '../types/assets.types';

export interface UploadDeliverableProjectOption {
  id: string;
  title: string;
  org_id?: string;
}

export interface UploadDeliverableModalProps {
  isOpen: boolean;
  isStaff: boolean;
  initialCategory?: AssetCategory;
  defaultOrgId?: string;
  defaultRequestRef?: string;
  orgOptions?: AssetFolderSummary[];
  projectOptions?: UploadDeliverableProjectOption[];
  policy?: AssetRetentionPolicy;
  isUploading: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSubmit: (payload: UploadAssetPayload) => Promise<unknown> | void;
}

export function UploadDeliverableModal({
  isOpen,
  isStaff,
  initialCategory = 'source_code',
  defaultOrgId = '',
  defaultRequestRef = '',
  orgOptions = [],
  projectOptions = [],
  isUploading,
  errorMessage,
  onClose,
  onSubmit,
}: UploadDeliverableModalProps) {
  const [category, setCategory] = React.useState<AssetCategory>(
    isStaff ? initialCategory : 'client_reference'
  );
  const [orgId, setOrgId] = React.useState(defaultOrgId);
  const [requestRef, setRequestRef] = React.useState(defaultRequestRef);
  const [versionLabel, setVersionLabel] = React.useState('');
  const [note, setNote] = React.useState('');
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [isDraggingFile, setIsDraggingFile] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    setCategory(isStaff ? initialCategory : 'client_reference');
    setOrgId(defaultOrgId || orgOptions[0]?.org_id || '');
    setRequestRef(defaultRequestRef);
    setVersionLabel('');
    setNote('');
    setSelectedFile(null);
    setLocalError(null);
  }, [defaultOrgId, defaultRequestRef, initialCategory, isOpen, isStaff, orgOptions]);

  const filteredProjects = React.useMemo(() => {
    if (!isStaff || !orgId) return projectOptions;
    return projectOptions.filter((p) => !p.org_id || p.org_id === orgId);
  }, [isStaff, orgId, projectOptions]);

  const selectedProjectTitle =
    filteredProjects.find((p) => p.id === requestRef)?.title || '';

  const isSource = category === 'source_code';

  const handlePaste = (e: React.ClipboardEvent) => {
    if (isSource) return;
    const item = Array.from(e.clipboardData.items).find((it) =>
      it.type.startsWith('image/')
    );
    if (!item) return;
    const pasted = item.getAsFile();
    if (pasted) {
      setSelectedFile(pasted);
      setLocalError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setLocalError('Pilih berkas terlebih dahulu.');
      return;
    }
    if (isStaff && !orgId) {
      setLocalError('Pilih klien terlebih dahulu.');
      return;
    }
    setLocalError(null);
    await onSubmit({
      file: selectedFile,
      category,
      org_id: isStaff ? orgId : undefined,
      request_ref: requestRef || undefined,
      request_title_snapshot: selectedProjectTitle || undefined,
      version_label: versionLabel.trim() || undefined,
      note: note.trim() || undefined,
    });
  };

  const selectClass =
    'flex h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isSource ? 'Deliver Source Code' : 'Unggah Media'}
    >
      <form onSubmit={handleSubmit} onPaste={handlePaste} className="space-y-3">
        {(localError || errorMessage) && (
          <p role="alert" className="p-2.5 rounded-lg bg-danger-subtle text-destructive text-xs">
            {localError || errorMessage}
          </p>
        )}

        {isStaff && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label htmlFor="upload-asset-category" className="block text-xs font-medium text-foreground">
                Kategori
              </label>
              <select
                id="upload-asset-category"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value as AssetCategory);
                  setSelectedFile(null);
                }}
                className={selectClass}
              >
                <option value="source_code">Source Code (90h)</option>
                <option value="feature_proof">Bukti Fitur (30h)</option>
                <option value="client_reference">Media Referensi (30h)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="upload-asset-org" className="block text-xs font-medium text-foreground">
                Klien
              </label>
              <select
                id="upload-asset-org"
                value={orgId}
                onChange={(e) => {
                  setOrgId(e.target.value);
                  setRequestRef('');
                }}
                className={selectClass}
              >
                <option value="">Pilih klien...</option>
                {orgOptions.map((o) => (
                  <option key={o.org_id || o.key} value={o.org_id || o.key}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label htmlFor="upload-asset-project" className="block text-xs font-medium text-foreground">
              Project
            </label>
            <select
              id="upload-asset-project"
              value={requestRef}
              onChange={(e) => setRequestRef(e.target.value)}
              className={selectClass}
            >
              <option value="">Umum</option>
              {filteredProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          {isSource && (
            <div className="space-y-1">
              <label htmlFor="upload-asset-version" className="block text-xs font-medium text-foreground">
                Versi
              </label>
              <Input
                id="upload-asset-version"
                value={versionLabel}
                onChange={(e) => setVersionLabel(e.target.value)}
                placeholder="v1.0.0"
              />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-foreground">Berkas</span>
          <input
            ref={fileInputRef}
            type="file"
            accept={isSource ? '.zip,.tar.gz,.gz,.pdf' : 'image/png,image/jpeg,image/webp'}
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              e.target.value = '';
              setSelectedFile(f);
              setLocalError(null);
            }}
            className="sr-only"
          />
          {selectedFile ? (
            <FileUploadPreview
              file={selectedFile}
              onReplace={() => fileInputRef.current?.click()}
              onRemove={() => setSelectedFile(null)}
            />
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingFile(true);
              }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingFile(false);
                const dropped = e.dataTransfer.files?.[0] ?? null;
                if (dropped) {
                  setSelectedFile(dropped);
                  setLocalError(null);
                }
              }}
              className={cn(
                'w-full rounded-xl border border-dashed bg-surface-raised/60 hover:bg-muted/40 p-4 text-center transition-colors cursor-pointer space-y-1',
                isDraggingFile ? 'border-primary bg-muted/60' : 'border-border-strong'
              )}
            >
              <div className="flex justify-center text-muted-foreground">
                {isSource ? (
                  <FileArchive className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <ImagePlus className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div className="text-xs font-medium text-foreground">
                {isSource
                  ? 'Pilih atau jatuhkan arsip .zip / .tar.gz / .pdf'
                  : 'Pilih, jatuhkan, atau tempel gambar (Ctrl+V)'}
              </div>
            </button>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor="upload-asset-note" className="block text-xs font-medium text-foreground">
            Catatan
          </label>
          <textarea
            id="upload-asset-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan singkat..."
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isUploading}>
            Batal
          </Button>
          <Button type="submit" size="sm" isLoading={isUploading}>
            <Upload className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            <span>Kirim</span>
          </Button>
        </div>
      </form>
    </Modal>
  );
}
