import * as React from 'react';
import {
  Check,
  ExternalLink,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Avatar } from '@/components/ui/avatar';
import { ProgressiveImage } from '@/shared/ui/progressive-image';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/shared/lib/cn';
import { formatDateID, formatIDR } from '@/shared/lib/format';
import { buildChangeHref, buildIssueHref } from './AppDetailView';
import {
  MAINTENANCE_TIER_CATALOG,
  getBillingPeriodLabel,
  getBillingPeriodSuffix,
  getTierSpec,
} from '../utils/pricing';
import type {
  ClientApp,
  ClientDeployRequest,
  MaintenanceTier,
} from '../types/maintenance.types';

export interface ReadyProjectPrompt {
  id: string;
  title: string;
}

export interface ClientMaintenanceViewProps {
  apps: ClientApp[];
  deployRequests: ClientDeployRequest[];
  readyProjects?: ReadyProjectPrompt[];
  canApproveQuotes: boolean;
  isLoading: boolean;
  isError: boolean;
  isMutating?: boolean;
  actionError?: string | null;
  onRetry: () => void;
  onOpenRequestDeploy: (tier?: MaintenanceTier, project?: ReadyProjectPrompt) => void;
  onApproveQuote: (id: string) => void;
  onCancelDeploy: (id: string) => void;
  onPayInvoice: () => void;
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

export function ClientMaintenanceView({
  apps,
  deployRequests,
  readyProjects = [],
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
}: ClientMaintenanceViewProps) {
  const [activeTab, setActiveTab] = React.useState<ClientAppsTab>('apps');
  const [dismissedReadyIds, setDismissedReadyIds] = React.useState<string[]>([]);

  const nextReadyProject = React.useMemo(
    () => readyProjects.find((p) => !dismissedReadyIds.includes(p.id)) ?? null,
    [readyProjects, dismissedReadyIds]
  );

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

  return (
    <div className="w-full max-w-5xl mx-auto py-4 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Deploy &amp; Aplikasi
          </h1>
          <p className="text-xs text-muted-foreground">
            Status aplikasi aktif, pengajuan deploy, dan pilihan paket perawatan
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => onOpenRequestDeploy()}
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

      {!isLoading && !isError && nextReadyProject && (
        <div className="rounded-xl border border-success/30 bg-success-subtle px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2.5">
          <span className="font-medium text-foreground">
            Project <span className="font-semibold">{nextReadyProject.title}</span> sudah selesai. Ingin deploy sekarang?
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDismissedReadyIds((prev) => [...prev, nextReadyProject.id])}
              className="min-h-11 sm:min-h-8"
            >
              Belum
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => onOpenRequestDeploy(undefined, nextReadyProject)}
              className="min-h-11 sm:min-h-8"
            >
              Ya, Deploy
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-5 space-y-3" aria-busy="true" aria-label="Memuat daftar aplikasi">
          <Skeleton className="h-8 w-56 rounded" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
          <p className="text-xs text-destructive">Gagal memuat data aplikasi.</p>
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            Coba Lagi
          </Button>
        </div>
      ) : (
        <section className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="px-5 pt-3 border-b border-border flex items-center gap-5 overflow-x-auto">
            <div role="tablist" aria-label="Navigasi Aplikasi Klien" className="flex items-center gap-5">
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

          {/* Tab 1: Lean Active Apps List */}
          <div
            role="tabpanel"
            id="client-panel-apps"
            aria-labelledby="client-tab-apps"
            hidden={activeTab !== 'apps'}
          >
            {apps.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <div className="text-sm font-semibold text-foreground">
                  Belum ada aplikasi yang dirawat
                </div>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Setelah project selesai dibangun, ajukan deploy mulai dari Rp 450.000/tahun untuk situs statis.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <Button type="button" size="sm" onClick={() => onOpenRequestDeploy()}>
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
              <ul className="divide-y divide-border/70">
                {apps.map((app) => {
                  const healthMeta = getAppHealthMeta(app.health_status);
                  const tierSpec = getTierSpec(app.tier);
                  const securityText =
                    app.security_updates_month > 0
                      ? `${app.security_updates_month} pembaruan keamanan diterapkan bulan ini`
                      : 'Pemantauan aktif';

                  return (
                    <li
                      key={app.id}
                      className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-surface-raised/40 transition-colors"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        {app.logo_url ? (
                          <ProgressiveImage
                            src={app.logo_url}
                            alt={`Logo ${app.name}`}
                            width={40}
                            height={40}
                            loading="lazy"
                            decoding="async"
                            wrapperClassName="h-10 w-10 rounded-xl border border-border shrink-0"
                            className="h-10 w-10 rounded-xl object-cover"
                          />
                        ) : (
                          <Avatar name={app.name} size="default" className="rounded-xl shrink-0" />
                        )}

                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/apps/${app.id}`}
                              className="text-sm font-semibold text-foreground hover:underline cursor-pointer truncate"
                            >
                              {app.name}
                            </Link>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium',
                                healthMeta.badgeClass
                              )}
                            >
                              <span className={cn('h-1.5 w-1.5 rounded-full', healthMeta.dotClass)} />
                              <span>{healthMeta.label}</span>
                            </span>
                            <span className="font-mono text-xs text-muted-foreground">
                              {app.current_version || 'v1.0.0'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span>{tierSpec.name}</span>
                            <span>·</span>
                            <span className="tabular-nums">
                              {formatIDR(app.monthly_price_idr)}
                              {getBillingPeriodSuffix(app.tier)}
                            </span>
                            <span>·</span>
                            <span className="tabular-nums">
                              {app.used_hours}/{app.included_hours} jam/{getBillingPeriodLabel(app.tier)}
                            </span>
                            {app.app_url && (
                              <>
                                <span>·</span>
                                <span className="font-mono truncate">
                                  {app.app_url.replace(/^https?:\/\//, '')}
                                </span>
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 text-xs text-foreground">
                            <ShieldCheck className="h-3.5 w-3.5 text-success shrink-0" aria-hidden="true" />
                            <span>{securityText}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 pl-13 lg:pl-0">
                        <Link
                          href={`/apps/${app.id}`}
                          className="inline-flex items-center px-3 py-1.5 rounded-xl bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-8"
                        >
                          Detail
                        </Link>
                        {app.app_url && (
                          <a
                            href={app.app_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-surface-raised text-xs font-medium text-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-8"
                          >
                            <span>Buka Situs</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                        <Link
                          href={buildIssueHref(app)}
                          className="inline-flex items-center px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-surface-raised text-xs font-medium text-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-8"
                        >
                          Lapor Masalah
                        </Link>
                        <Link
                          href={buildChangeHref(app)}
                          className="inline-flex items-center px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-xs font-medium text-primary-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-8"
                        >
                          Minta Ubah
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Tab 2: Active Deploy Requests */}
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
                  Pilih paket &amp; spesifikasi kapasitas saat mengajukan deploy agar tim menyiapkan penawaran yang tepat.
                </p>
                <Button type="button" size="sm" onClick={() => onOpenRequestDeploy()}>
                  Ajukan Deploy
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {activeDeploys.map((req) => {
                  const statusMeta = getDeployStatusMeta(req.status, req.invoice_status);
                  const tierSpec = req.quoted_tier ? getTierSpec(req.quoted_tier) : null;
                  const reqTierSpec = req.requested_tier ? getTierSpec(req.requested_tier) : null;
                  const unpaidApproved =
                    req.status === 'approved' &&
                    Boolean(req.invoice_ref) &&
                    req.invoice_status !== 'paid';

                  return (
                    <article
                      key={req.id}
                      className="rounded-2xl border border-border bg-surface-raised/50 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-sm font-semibold text-foreground truncate">
                              {req.app_name}
                            </h2>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium',
                                statusMeta.badgeClass
                              )}
                            >
                              <span className={cn('h-1.5 w-1.5 rounded-full', statusMeta.dotClass)} />
                              <span>{statusMeta.label}</span>
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {req.hosting_type === 'client' ? 'Server milik klien' : 'Dikelola GiLabs'}
                            {req.domain ? ` · ${req.domain}` : ''}
                            {req.target_go_live_date ? ` · Target ${formatDateID(req.target_go_live_date)}` : ''}
                          </p>
                          {(reqTierSpec || req.requested_spec) && (
                            <p className="text-xs text-muted-foreground">
                              {reqTierSpec ? `Paket ${reqTierSpec.name}` : ''}
                              {reqTierSpec && req.requested_spec ? ' · ' : ''}
                              {req.requested_spec || ''}
                            </p>
                          )}
                        </div>

                        {(req.status === 'requested' || req.status === 'quoted') && (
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
                              <div className="text-muted-foreground">Setup Sekali</div>
                              <div className="font-semibold text-foreground tabular-nums">
                                {formatIDR(req.setup_fee_idr)}
                              </div>
                            </div>
                            <div>
                              <div className="text-muted-foreground">
                                {tierSpec ? tierSpec.name : 'Maintenance'}
                              </div>
                              <div className="font-semibold text-foreground tabular-nums">
                                {formatIDR(req.monthly_price_idr)}
                                {getBillingPeriodSuffix(req.quoted_tier)} · {req.included_hours} jam
                              </div>
                            </div>
                            <div>
                              <div className="text-muted-foreground">Pihak Ketiga</div>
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
                            <Button type="button" size="sm" onClick={onPayInvoice}>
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
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Tab 3: Billing-Style Pricing Tiers (Tier 0 Static Yearly .. Tier 4 Enterprise) */}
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
                  Mulai dari Rp 450.000/tahun khusus situs statis hingga paket enterprise SLA penuh.
                </p>
              </div>
              <span className="text-xs text-muted-foreground">
                Biaya hosting, domain, dan API pihak ketiga terpisah
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {MAINTENANCE_TIER_CATALOG.map((tier) => {
                const isStatic = tier.code === 'static';
                const isStandard = tier.code === 'standard';
                const isYearly = tier.billing_cycle === 'yearly';
                const maxText = tier.is_open_ended_max
                  ? `${formatIDR(tier.max_monthly_idr)}+`
                  : formatIDR(tier.max_monthly_idr);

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
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                          {tier.tier_label}
                        </span>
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

                      <h3 className="text-base font-semibold tracking-tight text-foreground">
                        {tier.name}
                      </h3>

                      <div className="space-y-1">
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                          <span className="text-lg font-bold tracking-tight text-foreground tabular-nums">
                            {formatIDR(tier.min_monthly_idr)} - {maxText}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            / {isYearly ? 'tahun' : 'bulan'}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">{tier.examples}</p>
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
                      onClick={() => onOpenRequestDeploy(tier.code)}
                      className="w-full rounded-xl min-h-[44px] sm:min-h-10"
                    >
                      Ajukan Deploy
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
