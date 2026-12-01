import * as React from 'react';
import { HardDrive, Layers, Plus, Rocket, Search, Server } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Link } from '@/i18n/routing';
import { Skeleton } from '@/components/ui/skeleton';
import { ProgressiveImage } from '@/shared/ui/progressive-image';
import { cn } from '@/shared/lib/cn';
import { formatDateID, formatIDR } from '@/shared/lib/format';
import { daysUntilDate, getBillingPeriodSuffix, getTierSpec } from '../utils/pricing';
import type { StaffMaintenanceTab } from '../stores/useMaintenanceUIStore';
import type {
  ServerItem,
  StaffApp,
  StaffDeployRequest,
  StaffMaintenanceSummary,
} from '../types/maintenance.types';

export interface StaffMaintenanceViewProps {
  activeTab: StaffMaintenanceTab;
  onTabChange: (tab: StaffMaintenanceTab) => void;
  summary?: StaffMaintenanceSummary;
  apps: StaffApp[];
  deploys: StaffDeployRequest[];
  servers: ServerItem[];
  appSearch: string;
  onAppSearchChange: (q: string) => void;
  healthFilter: string;
  onHealthFilterChange: (h: string) => void;
  serverSearch: string;
  onServerSearchChange: (q: string) => void;
  isLoadingApps: boolean;
  isErrorApps: boolean;
  onRetryApps: () => void;
  isLoadingDeploys: boolean;
  isErrorDeploys: boolean;
  onRetryDeploys: () => void;
  isLoadingServers: boolean;
  isErrorServers: boolean;
  onRetryServers: () => void;
  serverError?: string | null;
  onOpenAddApp: () => void;
  onEditApp?: (app: StaffApp) => void;
  onOpenLogUpdate: (app: StaffApp) => void;
  onOpenReviewDeploy: (req: StaffDeployRequest) => void;
  onOpenAddServer: () => void;
  onEditServer: (srv: ServerItem) => void;
  onDeleteServer: (srv: ServerItem) => void;
}

function getHealthBadge(health: StaffApp['health_status']) {
  switch (health) {
    case 'attention':
      return { label: 'Perhatian', cls: 'bg-warning-subtle text-warning' };
    case 'incident':
      return { label: 'Gangguan', cls: 'bg-danger-subtle text-danger' };
    case 'maintenance':
      return { label: 'Pemeliharaan', cls: 'bg-info-subtle text-info' };
    default:
      return { label: 'Sehat', cls: 'bg-success-subtle text-success' };
  }
}

function getServerBadge(status: ServerItem['status']) {
  switch (status) {
    case 'warning':
      return { label: 'Perhatian', cls: 'bg-warning-subtle text-warning' };
    case 'maintenance':
      return { label: 'Pemeliharaan', cls: 'bg-info-subtle text-info' };
    case 'offline':
      return { label: 'Offline', cls: 'bg-danger-subtle text-danger' };
    default:
      return { label: 'Sehat', cls: 'bg-success-subtle text-success' };
  }
}

function getDeployStatusBadge(status: StaffDeployRequest['status'], invoiceStatus?: string) {
  switch (status) {
    case 'quoted':
      return { label: 'Penawaran', cls: 'bg-info-subtle text-info' };
    case 'approved':
      return invoiceStatus === 'paid'
        ? { label: 'Siap Live', cls: 'bg-success-subtle text-success' }
        : { label: 'Belum Bayar', cls: 'bg-warning-subtle text-warning' };
    case 'live':
      return { label: 'Live', cls: 'bg-success-subtle text-success' };
    case 'rejected':
      return { label: 'Ditolak', cls: 'bg-danger-subtle text-danger' };
    case 'cancelled':
      return { label: 'Batal', cls: 'bg-secondary text-muted-foreground' };
    default:
      return { label: 'Diminta', cls: 'bg-warning-subtle text-warning' };
  }
}

