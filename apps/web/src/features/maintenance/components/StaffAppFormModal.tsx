import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { NumericInput } from '@/components/ui/numeric-input';
import { staffAppSchema } from '../schemas/maintenance.schema';
import {
  MAINTENANCE_TIER_CATALOG,
  getBillingPeriodLabel,
  getTierSpec,
} from '../utils/pricing';
import type {
  CreateStaffAppPayload,
  MaintenanceTier,
  ServerItem,
  StaffApp,
  UpdateStaffAppPayload,
} from '../types/maintenance.types';

export interface ClientOrgOption {
  id: string;
  name: string;
}

export interface ClientProjectOption {
  id: string;
  org_id: string;
  title: string;
  status?: string;
}

export interface StaffAppFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  app?: StaffApp | null;
  orgs: ClientOrgOption[];
  servers: ServerItem[];
  existingApps?: StaffApp[];
  existingProjects?: ClientProjectOption[];
  onCreate: (payload: CreateStaffAppPayload) => Promise<unknown>;
  onUpdate: (id: string, payload: UpdateStaffAppPayload) => Promise<unknown>;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

type AppFormValues = {
  org_id: string;
  server_id?: string;
  name: string;
  logo_url?: string;
  app_url?: string;
  repo_url?: string;
  stack?: string;
  hosting_type: 'gilabs' | 'client';
  tier: MaintenanceTier;
  monthly_price_idr: number;
  third_party_cost_idr: number;
  included_hours: number;
  used_hours?: number;
  current_version: string;
  latest_version?: string;
  health_status: 'healthy' | 'attention' | 'incident' | 'maintenance';
  uptime_status: 'up' | 'degraded' | 'down' | 'unknown';
  ssl_expires_at?: string;
  domain_expires_at?: string;
  status?: 'active' | 'paused' | 'archived';
  notes?: string;
};

