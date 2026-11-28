import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { formatIDR } from '@/shared/lib/format';
import { createDeployRequestSchema } from '../schemas/maintenance.schema';
import { CLIENT_SPEC_PRESETS, MAINTENANCE_TIER_CATALOG } from '../utils/pricing';
import type { CreateDeployRequestPayload, MaintenanceTier } from '../types/maintenance.types';

export interface DoneProjectOption {
  id: string;
  title: string;
}

export interface RequestDeployModalProps {
  isOpen: boolean;
  onClose: () => void;
  doneProjects?: DoneProjectOption[];
  initialProjectId?: string;
  initialProjectTitle?: string;
  initialTier?: MaintenanceTier;
  onSubmit: (payload: CreateDeployRequestPayload) => Promise<unknown>;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

export function RequestDeployModal({
  isOpen,
  onClose,
  doneProjects = [],
  initialProjectId = '',
  initialProjectTitle = '',
  initialTier = 'basic',
  onSubmit,
  isSubmitting = false,
  errorMessage,
}: RequestDeployModalProps) {
  const projectSelectId = React.useId();
  const appNameId = React.useId();
  const tierId = React.useId();
  const specId = React.useId();
  const domainId = React.useId();
  const dateId = React.useId();
  const contactId = React.useId();
  const noteId = React.useId();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = useForm<CreateDeployRequestPayload>({
    resolver: zodResolver(createDeployRequestSchema),
    defaultValues: {
      request_ref: initialProjectId,
      request_title_snapshot: initialProjectTitle,
      app_name: initialProjectTitle,
      hosting_type: 'gilabs',
      requested_tier: initialTier,
      requested_spec: CLIENT_SPEC_PRESETS[1],
      domain: '',
      target_go_live_date: '',
      emergency_contact: '',
      client_note: '',
    },
  });

  React.useEffect(() => {
    if (isOpen) {
      reset({
        request_ref: initialProjectId,
        request_title_snapshot: initialProjectTitle,
        app_name: initialProjectTitle,
        hosting_type: 'gilabs',
        requested_tier: initialTier,
        requested_spec:
          initialTier === 'static' ? CLIENT_SPEC_PRESETS[0] : CLIENT_SPEC_PRESETS[1],
        domain: '',
        target_go_live_date: '',
        emergency_contact: '',
        client_note: '',
      });
    }
  }, [initialProjectId, initialProjectTitle, initialTier, isOpen, reset]);

  const selectedRef = watch('request_ref') || '';

  const handleProjectChange = (projectId: string) => {
    const matched = doneProjects.find((p) => p.id === projectId);
    setValue('request_ref', projectId, { shouldDirty: true });
    setValue('request_title_snapshot', matched?.title || '', { shouldDirty: true });
    if (matched?.title) {
      setValue('app_name', matched.title, { shouldDirty: true });
    }
  };

  const submitForm = async (values: CreateDeployRequestPayload) => {
    await onSubmit(values);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Ajukan Deploy"
      description="Pilih paket maintenance, spesifikasi kapasitas, dan informasi domain aplikasi Anda."
      preventCloseWhenDirty={isDirty}
      className="max-w-xl"
    >
      <form onSubmit={handleSubmit(submitForm)} className="space-y-4" noValidate>
        {doneProjects.length > 0 && (
          <div className="space-y-1.5">
            <label htmlFor={projectSelectId} className="block text-xs font-medium text-foreground">
              Dari Project Selesai (Opsional)
            </label>
            <select
              id={projectSelectId}
              value={selectedRef}
              onChange={(e) => handleProjectChange(e.target.value)}
              className="native-select w-full"
            >
              <option value="">Aplikasi baru / di luar daftar</option>
              {doneProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor={appNameId} className="block text-xs font-medium text-foreground">
            Nama Aplikasi <span aria-hidden="true">*</span>
          </label>
          <Input
            id={appNameId}
            autoFocus
            placeholder="Contoh: Portal Kasir Utama"
            aria-invalid={Boolean(errors.app_name)}
            {...register('app_name')}
          />
          {errors.app_name && (
            <p role="alert" className="text-xs text-destructive">
              {errors.app_name.message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor={tierId} className="block text-xs font-medium text-foreground">
              Paket Maintenance
            </label>
            <select
              id={tierId}
              {...register('requested_tier')}
              className="native-select w-full"
            >
              {MAINTENANCE_TIER_CATALOG.map((t) => {
                const suffix = t.billing_cycle === 'yearly' ? '/thn' : '/bln';
                const maxText = t.is_open_ended_max
                  ? `${formatIDR(t.max_monthly_idr)}+`
                  : formatIDR(t.max_monthly_idr);
                return (
                  <option key={t.code} value={t.code}>
                    {t.tier_label} · {t.name} ({formatIDR(t.min_monthly_idr)} - {maxText}
                    {suffix})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor={specId} className="block text-xs font-medium text-foreground">
              Pilihan Spesifikasi / Kapasitas
            </label>
            <select
              id={specId}
              {...register('requested_spec')}
              className="native-select w-full"
            >
              {CLIENT_SPEC_PRESETS.map((preset) => (
                <option key={preset} value={preset}>
                  {preset}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset className="space-y-1.5">
          <legend className="text-xs font-medium text-foreground">Lokasi Hosting</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <label className="flex items-center gap-2 rounded-xl border border-border bg-surface-raised px-3 py-2.5 text-xs cursor-pointer">
              <input
                type="radio"
                value="gilabs"
                {...register('hosting_type')}
                className="cursor-pointer"
              />
              <span>Dikelola GiLabs</span>
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-border bg-surface-raised px-3 py-2.5 text-xs cursor-pointer">
              <input
                type="radio"
                value="client"
                {...register('hosting_type')}
                className="cursor-pointer"
              />
              <span>Server Milik Klien</span>
            </label>
          </div>
        </fieldset>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor={domainId} className="block text-xs font-medium text-foreground">
              Domain Utama
            </label>
            <Input
              id={domainId}
              placeholder="app.perusahaan.id"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              {...register('domain')}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor={dateId} className="block text-xs font-medium text-foreground">
              Target Tanggal Tayang
            </label>
            <Input id={dateId} type="date" {...register('target_go_live_date')} />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={contactId} className="block text-xs font-medium text-foreground">
            Kontak Darurat (WhatsApp / Email) <span aria-hidden="true">*</span>
          </label>
          <Input
            id={contactId}
            placeholder="081234567890"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={Boolean(errors.emergency_contact)}
            {...register('emergency_contact')}
          />
          {errors.emergency_contact && (
            <p role="alert" className="text-xs text-destructive">
              {errors.emergency_contact.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor={noteId} className="block text-xs font-medium text-foreground">
            Catatan Tambahan
          </label>
          <textarea
            id={noteId}
            rows={3}
            placeholder="Kebutuhan kapasitas khusus, trafik, atau akses server..."
            className="w-full rounded-xl border border-border bg-surface-raised px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            {...register('client_note')}
          />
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
            Kirim Pengajuan
          </Button>
        </div>
      </form>
    </Modal>
  );
}
