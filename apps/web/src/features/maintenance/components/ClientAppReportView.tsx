import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Paperclip, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/shared/lib/cn';
import { createAppTicketSchema } from '../schemas/maintenance.schema';
import type {
  AppTicketKind,
  ClientApp,
  CreateAppTicketPayload,
  TicketAttachment,
} from '../types/maintenance.types';

export interface ClientAppReportViewProps {
  app: ClientApp | null;
  initialKind: AppTicketKind;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onUploadMedia: (file: File) => Promise<TicketAttachment>;
  onSubmit: (payload: CreateAppTicketPayload) => Promise<unknown>;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

type FormValues = {
  kind: AppTicketKind;
  title: string;
  description?: string;
};

export function ClientAppReportView({
  app,
  initialKind,
  isLoading,
  isError,
  onRetry,
  onUploadMedia,
  onSubmit,
  isSubmitting = false,
  errorMessage,
}: ClientAppReportViewProps) {
  const titleId = React.useId();
  const descId = React.useId();
  const fileInputId = React.useId();

  const [attachments, setAttachments] = React.useState<TicketAttachment[]>([]);
  const [isUploading, setIsUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(createAppTicketSchema),
    defaultValues: {
      kind: initialKind,
      title: '',
      description: '',
    },
  });

  const selectedKind = watch('kind');

  React.useEffect(() => {
    setValue('kind', initialKind);
  }, [initialKind, setValue]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploadError(null);

    const remaining = Math.max(0, 5 - attachments.length);
    const toUpload = files.slice(0, remaining);
    if (toUpload.length === 0) {
      setUploadError('Maksimal 5 lampiran media per laporan.');
      return;
    }

    setIsUploading(true);
    try {
      const uploaded: TicketAttachment[] = [];
      for (const file of toUpload) {
        const item = await onUploadMedia(file);
        uploaded.push(item);
      }
      setAttachments((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal mengunggah lampiran.');
    } finally {
      setIsUploading(false);
    }
  };

  const removeAttachment = (assetId: string) => {
    setAttachments((prev) => prev.filter((a) => a.asset_id !== assetId));
  };

  const submitForm = async (values: FormValues) => {
    await onSubmit({
      kind: values.kind,
      title: values.title.trim(),
      description: values.description?.trim() || '',
      attachments,
    });
  };

  if (isLoading) {
    return (
      <div className="w-full max-w-xl mx-auto py-6 space-y-5">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !app) {
    return (
      <div className="w-full max-w-xl mx-auto py-8">
        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
          <p className="text-sm font-medium text-foreground">Aplikasi tidak ditemukan.</p>
          <div className="flex items-center justify-center gap-2">
            <Link
              href="/apps"
              className="inline-flex items-center px-3 py-2 rounded-xl bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-9"
            >
              Kembali
            </Link>
            <Button type="button" size="sm" onClick={onRetry}>
              Coba Lagi
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const isBug = selectedKind === 'bug';

  return (
    <div className="w-full max-w-xl mx-auto py-6 space-y-6">
      <div className="space-y-2">
        <Link
          href={`/apps/${app.id}`}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{app.name}</span>
        </Link>

        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            {isBug ? 'Lapor Masalah' : 'Minta Ubah'}
          </h1>
          <p className="text-xs text-muted-foreground">
            {app.name} ({app.current_version || 'v1.0.0'}) · Langsung masuk ke antrean engineer dan tercatat di timeline setelah selesai.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit(submitForm)}
        className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-5"
        noValidate
      >
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-foreground">Jenis Permintaan</span>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Jenis Permintaan">
            {(
              [
                { value: 'bug', label: 'Lapor Masalah' },
                { value: 'improvement', label: 'Minta Ubah' },
              ] as const
            ).map((opt) => {
              const active = selectedKind === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setValue('kind', opt.value, { shouldDirty: true })}
                  className={cn(
                    'px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer min-h-[44px]',
                    active
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-surface-raised text-muted-foreground hover:text-foreground'
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={titleId} className="block text-xs font-medium text-foreground">
            {isBug ? 'Ringkasan Kendala' : 'Judul Perubahan'} <span aria-hidden="true">*</span>
          </label>
          <Input
            id={titleId}
            autoFocus
            placeholder={
              isBug
                ? 'Contoh: Tombol simpan tidak merespons di halaman transaksi'
                : 'Contoh: Tambah filter tanggal pada laporan penjualan'
            }
            aria-invalid={Boolean(errors.title)}
            {...register('title')}
          />
          {errors.title && (
            <p role="alert" className="text-xs text-destructive">
              {errors.title.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor={descId} className="block text-xs font-medium text-foreground">
            Detail Tambahan
          </label>
          <textarea
            id={descId}
            rows={4}
            placeholder={
              isBug
                ? 'Jelaskan langkah kejadian atau halaman yang mengalami kendala...'
                : 'Jelaskan perubahan yang diinginkan secara singkat...'
            }
            aria-invalid={Boolean(errors.description)}
            className="w-full rounded-xl border border-border bg-surface-raised px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            {...register('description')}
          />
          {errors.description && (
            <p role="alert" className="text-xs text-destructive">
              {errors.description.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={fileInputId} className="text-xs font-medium text-foreground">
              Lampiran Media (Opsional)
            </label>
            <span className="text-xs text-muted-foreground">PNG, JPG, WebP, PDF · maks. 5</span>
          </div>

          <label
            htmlFor={fileInputId}
            className={cn(
              'flex items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface-raised/60 px-4 py-3 text-xs text-muted-foreground hover:text-foreground hover:border-border-strong transition-colors cursor-pointer min-h-[44px]',
              (isUploading || attachments.length >= 5) && 'opacity-60 pointer-events-none'
            )}
          >
            <Paperclip className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isUploading ? 'Mengunggah media...' : 'Pilih gambar atau PDF'}</span>
            <input
              id={fileInputId}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,application/pdf"
              disabled={isUploading || attachments.length >= 5}
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
          </label>

          {uploadError && (
            <p role="alert" className="text-xs text-destructive">
              {uploadError}
            </p>
          )}

          {attachments.length > 0 && (
            <ul className="space-y-1.5" aria-label="Daftar lampiran">
              {attachments.map((att) => (
                <li
                  key={att.asset_id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-surface-raised px-3 py-1.5 text-xs"
                >
                  <span className="truncate text-foreground">{att.name}</span>
                  <button
                    type="button"
                    onClick={() => removeAttachment(att.asset_id)}
                    aria-label={`Hapus ${att.name}`}
                    className="p-1 rounded text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {errorMessage && (
          <div role="alert" className="rounded-xl bg-danger-subtle px-3 py-2 text-xs text-destructive">
            {errorMessage}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
          <Link
            href={`/apps/${app.id}`}
            className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-9"
          >
            Batal
          </Link>
          <Button type="submit" size="sm" isLoading={isSubmitting || isUploading}>
            Kirim
          </Button>
        </div>
      </form>
    </div>
  );
}