function formatExpiryCell(dateIso?: string | null, prefix?: string) {
  const days = daysUntilDate(dateIso);
  if (days === null) return { text: `${prefix}: -`, cls: 'text-muted-foreground' };
  if (days <= 7) return { text: `${prefix}: ${days}h`, cls: 'text-danger font-semibold' };
  if (days <= 30) return { text: `${prefix}: ${days}h`, cls: 'text-warning font-medium' };
  return { text: `${prefix}: ${formatDateID(dateIso)}`, cls: 'text-muted-foreground' };
}

export function StaffMaintenanceView({
  activeTab,
  onTabChange,
  summary,
  apps,
  deploys,
  servers,
  appSearch,
  onAppSearchChange,
  healthFilter,
  onHealthFilterChange,
  serverSearch,
  onServerSearchChange,
  isLoadingApps,
  isErrorApps,
  onRetryApps,
  isLoadingDeploys,
  isErrorDeploys,
  onRetryDeploys,
  isLoadingServers,
  isErrorServers,
  onRetryServers,
  serverError,
  onOpenAddApp,
  onOpenLogUpdate,
  onOpenReviewDeploy,
  onOpenAddServer,
  onEditServer,
  onDeleteServer,
}: StaffMaintenanceViewProps) {
  const appSearchId = React.useId();
  const healthSelectId = React.useId();
  const serverSearchId = React.useId();

  const totalApps = summary?.total_apps ?? apps.length;
  const attentionApps = summary?.attention_apps ?? 0;
  const pendingDeploys =
    summary?.pending_deploy_count ??
    deploys.filter((d) => d.status === 'requested' || d.status === 'approved').length;
  const totalServers = summary?.total_servers ?? servers.length;

  const filteredServers = React.useMemo(() => {
    const q = serverSearch.trim().toLowerCase();
    if (!q) return servers;
    return servers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.ip_address.toLowerCase().includes(q) ||
        s.provider.toLowerCase().includes(q) ||
        s.region.toLowerCase().includes(q)
    );
  }, [serverSearch, servers]);

  const tabs: Array<{ id: StaffMaintenanceTab; label: string; icon: React.ComponentType<{ className?: string }>; count: number }> = [
    { id: 'apps', label: 'Inventaris', icon: Layers, count: totalApps },
    { id: 'deploys', label: 'Pengajuan', icon: Rocket, count: deploys.length },
    { id: 'servers', label: 'Server VPS', icon: Server, count: totalServers },
  ];

  return (
    <div className="w-full max-w-7xl mx-auto py-3">
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <header className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-bold tracking-tight text-foreground">
              Aplikasi &amp; Infrastruktur
            </h1>
            <p className="text-xs text-muted-foreground tabular-nums">
              {totalApps} aplikasi dirawat · {totalServers} node VPS
            </p>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'servers' ? (
              <Button type="button" size="sm" onClick={onOpenAddServer}>
                <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                <span>Tambah VPS</span>
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={onOpenAddApp}>
                <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                <span>Tambah Aplikasi</span>
              </Button>
            )}
          </div>
        </header>

        {/* 4-Column Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border border-b border-border bg-surface-raised/30">
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Aplikasi Dirawat</div>
            <div className="text-lg font-bold text-foreground tabular-nums">{totalApps}</div>
          </div>
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Perlu Perhatian</div>
            <div className="text-lg font-bold text-warning tabular-nums">{attentionApps}</div>
          </div>
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Antrean Deploy</div>
            <div className="text-lg font-bold text-info tabular-nums">{pendingDeploys}</div>
          </div>
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Server VPS</div>
            <div className="text-lg font-bold text-foreground tabular-nums">{totalServers}</div>
          </div>
        </div>

        {/* Single-row Tablist with underline indicator */}
        <div
          role="tablist"
          aria-label="Navigasi Maintenance"
          className="flex items-center gap-1 overflow-x-auto border-b border-border px-4 bg-surface-sunken/30"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`mt-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onTabChange(tab.id)}
                className={cn(
                  'relative shrink-0 inline-flex items-center gap-2 px-3 py-3 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap',
                  selected
                    ? 'border-foreground text-foreground font-semibold'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
                <span className="px-1.5 py-0.5 rounded-full bg-secondary text-muted-foreground text-xs tabular-nums">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Panel 1: Inventaris Aplikasi */}
        <div
          role="tabpanel"
          aria-labelledby="mt-tab-apps"
          hidden={activeTab !== 'apps'}
        >
          <search className="px-4 py-2.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
              <div className="relative flex-1 min-w-44 max-w-xs">
                <Search
                  className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <label htmlFor={appSearchId} className="sr-only">
                  Cari aplikasi atau klien
                </label>
                <Input
                  id={appSearchId}
                  type="search"
                  value={appSearch}
                  onChange={(e) => onAppSearchChange(e.target.value)}
                  placeholder="Cari aplikasi, klien, stack..."
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="h-8 pl-8 text-xs"
                />
              </div>

              <label htmlFor={healthSelectId} className="sr-only">
                Filter kesehatan aplikasi
              </label>
              <select
                id={healthSelectId}
                value={healthFilter}
                onChange={(e) => onHealthFilterChange(e.target.value)}
                className="native-select h-8 min-h-8 text-xs"
              >
                <option value="all">Semua Status</option>
                <option value="healthy">Sehat</option>
                <option value="attention">Perhatian</option>
                <option value="incident">Gangguan</option>
                <option value="maintenance">Pemeliharaan</option>
              </select>
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">{apps.length} aplikasi</span>
          </search>

          {isLoadingApps ? (
            <div className="p-4 space-y-2">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ) : isErrorApps ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs text-destructive">Gagal memuat inventaris aplikasi.</p>
              <Button type="button" variant="secondary" size="sm" onClick={onRetryApps}>
                Coba Lagi
              </Button>
            </div>
          ) : apps.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-xs text-muted-foreground">Belum ada aplikasi sesuai filter.</p>
              <Button type="button" size="sm" variant="secondary" onClick={onOpenAddApp}>
                Tambah Aplikasi
              </Button>
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Inventaris aplikasi lintas klien"
              className="overflow-x-auto"
            >
              <table className="w-full min-w-max border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-surface-raised">
                  <tr className="border-b border-border text-muted-foreground text-left">
                    <th scope="col" className="px-4 py-2.5 font-medium">Aplikasi</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Stack &amp; VPS</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Versi</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Kesehatan &amp; Patch</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">SSL &amp; Domain</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Paket &amp; Jam</th>
                    <th scope="col" className="px-4 py-2.5 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {apps.map((app) => {
                    const health = getHealthBadge(app.health_status);
                    const tierSpec = getTierSpec(app.tier);
                    const sslInfo = formatExpiryCell(app.ssl_expires_at, 'SSL');
                    const domInfo = formatExpiryCell(app.domain_expires_at, 'Dom');

                    return (
                      <tr key={app.id} className="hover:bg-muted/25 transition-colors">
                        <th scope="row" className="px-4 py-3 text-left font-normal">
                          <div className="flex items-center gap-2.5">
                            {app.logo_url ? (
                              <ProgressiveImage
                                src={app.logo_url}
                                alt={`Logo ${app.name}`}
                                width={28}
                                height={28}
                                loading="lazy"
                                decoding="async"
                                wrapperClassName="h-7 w-7 rounded-lg border border-border shrink-0"
                                className="h-7 w-7 rounded-lg object-cover"
                              />
                            ) : (
                              <Avatar name={app.name} size="sm" className="rounded-lg shrink-0" />
                            )}
                            <div className="min-w-0">
                              <Link
                                href={`/apps/${app.id}`}
                                className="font-semibold text-foreground hover:text-primary hover:underline cursor-pointer"
                              >
                                {app.name}
                              </Link>
                              <div className="text-muted-foreground">
                                {app.org_name_snapshot || '-'}
                              </div>
                            </div>
                          </div>
                        </th>
                        <td className="px-4 py-3 text-foreground">
                          <div>{app.stack || '-'}</div>
                          <div className="text-muted-foreground font-mono">
                            {app.server_name
                              ? `${app.server_name}${app.server_ip ? ` (${app.server_ip})` : ''}`
                              : app.hosting_type === 'client'
                              ? 'Server Klien'
                              : 'Belum ditautkan'}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-mono font-medium text-foreground">
                            {app.current_version}
                            {app.latest_version && app.latest_version !== app.current_version && (
                              <span className="text-info"> → {app.latest_version}</span>
                            )}
                          </div>
                          <div className="text-muted-foreground tabular-nums">
                            {app.last_deployed_at ? formatDateID(app.last_deployed_at) : '-'}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span className={cn('px-2 py-0.5 rounded-md font-medium', health.cls)}>
                              {health.label}
                            </span>
                            <span className="text-muted-foreground tabular-nums">
                              {app.security_updates_month} patch/bln
                            </span>
                          </div>
                          <div className="text-muted-foreground tabular-nums mt-0.5">
                            Backup: {app.last_backup_at ? formatDateID(app.last_backup_at) : '-'}
                          </div>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <div className={sslInfo.cls}>{sslInfo.text}</div>
                          <div className={domInfo.cls}>{domInfo.text}</div>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <div className="font-medium text-foreground">
                            {tierSpec.name} · {formatIDR(app.monthly_price_idr)}
                            {getBillingPeriodSuffix(app.tier)}
                          </div>
                          <div className="text-muted-foreground">
                            {app.used_hours}/{app.included_hours} jam
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => onOpenLogUpdate(app)}
                            >
                              Catat Update
                            </Button>
                            <Link
                              href={`/apps/${app.id}`}
                              className="inline-flex items-center justify-center rounded-md border border-border/70 bg-transparent px-3 text-xs font-medium text-foreground hover:bg-secondary/70 min-h-8 transition-colors cursor-pointer"
                            >
                              Kelola
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Panel 2: Antrean Pengajuan Deploy */}
        <div
          role="tabpanel"
          aria-labelledby="mt-tab-deploys"
          hidden={activeTab !== 'deploys'}
        >
          {isLoadingDeploys ? (
            <div className="p-4 space-y-2">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ) : isErrorDeploys ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs text-destructive">Gagal memuat daftar pengajuan deploy.</p>
              <Button type="button" variant="secondary" size="sm" onClick={onRetryDeploys}>
                Coba Lagi
              </Button>
            </div>
          ) : deploys.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Belum ada pengajuan deploy dari klien.
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Antrean pengajuan deploy klien"
              className="overflow-x-auto"
            >
              <table className="w-full min-w-max border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-surface-raised">
                  <tr className="border-b border-border text-muted-foreground text-left">
                    <th scope="col" className="px-4 py-2.5 font-medium">Aplikasi &amp; Klien</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Kesiapan</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Penawaran</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Tagihan</th>
                    <th scope="col" className="px-4 py-2.5 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {deploys.map((req) => {
                    const badge = getDeployStatusBadge(req.status, req.invoice_status);
                    const readyCount =
                      Number(req.ready_backup) +
                      Number(req.ready_monitoring) +
                      Number(req.ready_security) +
                      Number(req.ready_docs);
                    const tierSpec = req.quoted_tier ? getTierSpec(req.quoted_tier) : null;

                    return (
                      <tr key={req.id} className="hover:bg-muted/25 transition-colors">
                        <th scope="row" className="px-4 py-3 text-left font-normal">
                          <div className="font-semibold text-foreground">{req.app_name}</div>
                          <div className="text-muted-foreground">
                            {req.org_name_snapshot}
                            {req.domain ? ` · ${req.domain}` : ''}
                          </div>
                        </th>
                        <td className="px-4 py-3">
                          <span className={cn('px-2 py-0.5 rounded-md font-medium', badge.cls)}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums text-foreground">
                          {readyCount}/4 siap
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          {tierSpec ? (
                            <>
                              <div className="font-medium text-foreground">
                                {tierSpec.name} · {formatIDR(req.monthly_price_idr)}
                                {getBillingPeriodSuffix(req.quoted_tier)}
                              </div>
                              <div className="text-muted-foreground">
                                Setup {formatIDR(req.setup_fee_idr)}
                              </div>
                            </>
                          ) : (
                            <span className="text-muted-foreground">Belum dinilai</span>
                          )}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          {req.invoice_number_snapshot ? (
                            <div>
                              <div className="font-mono text-foreground">
                                {req.invoice_number_snapshot}
                              </div>
                              <div className="text-muted-foreground">
                                {req.invoice_status === 'paid' ? 'Lunas' : 'Belum lunas'}
                              </div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {req.status === 'approved' ? (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => onOpenReviewDeploy(req)}
                            >
                              Aktifkan Live
                            </Button>
                          ) : req.status === 'requested' || req.status === 'quoted' ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => onOpenReviewDeploy(req)}
                            >
                              Tinjau
                            </Button>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Panel 3: Manajemen Fleet VPS Engineer */}
        <div
          role="tabpanel"
          aria-labelledby="mt-tab-servers"
          hidden={activeTab !== 'servers'}
        >
          <search className="px-4 py-2.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-44 max-w-xs">
              <Search
                className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor={serverSearchId} className="sr-only">
                Cari node VPS
              </label>
              <Input
                id={serverSearchId}
                type="search"
                value={serverSearch}
                onChange={(e) => onServerSearchChange(e.target.value)}
                placeholder="Cari nama node, IP, provider..."
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="h-8 pl-8 text-xs"
              />
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              {filteredServers.length} node VPS
            </span>
          </search>

          {serverError && (
            <div role="alert" className="mx-4 mt-3 rounded-xl bg-danger-subtle px-3 py-2 text-xs text-destructive">
              {serverError}
            </div>
          )}

          {isLoadingServers ? (
            <div className="p-4 space-y-2">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ) : isErrorServers ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs text-destructive">Gagal memuat daftar VPS.</p>
              <Button type="button" variant="secondary" size="sm" onClick={onRetryServers}>
                Coba Lagi
              </Button>
            </div>
          ) : filteredServers.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <HardDrive className="h-6 w-6 text-muted-foreground mx-auto" aria-hidden="true" />
              <p className="text-xs text-muted-foreground">Belum ada node VPS tercatat.</p>
              <Button type="button" size="sm" variant="secondary" onClick={onOpenAddServer}>
                Tambah VPS
              </Button>
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Daftar server VPS"
              className="overflow-x-auto"
            >
              <table className="w-full min-w-max border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-surface-raised">
                  <tr className="border-b border-border text-muted-foreground text-left">
                    <th scope="col" className="px-4 py-2.5 font-medium">Node &amp; OS</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Provider &amp; Region</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">IP / Host</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Spesifikasi</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Beban Aplikasi</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Biaya/Bln</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                    <th scope="col" className="px-4 py-2.5 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredServers.map((srv) => {
                    const badge = getServerBadge(srv.status);
                    return (
                      <tr key={srv.id} className="hover:bg-muted/25 transition-colors">
                        <th scope="row" className="px-4 py-3 text-left font-normal">
                          <div className="font-semibold text-foreground">{srv.name}</div>
                          <div className="text-muted-foreground">{srv.os_info || '-'}</div>
                        </th>
                        <td className="px-4 py-3 text-foreground">
                          <div>{srv.provider || '-'}</div>
                          <div className="text-muted-foreground">{srv.region || '-'}</div>
                        </td>
                        <td className="px-4 py-3 font-mono text-foreground">
                          {srv.ip_address || '-'}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-foreground">
                          {srv.vcpu} vCPU · {srv.ram_gb} GB · {srv.disk_gb} GB
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-foreground tabular-nums">
                            {srv.apps_count} aplikasi
                          </div>
                          {srv.hosted_apps.length > 0 && (
                            <div className="text-muted-foreground truncate max-w-48">
                              {srv.hosted_apps.map((a) => a.name).join(', ')}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-foreground">
                          {formatIDR(srv.monthly_cost_idr)}
                        </td>
                        <td className="px-4 py-3">
                          <span className={cn('px-2 py-0.5 rounded-md font-medium', badge.cls)}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => onEditServer(srv)}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={srv.apps_count > 0}
                              title={
                                srv.apps_count > 0
                                  ? 'Pindahkan aplikasi aktif terlebih dahulu'
                                  : 'Hapus VPS'
                              }
                              onClick={() => onDeleteServer(srv)}
                            >
                              Hapus
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
