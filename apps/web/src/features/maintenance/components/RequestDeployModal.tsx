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
  status?: string;
}

export interface ExistingAppOption {
  id: string;
  name: string;
  app_url?: string;
}

export interface RequestDeployModalProps {
  isOpen: boolean;
  onClose: () => void;
  doneProjects?: DoneProjectOption[];
  activeProjects?: DoneProjectOption[];
  existingApps?: ExistingAppOption[];
  initialProjectId?: string;
  initialProjectTitle?: string;
  initialTier?: MaintenanceTier;
  onSubmit: (payload: CreateDeployRequestPayload) => Promise<unknown>;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

function extractHostname(url?: string): string {
  if (!url) return '';
  try {
    return new URL(url.startsWith('http') ? url : `https://${url}`).hostname;
  } catch {
    return '';
  }
}

const OTHER_APP_VALUE = '__other__';

interface AppSelectOption {
  value: string;
  label: string;
  requestRef: string;
  domain: string;
}

export function RequestDeployModal({
  isOpen,
  onClose,
  doneProjects = [],
  activeProjects = [],
  existingApps = [],
  initialProjectId = '',
  initialProjectTitle = '',
  initialTier = 'basic',
  onSubmit,
  isSubmitting = false,
  errorMessage,
}: RequestDeployModalProps) {
  const appSelectId = React.useId();
  const customAppNameId = React.useId();
  const tierId = React.useId();
  const specId = React.useId();
  const domainId = React.useId();
  const dateId = React.useId();
  const contactId = React.useId();
  const noteId = React.useId();

  const appOptions = React.useMemo<AppSelectOption[]>(() => {
    const options: AppSelectOption[] = [];
    const seenLabels = new Set<string>();

    const addOption = (opt: AppSelectOption) => {
      const normalized = opt.label.trim().toLowerCase();
      if (!normalized || seenLabels.has(normalized)) return;
      seenLabels.add(normalized);
      options.push({ ...opt, label: opt.label.trim() });
    };

    for (const p of doneProjects) {
      addOption({ value: `project:${p.id}`, label: p.title, requestRef: p.id, domain: '' });
    }
    for (const p of activeProjects) {
      addOption({ value: `project:${p.id}`, label: p.title, requestRef: p.id, domain: '' });
    }
    for (const a of existingApps) {
      addOption({
        value: `app:${a.id}`,
        label: a.name,
        requestRef: '',
        domain: extractHostname(a.app_url),
      });
    }
    return options;
  }, [doneProjects, activeProjects, existingApps]);

  const [selectedChoice, setSelectedChoice] = React.useState<string>(OTHER_APP_VALUE);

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
    if (!isOpen) return;

    const matchedInitial = initialProjectId
      ? appOptions.find((opt) => opt.value === `project:${initialProjectId}`)
      : undefined;
    const defaultOption = matchedInitial ?? (initialProjectTitle ? undefined : appOptions[0]);

    const nextChoice = defaultOption ? defaultOption.value : OTHER_APP_VALUE;
    setSelectedChoice(nextChoice);

    reset({
      request_ref: defaultOption ? defaultOption.requestRef : initialProjectId,
      request_title_snapshot: defaultOption ? (defaultOption.requestRef ? defaultOption.label : '') : initialProjectTitle,
      app_name: defaultOption ? defaultOption.label : initialProjectTitle,
      hosting_type: 'gilabs',
      requested_tier: initialTier,
      requested_spec:
        initialTier === 'static' ? CLIENT_SPEC_PRESETS[0] : CLIENT_SPEC_PRESETS[1],
      domain: defaultOption?.domain || '',
      target_go_live_date: '',
      emergency_contact: '',
      client_note: '',
    });
  }, [initialProjectId, initialProjectTitle, initialTier, isOpen, reset, appOptions.length]);

  const currentDomain = watch('domain') || '';
  const isCustomName = selectedChoice === OTHER_APP_VALUE || appOptions.length === 0;

  const handleChoiceChange = (value: string) => {
    setSelectedChoice(value);
    if (value === OTHER_APP_VALUE) {
      setValue('request_ref', '', { shouldDirty: true });
      setValue('request_title_snapshot', '', { shouldDirty: true });
      setValue('app_name', '', { shouldDirty: true });
      return;
    }

    const matched = appOptions.find((opt) => opt.value === value);
    if (!matched) return;

    setValue('request_ref', matched.requestRef, { shouldDirty: true });
    setValue('request_title_snapshot', matched.requestRef ? matched.label : '', { shouldDirty: true });
    setValue('app_name', matched.label, { shouldDirty: true, shouldValidate: true });
    if (!currentDomain && matched.domain) {
      setValue('domain', matched.domain, { shouldDirty: true });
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
        <div className="space-y-2">
          <label
            htmlFor={appOptions.length > 0 ? appSelectId : customAppNameId}
            className="block text-xs font-medium text-foreground"
          >
            Nama Aplikasi <span aria-hidden="true">*</span>
          </label>
          {appOptions.length > 0 && (
            <select
              id={appSelectId}
              value={selectedChoice}
              onChange={(e) => handleChoiceChange(e.target.value)}
              className="native-select w-full"
            >
              {appOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              <option value={OTHER_APP_VALUE}>Lainnya</option>
            </select>
          )}
          {isCustomName && (
            <Input
              id={customAppNameId}
              autoFocus
              aria-label="Nama aplikasi baru"
              placeholder="Contoh: Portal Kasir Utama"
              aria-invalid={Boolean(errors.app_name)}
              {...register('app_name')}
            />
          )}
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
