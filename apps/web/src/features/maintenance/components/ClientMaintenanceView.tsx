import * as React from 'react';
import {
  AlertTriangle,
  Check,
  ExternalLink,
  Layers,
  Plus,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/shared/lib/cn';
import { formatDateID, formatIDR } from '@/shared/lib/format';
import {
  MAINTENANCE_TIER_CATALOG,
  daysUntilDate,
  getBillingPeriodLabel,
  getBillingPeriodSuffix,
  getTierSpec,
} from '../utils/pricing';
import type { ClientApp, ClientDeployRequest } from '../types/maintenance.types';

export interface ClientMaintenanceViewProps {
  apps: ClientApp[];
  deployRequests: ClientDeployRequest[];
  canApproveQuotes: boolean;
  isLoading: boolean;
  isError: boolean;
  isMutating?: boolean;
  actionError?: string | null;
  onRetry: () => void;
  onOpenRequestDeploy: () => void;
  onApproveQuote: (id: string) => void;
  onCancelDeploy: (id: string) => void;
  onPayInvoice: () => void;
  onReportIssue: (app: ClientApp) => void;
  onRequestChange: (app: ClientApp) => void;
}

type ClientAppsTab = 'apps' | 'requests' | 'plans';

function getAppHealthMeta(health: ClientApp['health_status']) {
  switch (health) {
    case 'attention':
      return {
        label: 'Perhatian',
        badgeClass: 'bg-warning-subtle text-warning',
        dotClass: 'bg-warning',
      };
    case 'incident':
      return {
        label: 'Gangguan',
        badgeClass: 'bg-danger-subtle text-danger',
        dotClass: 'bg-danger',
      };
    case 'maintenance':
      return {
        label: 'Pemeliharaan',
        badgeClass: 'bg-info-subtle text-info',
        dotClass: 'bg-info',
      };
    default:
      return {
        label: 'Sehat',
        badgeClass: 'bg-success-subtle text-success',
        dotClass: 'bg-success',
      };
  }
}

function getDeployStatusMeta(
  status: ClientDeployRequest['status'],
  invoiceStatus?: string
) {
  switch (status) {
    case 'quoted':
      return {
        label: 'Penawaran Siap',
        badgeClass: 'bg-info-subtle text-info',
        dotClass: 'bg-info',
      };
    case 'approved':
      return invoiceStatus === 'paid'
        ? {
            label: 'Siap Tayang',
            badgeClass: 'bg-success-subtle text-success',
            dotClass: 'bg-success',
          }
        : {
            label: 'Menunggu Bayar',
            badgeClass: 'bg-warning-subtle text-warning',
            dotClass: 'bg-warning',
          };
    case 'live':
      return {
        label: 'Aktif',
        badgeClass: 'bg-success-subtle text-success',
        dotClass: 'bg-success',
      };
    case 'rejected':
      return {
        label: 'Ditolak',
        badgeClass: 'bg-danger-subtle text-danger',
        dotClass: 'bg-danger',
      };
    case 'cancelled':
      return {
        label: 'Dibatalkan',
        badgeClass: 'bg-secondary text-muted-foreground',
        dotClass: 'bg-muted-foreground',
      };
    default:
      return {
        label: 'Diminta',
        badgeClass: 'bg-warning-subtle text-warning',
        dotClass: 'bg-warning',
      };
  }
}

function getExpirySummary(
  sslDate?: string | null,
  domainDate?: string | null
): {
  text: string;
  toneClass: string;
} {
  const sslDays = daysUntilDate(sslDate);
  const domDays = daysUntilDate(domainDate);
  const minDays =
    sslDays !== null && domDays !== null
      ? Math.min(sslDays, domDays)
      : sslDays ?? domDays;

  if (minDays === null) {
    return { text: 'Terjadwal normal', toneClass: 'text-muted-foreground' };
  }
  if (minDays <= 7) {
    return {
      text: `Perlu perpanjang (${minDays} hari)`,
      toneClass: 'text-danger font-medium',
    };
  }
  if (minDays <= 30) {
    return {
      text: `Segera diperbarui (${minDays} hari)`,
      toneClass: 'text-warning font-medium',
    };
  }
  return { text: 'Aktif & aman', toneClass: 'text-foreground' };
}

export function ClientMaintenanceView({
  apps,
  deployRequests,
  canApproveQuotes,
  isLoading,
  isError,
  isMutating = false,
  actionError,
  onRetry,
  onOpenRequestDeploy,
  onApproveQuote,
  onCancelDeploy,
  onPayInvoice,
  onReportIssue,
  onRequestChange,
}: ClientMaintenanceViewProps) {
  const searchId = React.useId();
  const [activeTab, setActiveTab] = React.useState<ClientAppsTab>('apps');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [healthFilter, setHealthFilter] = React.useState<string>('all');

  const activeDeploys = React.useMemo(
    () =>
      deployRequests.filter(
        (r) => r.status !== 'live' && r.status !== 'cancelled'
      ),
    [deployRequests]
  );

  const quotedCount = React.useMemo(
    () => activeDeploys.filter((r) => r.status === 'quoted').length,
    [activeDeploys]
  );

  const healthyAppsCount = React.useMemo(
    () => apps.filter((a) => a.health_status === 'healthy').length,
    [apps]
  );

  const attentionAppsCount = apps.length - healthyAppsCount;

  const totalSecurityUpdates = React.useMemo(
    () => apps.reduce((acc, a) => acc + (a.security_updates_month || 0), 0),
    [apps]
  );

  const filteredApps = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return apps.filter((app) => {
      if (healthFilter !== 'all' && app.health_status !== healthFilter) {
        return false;
      }
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        (app.app_url || '').toLowerCase().includes(q) ||
        (app.current_version || '').toLowerCase().includes(q)
      );
    });
  }, [apps, healthFilter, searchQuery]);

  const appsWithHistory = React.useMemo(
    () => apps.filter((a) => (a.recent_updates?.length ?? 0) > 0),
    [apps]
  );

  return (
    <div className="w-full max-w-6xl mx-auto py-4 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Aplikasi
          </h1>
          <p className="text-xs text-muted-foreground">
            Pantau kesehatan aplikasi, pembaruan keamanan, pengajuan deploy, dan paket maintenance
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={onOpenRequestDeploy}
          className="min-h-[44px] sm:min-h-9"
        >
          <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
          <span>Ajukan Deploy</span>
        </Button>
      </header>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger-subtle px-4 py-3 text-xs text-destructive"
        >
          {actionError}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4" aria-busy="true" aria-label="Memuat daftar aplikasi">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-border bg-card p-5 space-y-3"
              >
                <Skeleton className="h-4 w-28 rounded" />
                <Skeleton className="h-7 w-20 rounded" />
                <Skeleton className="h-3 w-40 rounded" />
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <Skeleton className="h-8 w-64 rounded" />
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
          <p className="text-xs text-destructive">Gagal memuat data aplikasi.</p>
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            Coba Lagi
          </Button>
        </div>
      ) : (
        <>
          {/* Top 3-Column Actionable Summary Strip (Reference 2 style) */}
          <section
            aria-label="Ringkasan Aplikasi"
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
          >
            <div className="rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground">
                    Aplikasi Dirawat
                  </span>
                  <Layers className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </div>
                <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {apps.length}
                </p>
                <p className="text-xs text-muted-foreground">
                  {apps.length > 0
                    ? `${healthyAppsCount} sehat · ${attentionAppsCount} perlu perhatian`
                    : 'Mulai dari Rp 1 jt/tahun untuk situs statis'}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/60">
                <span className="text-xs text-muted-foreground">
                  {apps.length > 0 ? 'Status operasional' : 'Siap tayang'}
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setActiveTab('apps')}
                >
                  Lihat Daftar
                </Button>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground">
                    Keamanan Bulan Ini
                  </span>
                  <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
                </div>
                <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {totalSecurityUpdates}
                </p>
                <p className="text-xs text-muted-foreground">
                  {totalSecurityUpdates > 0
                    ? `${totalSecurityUpdates} pembaruan keamanan diterapkan bulan ini`
                    : 'Pemantauan rutin & jadwal patch aktif'}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/60">
                <span className="inline-flex items-center gap-1.5 text-xs text-success font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  <span>Pemantauan aktif</span>
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setActiveTab('plans')}
                >
                  Lihat Paket
                </Button>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground">
                    Pengajuan Deploy
                  </span>
                  <Rocket className="h-4 w-4 text-info" aria-hidden="true" />
                </div>
                <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {activeDeploys.length}
                </p>
                <p className="text-xs text-muted-foreground">
                  {quotedCount > 0
                    ? `${quotedCount} penawaran siap disetujui`
                    : activeDeploys.length > 0
                    ? 'Sedang ditinjau atau menunggu tayang'
                    : 'Belum ada pengajuan aktif'}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/60">
                <span className="text-xs text-muted-foreground">
                  {quotedCount > 0 ? 'Perlu tindakan Anda' : 'Alur terverifikasi'}
                </span>
                <Button
                  type="button"
                  variant={quotedCount > 0 ? 'default' : 'secondary'}
                  size="sm"
                  onClick={() =>
                    activeDeploys.length > 0
                      ? setActiveTab('requests')
                      : onOpenRequestDeploy()
                  }
                >
                  {activeDeploys.length > 0 ? 'Tinjau Antrean' : 'Ajukan Deploy'}
                </Button>
              </div>
            </div>
          </section>

          {/* Main Seamless Tabbed Container (Reference 1 & 2 Catalog Pattern) */}
          <section className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 pt-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Navigasi Aplikasi Klien"
                className="flex items-center gap-5 overflow-x-auto"
              >
                <button
                  type="button"
                  role="tab"
                  id="client-tab-apps"
                  aria-controls="client-panel-apps"
                  aria-selected={activeTab === 'apps'}
                  onClick={() => setActiveTab('apps')}
                  className={cn(
                    'inline-flex items-center gap-2 pb-3 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]',
                    activeTab === 'apps'
                      ? 'border-foreground text-foreground font-semibold'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span>Aplikasi</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-secondary text-foreground text-xs tabular-nums">
                    {apps.length}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  id="client-tab-requests"
                  aria-controls="client-panel-requests"
                  aria-selected={activeTab === 'requests'}
                  onClick={() => setActiveTab('requests')}
                  className={cn(
                    'inline-flex items-center gap-2 pb-3 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]',
                    activeTab === 'requests'
                      ? 'border-foreground text-foreground font-semibold'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span>Pengajuan</span>
                  <span
                    className={cn(
                      'px-1.5 py-0.5 rounded-full text-xs tabular-nums',
                      quotedCount > 0
                        ? 'bg-info-subtle text-info font-semibold'
                        : 'bg-secondary text-foreground'
                    )}
                  >
                    {activeDeploys.length}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  id="client-tab-plans"
                  aria-controls="client-panel-plans"
                  aria-selected={activeTab === 'plans'}
                  onClick={() => setActiveTab('plans')}
                  className={cn(
                    'inline-flex items-center gap-2 pb-3 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]',
                    activeTab === 'plans'
                      ? 'border-foreground text-foreground font-semibold'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span>Paket</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-secondary text-foreground text-xs tabular-nums">
                    {MAINTENANCE_TIER_CATALOG.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Tab 1: Active Apps Catalog */}
            <div
              role="tabpanel"
              id="client-panel-apps"
              aria-labelledby="client-tab-apps"
              hidden={activeTab !== 'apps'}
              className="p-5 space-y-5"
            >
              {apps.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <div className="text-sm font-semibold text-foreground">
                    Belum ada aplikasi yang dirawat
                  </div>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    Saat project selesai dibangun, Anda dapat mengajukan deploy dan pemeliharaan mulai dari Rp 1.000.000/tahun khusus website statis.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <Button type="button" size="sm" onClick={onOpenRequestDeploy}>
                      Ajukan Deploy
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setActiveTab('plans')}
                    >
                      Lihat Paket
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <search className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                      <div className="relative flex-1 min-w-48 max-w-xs">
                        <label htmlFor={searchId} className="sr-only">
                          Cari aplikasi atau domain
                        </label>
                        <Search
                          className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <Input
                          id={searchId}
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Cari aplikasi, domain, versi..."
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          className="pl-8 h-9 text-xs"
                        />
                      </div>

                      <div className="inline-flex items-center gap-1 rounded-xl bg-secondary/70 p-1">
                        {[
                          { id: 'all', label: 'Semua' },
                          { id: 'healthy', label: 'Sehat' },
                          { id: 'attention', label: 'Perhatian' },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setHealthFilter(opt.id)}
                            className={cn(
                              'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer',
                              healthFilter === opt.id
                                ? 'bg-card text-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground'
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <span className="text-xs text-muted-foreground tabular-nums">
                      {filteredApps.length} aplikasi
                    </span>
                  </search>

                  <div
                    role="region"
                    aria-label="Daftar aplikasi aktif"
                    tabIndex={0}
                    className="overflow-x-auto rounded-xl border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-border bg-surface-raised/60 text-muted-foreground">
                          <th scope="col" className="py-3 px-4 font-medium">
                            Aplikasi
                          </th>
                          <th scope="col" className="py-3 px-4 font-medium">
                            Paket &amp; Biaya
                          </th>
                          <th scope="col" className="py-3 px-4 font-medium">
                            Versi &amp; Update
                          </th>
                          <th scope="col" className="py-3 px-4 font-medium">
                            Keamanan &amp; SSL
                          </th>
                          <th scope="col" className="py-3 px-4 font-medium">
                            Jatah Jam
                          </th>
                          <th scope="col" className="py-3 px-4 font-medium">
                            Status
                          </th>
                          <th scope="col" className="py-3 px-4 font-medium text-right">
                            Aksi
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {filteredApps.map((app) => {
                          const healthMeta = getAppHealthMeta(app.health_status);
                          const tierSpec = getTierSpec(app.tier);
                          const expiry = getExpirySummary(
                            app.ssl_expires_at,
                            app.domain_expires_at
                          );
                          const securityText =
                            app.security_updates_month > 0
                              ? `${app.security_updates_month} pembaruan keamanan diterapkan bulan ini`
                              : 'Belum ada pembaruan keamanan bulan ini';

                          return (
                            <tr
                              key={app.id}
                              className="hover:bg-surface-raised/50 transition-colors"
                            >
                              <th scope="row" className="py-3.5 px-4 font-normal">
                                <div className="flex items-center gap-3 min-w-44">
                                  {app.logo_url ? (
                                    <img
                                      src={app.logo_url}
                                      alt={`Logo ${app.name}`}
                                      width={36}
                                      height={36}
                                      className="h-9 w-9 rounded-xl object-cover border border-border shrink-0"
                                    />
                                  ) : (
                                    <Avatar
                                      name={app.name}
                                      size="default"
                                      className="rounded-xl shrink-0"
                                    />
                                  )}
                                  <div className="min-w-0">
                                    <div className="font-semibold text-foreground truncate">
                                      {app.name}
                                    </div>
                                    <div className="text-muted-foreground font-mono truncate">
                                      {app.app_url
                                        ? app.app_url.replace(/^https?:\/\//, '')
                                        : 'Belum ada domain'}
                                    </div>
                                  </div>
                                </div>
                              </th>

                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="font-medium text-foreground">
                                  Paket {tierSpec.name}
                                </div>
                                <div className="text-muted-foreground tabular-nums">
                                  {formatIDR(app.monthly_price_idr)}
                                  {getBillingPeriodSuffix(app.tier)}
                                </div>
                              </td>

                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="font-mono font-semibold text-foreground">
                                  {app.current_version || 'v1.0.0'}
                                </div>
                                <div className="text-muted-foreground tabular-nums">
                                  {app.last_security_update_at
                                    ? formatDateID(app.last_security_update_at)
                                    : formatDateID(app.last_deployed_at)}
                                </div>
                              </td>

                              <td className="py-3.5 px-4 min-w-52">
                                <div className="flex items-center gap-1.5 text-foreground">
                                  {app.health_status === 'incident' ? (
                                    <AlertTriangle
                                      className="h-3.5 w-3.5 text-danger shrink-0"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <ShieldCheck
                                      className="h-3.5 w-3.5 text-success shrink-0"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span>{securityText}</span>
                                </div>
                                <div className={cn('mt-0.5', expiry.toneClass)}>
                                  SSL &amp; Domain: {expiry.text}
                                </div>
                              </td>

                              <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                                <span className="font-semibold text-foreground">
                                  {app.used_hours}/{app.included_hours} jam
                                </span>
                                <div className="text-muted-foreground">
                                  per {getBillingPeriodLabel(app.tier)}
                                </div>
                              </td>

                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={cn(
                                    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium',
                                    healthMeta.badgeClass
                                  )}
                                >
                                  <span
                                    className={cn(
                                      'h-1.5 w-1.5 rounded-full',
                                      healthMeta.dotClass
                                    )}
                                  />
                                  <span>{healthMeta.label}</span>
                                </span>
                              </td>

                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="flex items-center justify-end gap-1.5">
                                  {app.app_url && (
                                    <a
                                      href={app.app_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer"
                                    >
                                      <span>Buka Situs</span>
                                      <ExternalLink
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                      />
                                    </a>
                                  )}
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => onReportIssue(app)}
                                  >
                                    Lapor Masalah
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => onRequestChange(app)}
                                  >
                                    Minta Ubah
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {appsWithHistory.length > 0 && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
                      {appsWithHistory.map((app) => (
                        <details
                          key={app.id}
                          className="rounded-xl border border-border bg-surface-raised/40 px-4 py-3 text-xs"
                        >
                          <summary className="font-medium text-foreground cursor-pointer flex items-center justify-between gap-2">
                            <span>
                              Riwayat Pemeliharaan · {app.name} (
                              {app.recent_updates?.length ?? 0})
                            </span>
                          </summary>
                          <ul className="mt-3 space-y-2 border-t border-border/60 pt-2.5">
                            {app.recent_updates?.map((log) => (
                              <li
                                key={log.id}
                                className="flex items-start justify-between gap-3"
                              >
                                <div className="space-y-0.5">
                                  <div className="text-foreground">{log.summary}</div>
                                  <div className="text-muted-foreground">
                                    {log.actor_name}
                                    {log.version_label ? ` · ${log.version_label}` : ''}
                                  </div>
                                </div>
                                <span className="text-muted-foreground shrink-0 tabular-nums">
                                  {formatDateID(log.created_at)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </details>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Tab 2: Deploy Requests */}
            <div
              role="tabpanel"
              id="client-panel-requests"
              aria-labelledby="client-tab-requests"
              hidden={activeTab !== 'requests'}
              className="p-5"
            >
              {activeDeploys.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <div className="text-sm font-semibold text-foreground">
                    Belum ada pengajuan deploy aktif
                  </div>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    Ajukan deploy untuk project yang sudah selesai agar tim menyiapkan penawaran paket dan jadwal tayang.
                  </p>
                  <Button type="button" size="sm" onClick={onOpenRequestDeploy}>
                    Ajukan Deploy
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {activeDeploys.map((req) => {
                    const statusMeta = getDeployStatusMeta(
                      req.status,
                      req.invoice_status
                    );
                    const tierSpec = req.quoted_tier
                      ? getTierSpec(req.quoted_tier)
                      : null;
                    const unpaidApproved =
                      req.status === 'approved' &&
                      Boolean(req.invoice_ref) &&
                      req.invoice_status !== 'paid';

                    return (
                      <article
                        key={req.id}
                        className="rounded-2xl border border-border bg-surface-raised/50 p-4 space-y-3 flex flex-col justify-between"
                      >
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-semibold text-foreground truncate">
                                  {req.app_name}
                                </h3>
                                <span
                                  className={cn(
                                    'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium',
                                    statusMeta.badgeClass
                                  )}
                                >
                                  <span
                                    className={cn(
                                      'h-1.5 w-1.5 rounded-full',
                                      statusMeta.dotClass
                                    )}
                                  />
                                  <span>{statusMeta.label}</span>
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                {req.hosting_type === 'client'
                                  ? 'Server milik klien'
                                  : 'Dikelola GiLabs'}
                                {req.domain ? ` · ${req.domain}` : ''}
                                {req.target_go_live_date
                                  ? ` · Target ${formatDateID(req.target_go_live_date)}`
                                  : ''}
                              </p>
                            </div>

                            {(req.status === 'requested' ||
                              req.status === 'quoted') && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isMutating}
                                onClick={() => onCancelDeploy(req.id)}
                              >
                                Batalkan
                              </Button>
                            )}
                          </div>

                          {req.status === 'quoted' && (
                            <div className="rounded-xl border border-border bg-card p-3.5 space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                <div>
                                  <div className="text-muted-foreground">
                                    Setup Sekali
                                  </div>
                                  <div className="font-semibold text-foreground tabular-nums">
                                    {formatIDR(req.setup_fee_idr)}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-muted-foreground">
                                    Paket {tierSpec ? tierSpec.name : ''}
                                  </div>
                                  <div className="font-semibold text-foreground tabular-nums">
                                    {formatIDR(req.monthly_price_idr)}
                                    {getBillingPeriodSuffix(req.quoted_tier)} ·{' '}
                                    {req.included_hours} jam
                                  </div>
                                </div>
                                <div>
                                  <div className="text-muted-foreground">
                                    Pihak Ketiga
                                  </div>
                                  <div className="font-semibold text-foreground tabular-nums">
                                    {req.third_party_est_idr > 0
                                      ? `${formatIDR(req.third_party_est_idr)}/bln`
                                      : 'Terpisah'}
                                  </div>
                                </div>
                              </div>

                              {req.staff_quote_note && (
                                <p className="text-xs text-muted-foreground border-t border-border/50 pt-2">
                                  {req.staff_quote_note}
                                </p>
                              )}

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                {canApproveQuotes ? (
                                  <>
                                    <span className="text-xs text-muted-foreground">
                                      Tagihan terbit setelah persetujuan.
                                    </span>
                                    <Button
                                      type="button"
                                      size="sm"
                                      isLoading={isMutating}
                                      onClick={() => onApproveQuote(req.id)}
                                    >
                                      Setujui
                                    </Button>
                                  </>
                                ) : (
                                  <span className="text-xs text-muted-foreground">
                                    Menunggu persetujuan pemilik organisasi.
                                  </span>
                                )}
                              </div>
                            </div>
                          )}

                          {req.status === 'approved' && (
                            <div className="rounded-xl border border-border bg-card p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div>
                                <span className="text-muted-foreground">Tagihan: </span>
                                <span className="font-semibold text-foreground">
                                  {req.invoice_number_snapshot || 'Diterbitkan'}
                                </span>
                                <span className="text-muted-foreground">
                                  {unpaidApproved
                                    ? ' · Selesaikan pembayaran untuk go-live.'
                                    : ' · Lunas, tim menyiapkan tayang.'}
                                </span>
                              </div>
                              {unpaidApproved && (
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={onPayInvoice}
                                >
                                  Bayar Tagihan
                                </Button>
                              )}
                            </div>
                          )}

                          {req.status === 'rejected' && req.staff_quote_note && (
                            <div className="rounded-xl bg-danger-subtle px-3 py-2 text-xs text-destructive">
                              Catatan tim: {req.staff_quote_note}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Tab 3: Billing-Style Pricing Catalog (Starts at Rp 1jt/year for Static) */}
            <div
              role="tabpanel"
              id="client-panel-plans"
              aria-labelledby="client-tab-plans"
              hidden={activeTab !== 'plans'}
              className="p-5 space-y-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="space-y-0.5">
                  <h2 className="text-sm font-semibold text-foreground">
                    Paket Maintenance &amp; Deploy
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Mulai dari Rp 1.000.000/tahun khusus situs statis hingga paket bulanan untuk sistem bisnis kompleks.
                  </p>
                </div>
                <span className="text-xs text-muted-foreground">
                  Biaya hosting, domain, dan API pihak ketiga terpisah
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {MAINTENANCE_TIER_CATALOG.map((tier) => {
                  const isStatic = tier.code === 'static';
                  const isStandard = tier.code === 'standard';
                  const isYearly = tier.billing_cycle === 'yearly';

                  return (
                    <div
                      key={tier.code}
                      className={cn(
                        'rounded-2xl border p-5 flex flex-col justify-between gap-5',
                        isStatic || isStandard
                          ? 'border-border-strong bg-surface-raised'
                          : 'border-border bg-card'
                      )}
                    >
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-base font-semibold tracking-tight text-foreground">
                            {tier.name}
                          </h3>
                          {isStatic ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-subtle text-success text-xs font-medium">
                              <Sparkles className="h-3 w-3" aria-hidden="true" />
                              <span>Khusus Static</span>
                            </span>
                          ) : isStandard ? (
                            <span className="px-2 py-0.5 rounded-full bg-secondary text-muted-foreground text-xs font-medium">
                              Populer
                            </span>
                          ) : null}
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="text-xl font-bold tracking-tight text-foreground tabular-nums">
                              {isYearly
                                ? formatIDR(tier.min_monthly_idr)
                                : `${formatIDR(tier.min_monthly_idr)} - ${formatIDR(tier.max_monthly_idr)}`}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              / {isYearly ? 'tahun' : 'bulan'}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {tier.examples}
                          </p>
                        </div>

                        <ul className="pt-4 border-t border-border/60 space-y-2">
                          {tier.features.map((feat) => (
                            <li
                              key={feat}
                              className="flex items-start gap-2 text-xs text-muted-foreground leading-relaxed"
                            >
                              <Check
                                className="h-4 w-4 text-success shrink-0 mt-0.5"
                                strokeWidth={2.25}
                                aria-hidden="true"
                              />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <Button
                        type="button"
                        variant={isStatic || isStandard ? 'default' : 'secondary'}
                        size="default"
                        onClick={onOpenRequestDeploy}
                        className="w-full rounded-xl min-h-[44px] sm:min-h-10"
                      >
                        Ajukan Deploy
                      </Button>
                    </div>
                  );
                })}
              </div>

              <p className="text-xs text-muted-foreground">
                Pemeliharaan berfokus pada pemantauan, backup, dan pembaruan berkala sesuai jatah jam paket, bukan pengembangan fitur baru tanpa batas atau penetration test.
              </p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
