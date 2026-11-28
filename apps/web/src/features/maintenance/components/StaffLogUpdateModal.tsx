import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { updateLogSchema } from '../schemas/maintenance.schema';
import type { CreateUpdateLogPayload, StaffApp } from '../types/maintenance.types';

export interface StaffLogUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  app: StaffApp | null;
  onSubmit: (appId: string, payload: CreateUpdateLogPayload) => Promise<unknown>;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

export function StaffLogUpdateModal({
  isOpen,
  onClose,
  app,
  onSubmit,
  isSubmitting = false,
  errorMessage,
}: StaffLogUpdateModalProps) {
  const kindId = React.useId();
  const verId = React.useId();
  const summaryId = React.useId();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<CreateUpdateLogPayload>({
    resolver: zodResolver(updateLogSchema),
    defaultValues: {
      kind: 'security',
      version_label: app?.current_version ?? '',
      summary: '',
    },
  });

  React.useEffect(() => {
    if (isOpen) {
      reset({
        kind: 'security',
        version_label: app?.current_version ?? '',
        summary: '',
      });
    }
  }, [app?.current_version, isOpen, reset]);

  const submitForm = async (values: CreateUpdateLogPayload) => {
    if (!app) return;
    await onSubmit(app.id, values);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Catat Update"
      description={app ? `Catat aktivitas pemeliharaan untuk ${app.name}.` : undefined}
      preventCloseWhenDirty={isDirty}
    >
      <form onSubmit={handleSubmit(submitForm)} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor={kindId} className="block text-xs font-medium text-foreground">
              Jenis Aktivitas
            </label>
            <select id={kindId} {...register('kind')} className="native-select w-full">
              <option value="feature">Fitur Baru</option>
              <option value="improvement">Peningkatan</option>
              <option value="bugfix">Perbaikan Bug</option>
              <option value="security">Pembaruan Keamanan</option>
              <option value="version">Rilis Versi</option>
              <option value="backup">Uji Backup</option>
              <option value="ssl">Pembaruan SSL/Domain</option>
              <option value="incident">Penanganan Insiden</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor={verId} className="block text-xs font-medium text-foreground">
              Label Versi (Opsional)
            </label>
            <Input
              id={verId}
              placeholder="v1.0.1"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              {...register('version_label')}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={summaryId} className="block text-xs font-medium text-foreground">
            Ringkasan Ramah Klien <span aria-hidden="true">*</span>
          </label>
          <textarea
            id={summaryId}
            autoFocus
            rows={3}
            placeholder="Contoh: Pembaruan paket runtime dan penyesuaian header keamanan."
            aria-invalid={Boolean(errors.summary)}
            className="w-full rounded-xl border border-border bg-surface-raised px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            {...register('summary')}
          />
          {errors.summary && (
            <p role="alert" className="text-xs text-destructive">
              {errors.summary.message}
            </p>
          )}
        </div>

        {errorMessage && (
          <div role="alert" className="rounded-xl bg-danger-subtle px-3 py-2 text-xs text-destructive">
            {errorMessage}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" size="sm" isLoading={isSubmitting}>
            Simpan
          </Button>
        </div>
      </form>
    </Modal>
  );
}