function toDateInput(iso?: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

export function StaffAppFormModal({
  isOpen,
  onClose,
  app,
  orgs,
  servers,
  existingApps = [],
  existingProjects = [],
  onCreate,
  onUpdate,
  isSubmitting = false,
  errorMessage,
}: StaffAppFormModalProps) {
  const orgIdField = React.useId();
  const existingAppSelectId = React.useId();
  const nameId = React.useId();
  const [selectedNameChoice, setSelectedNameChoice] = React.useState<string>('__other__');
  const appUrlId = React.useId();
  const repoUrlId = React.useId();
  const logoUrlId = React.useId();
  const stackId = React.useId();
  const serverIdField = React.useId();
  const hostingId = React.useId();
  const tierId = React.useId();
  const priceId = React.useId();
  const thirdPartyId = React.useId();
  const incHoursId = React.useId();
  const usedHoursId = React.useId();
  const curVerId = React.useId();
  const latVerId = React.useId();
  const healthId = React.useId();
  const uptimeId = React.useId();
  const sslId = React.useId();
  const domId = React.useId();
  const statusId = React.useId();
  const notesId = React.useId();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<AppFormValues>({
    resolver: zodResolver(staffAppSchema),
    defaultValues: {
      org_id: app?.org_id ?? orgs[0]?.id ?? '',
      server_id: app?.server_id ?? '',
      name: app?.name ?? '',
      logo_url: app?.logo_url ?? '',
      app_url: app?.app_url ?? '',
      repo_url: app?.repo_url ?? '',
      stack: app?.stack ?? '',
      hosting_type: app?.hosting_type ?? 'gilabs',
      tier: app?.tier ?? 'basic',
      monthly_price_idr: app?.monthly_price_idr ?? 1500000,
      third_party_cost_idr: app?.third_party_cost_idr ?? 0,
      included_hours: app?.included_hours ?? 2,
      used_hours: app?.used_hours ?? 0,
      current_version: app?.current_version ?? 'v1.0.0',
      latest_version: app?.latest_version ?? '',
      health_status: app?.health_status ?? 'healthy',
      uptime_status: app?.uptime_status ?? 'up',
      ssl_expires_at: toDateInput(app?.ssl_expires_at),
      domain_expires_at: toDateInput(app?.domain_expires_at),
      status: app?.status ?? 'active',
      notes: app?.notes ?? '',
    },
  });

  React.useEffect(() => {
    if (isOpen) {
      reset({
        org_id: app?.org_id ?? orgs[0]?.id ?? '',
        server_id: app?.server_id ?? '',
        name: app?.name ?? '',
        logo_url: app?.logo_url ?? '',
        app_url: app?.app_url ?? '',
        repo_url: app?.repo_url ?? '',
        stack: app?.stack ?? '',
        hosting_type: app?.hosting_type ?? 'gilabs',
        tier: app?.tier ?? 'basic',
        monthly_price_idr: app?.monthly_price_idr ?? 1500000,
        third_party_cost_idr: app?.third_party_cost_idr ?? 0,
        included_hours: app?.included_hours ?? 2,
        used_hours: app?.used_hours ?? 0,
        current_version: app?.current_version ?? 'v1.0.0',
        latest_version: app?.latest_version ?? '',
        health_status: app?.health_status ?? 'healthy',
        uptime_status: app?.uptime_status ?? 'up',
        ssl_expires_at: toDateInput(app?.ssl_expires_at),
        domain_expires_at: toDateInput(app?.domain_expires_at),
        status: app?.status ?? 'active',
        notes: app?.notes ?? '',
      });
    }
  }, [app, isOpen, orgs, reset]);

  const submitForm = async (values: AppFormValues) => {
    if (app) {
      await onUpdate(app.id, {
        server_id: values.server_id ?? '',
        name: values.name,
        logo_url: values.logo_url ?? '',
        app_url: values.app_url ?? '',
        repo_url: values.repo_url ?? '',
        stack: values.stack ?? '',
        hosting_type: values.hosting_type,
        tier: values.tier,
        monthly_price_idr: Number(values.monthly_price_idr),
        third_party_cost_idr: Number(values.third_party_cost_idr),
        included_hours: Number(values.included_hours),
        used_hours: Number(values.used_hours ?? 0),
        current_version: values.current_version,
        latest_version: values.latest_version ?? '',
        health_status: values.health_status,
        uptime_status: values.uptime_status,
        ssl_expires_at: values.ssl_expires_at ?? '',
        domain_expires_at: values.domain_expires_at ?? '',
        status: values.status ?? 'active',
        notes: values.notes ?? '',
      });
    } else {
      await onCreate({
        org_id: values.org_id,
        server_id: values.server_id || undefined,
        name: values.name,
        logo_url: values.logo_url || undefined,
        app_url: values.app_url || undefined,
        repo_url: values.repo_url || undefined,
        stack: values.stack || undefined,
        hosting_type: values.hosting_type,
        tier: values.tier,
        monthly_price_idr: Number(values.monthly_price_idr),
        third_party_cost_idr: Number(values.third_party_cost_idr),
        included_hours: Number(values.included_hours),
        current_version: values.current_version,
        latest_version: values.latest_version || undefined,
        health_status: values.health_status,
        uptime_status: values.uptime_status,
        ssl_expires_at: values.ssl_expires_at || undefined,
        domain_expires_at: values.domain_expires_at || undefined,
        notes: values.notes || undefined,
      });
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={app ? 'Kelola Aplikasi' : 'Tambah Aplikasi'}
      description="Inventaris teknis aplikasi, paket maintenance, dan node VPS tempat berjalan."
      preventCloseWhenDirty={isDirty}
      className="max-w-2xl"
    >
      <form onSubmit={handleSubmit(submitForm)} className="space-y-3.5" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {!app && (
            <div className="space-y-1">
              <label htmlFor={orgIdField} className="block text-xs font-medium text-foreground">
                Klien <span aria-hidden="true">*</span>
              </label>
              <select id={orgIdField} {...register('org_id')} className="native-select w-full">
                <option value="">Pilih organisasi...</option>
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
              {errors.org_id && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.org_id.message}
                </p>
              )}
            </div>
          )}

          <div className={app ? 'sm:col-span-2 space-y-1' : 'space-y-1.5'}>
            {(() => {
              const selectedOrgId = watch('org_id');
              const orgMatchedApps = selectedOrgId
                ? existingApps.filter((item) => item.org_id === selectedOrgId)
                : existingApps;
              const orgMatchedProjects = selectedOrgId
                ? existingProjects.filter((item) => item.org_id === selectedOrgId)
                : existingProjects;

              const combinedOptions: Array<{
                value: string;
                label: string;
                app_url?: string;
                stack?: string;
              }> = [];
              const seen = new Set<string>();
              for (const item of orgMatchedProjects) {
                const key = item.title.trim().toLowerCase();
                if (!key || seen.has(key)) continue;
                seen.add(key);
                combinedOptions.push({ value: `project:${item.id}`, label: item.title.trim() });
              }
              for (const item of orgMatchedApps) {
                const key = item.name.trim().toLowerCase();
                if (!key || seen.has(key)) continue;
                seen.add(key);
                combinedOptions.push({
                  value: `app:${item.id}`,
                  label: item.name.trim(),
                  app_url: item.app_url,
                  stack: item.stack,
                });
              }

              const showDropdown = !app && combinedOptions.length > 0;
              const isCustom = !showDropdown || selectedNameChoice === '__other__';

              return (
                <>
                  <label
                    htmlFor={showDropdown ? existingAppSelectId : nameId}
                    className="block text-xs font-medium text-foreground"
                  >
                    Nama Aplikasi <span aria-hidden="true">*</span>
                  </label>
                  {showDropdown && (
                    <select
                      id={existingAppSelectId}
                      value={
                        combinedOptions.some((o) => o.value === selectedNameChoice)
                          ? selectedNameChoice
                          : '__other__'
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedNameChoice(val);
                        if (val === '__other__') {
                          setValue('name', '', { shouldDirty: true });
                          return;
                        }
                        const matched = combinedOptions.find((o) => o.value === val);
                        if (!matched) return;
                        setValue('name', matched.label, { shouldDirty: true, shouldValidate: true });
                        if (matched.app_url && !watch('app_url')) {
                          setValue('app_url', matched.app_url, { shouldDirty: true });
                        }
                        if (matched.stack && !watch('stack')) {
                          setValue('stack', matched.stack, { shouldDirty: true });
                        }
                      }}
                      className="native-select w-full"
                    >
                      {combinedOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                      <option value="__other__">Lainnya</option>
                    </select>
                  )}
                  {isCustom && (
                    <Input
                      id={nameId}
                      autoFocus
                      aria-label={showDropdown ? 'Nama aplikasi baru' : undefined}
                      placeholder="Portal ERP Klien"
                      aria-invalid={Boolean(errors.name)}
                      {...register('name')}
                    />
                  )}
                </>
              );
            })()}
            {errors.name && (
              <p role="alert" className="text-xs text-destructive">
                {errors.name.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="space-y-1">
            <label htmlFor={appUrlId} className="block text-xs font-medium text-foreground">
              URL Aplikasi
            </label>
            <Input
              id={appUrlId}
              placeholder="https://app.perusahaan.id"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              {...register('app_url')}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor={repoUrlId} className="block text-xs font-medium text-foreground">
              Repositori Git
            </label>
            <Input
              id={repoUrlId}
              placeholder="github.com/gilabs/app"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              {...register('repo_url')}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor={logoUrlId} className="block text-xs font-medium text-foreground">
              URL Logo (Opsional)
            </label>
            <Input
              id={logoUrlId}
              placeholder="https://..."
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              {...register('logo_url')}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="space-y-1">
            <label htmlFor={stackId} className="block text-xs font-medium text-foreground">
              Stack Teknologi
            </label>
            <Input
              id={stackId}
              placeholder="Next.js · Go · Postgres"
              {...register('stack')}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor={hostingId} className="block text-xs font-medium text-foreground">
              Hosting
            </label>
            <select id={hostingId} {...register('hosting_type')} className="native-select w-full">
              <option value="gilabs">Dikelola GiLabs</option>
              <option value="client">Server Klien</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor={serverIdField} className="block text-xs font-medium text-foreground">
              Node VPS
            </label>
            <select id={serverIdField} {...register('server_id')} className="native-select w-full">
              <option value="">Tidak ditautkan</option>
              {servers.map((srv) => (
                <option key={srv.id} value={srv.id}>
                  {srv.name} {srv.ip_address ? `(${srv.ip_address})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="space-y-1">
            <label htmlFor={tierId} className="block text-xs font-medium text-foreground">
              Paket Tier
            </label>
            <select
              id={tierId}
              {...register('tier', {
                onChange: (e) => {
                  const spec = getTierSpec(e.target.value);
                  setValue('monthly_price_idr', spec.default_monthly_idr, { shouldDirty: true });
                  setValue('included_hours', spec.included_hours, { shouldDirty: true });
                },
              })}
              className="native-select w-full"
            >
              {MAINTENANCE_TIER_CATALOG.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.tier_label} · {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor={priceId} className="block text-xs font-medium text-foreground">
              Tarif/{getBillingPeriodLabel(watch('tier')) === 'tahun' ? 'Thn' : 'Bln'} (Rp)
            </label>
            <NumericInput
              id={priceId}
              value={Number(watch('monthly_price_idr') ?? 0)}
              onValueChange={(val) =>
                setValue('monthly_price_idr', val, { shouldDirty: true })
              }
            />
          </div>
          <div className="space-y-1">
            <label htmlFor={thirdPartyId} className="block text-xs font-medium text-foreground">
              Pihak Ketiga (Rp)
            </label>
            <NumericInput
              id={thirdPartyId}
              value={Number(watch('third_party_cost_idr') ?? 0)}
              onValueChange={(val) =>
                setValue('third_party_cost_idr', val, { shouldDirty: true })
              }
            />
          </div>
          <div className="space-y-1">
            <label htmlFor={incHoursId} className="block text-xs font-medium text-foreground">
              Jatah Jam/Bln
            </label>
            <Input id={incHoursId} type="number" min={0} {...register('included_hours')} />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="space-y-1">
            <label htmlFor={curVerId} className="block text-xs font-medium text-foreground">
              Versi Terpasang
            </label>
            <Input
              id={curVerId}
              placeholder="v1.0.0"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              {...register('current_version')}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor={latVerId} className="block text-xs font-medium text-foreground">
              Versi Terbaru
            </label>
            <Input
              id={latVerId}
              placeholder="v1.0.2"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              {...register('latest_version')}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor={healthId} className="block text-xs font-medium text-foreground">
              Kesehatan
            </label>
            <select id={healthId} {...register('health_status')} className="native-select w-full">
              <option value="healthy">Sehat</option>
              <option value="attention">Perhatian</option>
              <option value="incident">Gangguan</option>
              <option value="maintenance">Pemeliharaan</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor={uptimeId} className="block text-xs font-medium text-foreground">
              Status Uptime
            </label>
            <select id={uptimeId} {...register('uptime_status')} className="native-select w-full">
              <option value="up">Online</option>
              <option value="degraded">Melambat</option>
              <option value="down">Mati</option>
              <option value="unknown">Belum Diukur</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="space-y-1">
            <label htmlFor={sslId} className="block text-xs font-medium text-foreground">
              Masa SSL Hingga
            </label>
            <Input id={sslId} type="date" {...register('ssl_expires_at')} />
          </div>
          <div className="space-y-1">
            <label htmlFor={domId} className="block text-xs font-medium text-foreground">
              Masa Domain Hingga
            </label>
            <Input id={domId} type="date" {...register('domain_expires_at')} />
          </div>
          {app && (
            <>
              <div className="space-y-1">
                <label htmlFor={usedHoursId} className="block text-xs font-medium text-foreground">
                  Jam Terpakai
                </label>
                <Input id={usedHoursId} type="number" min={0} {...register('used_hours')} />
              </div>
              <div className="space-y-1">
                <label htmlFor={statusId} className="block text-xs font-medium text-foreground">
                  Status Layanan
                </label>
                <select id={statusId} {...register('status')} className="native-select w-full">
                  <option value="active">Aktif</option>
                  <option value="paused">Dijeda</option>
                  <option value="archived">Diarsipkan</option>
                </select>
              </div>
            </>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor={notesId} className="block text-xs font-medium text-foreground">
            Catatan Internal
          </label>
          <textarea
            id={notesId}
            rows={2}
            placeholder="Catatan deploy, dependensi pihak ketiga, atau kontak teknis..."
            className="w-full rounded-xl border border-border bg-surface-raised px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            {...register('notes')}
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
            Simpan
          </Button>
        </div>
      </form>
    </Modal>
  );
}
