import * as React from 'react';
import { ArrowLeft, CheckCircle2, ExternalLink, Paperclip, Pencil, Plus, ShieldCheck } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ProgressiveImage } from '@/shared/ui/progressive-image';
import { cn } from '@/shared/lib/cn';
import { formatDateID, formatIDR } from '@/shared/lib/format';
import { getBillingPeriodSuffix, getTierSpec } from '../utils/pricing';
import type { AppTicket, ClientApp, StaffApp, UpdateLog, UpdateLogKind } from '../types/maintenance.types';

export interface AppDetailViewProps {
  app: (ClientApp | StaffApp) | null;
  isStaff: boolean;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onEditApp?: (app: StaffApp) => void;
  onOpenLogUpdate?: (app: StaffApp) => void;
  updates?: UpdateLog[];
  totalUpdates?: number;
  hasMoreUpdates?: boolean;
  isLoadingMoreUpdates?: boolean;
  onLoadMoreUpdates?: () => void;
  openTickets?: AppTicket[];
  onResolveTicket?: (ticket: AppTicket) => void;
}

const UPDATE_KIND_META: Record<
  UpdateLogKind,
  { label: string; pillClass: string }
> = {
  feature: { label: 'Fitur Baru', pillClass: 'bg-info-subtle text-info' },
  improvement: { label: 'Peningkatan', pillClass: 'bg-primary/10 text-primary' },
  bugfix: { label: 'Perbaikan Bug', pillClass: 'bg-warning-subtle text-warning' },
  security: { label: 'Keamanan', pillClass: 'bg-success-subtle text-success' },
  version: { label: 'Rilis Versi', pillClass: 'bg-info-subtle text-info' },
  backup: { label: 'Backup', pillClass: 'bg-secondary text-foreground' },
  ssl: { label: 'SSL & Domain', pillClass: 'bg-warning-subtle text-warning' },
  incident: { label: 'Insiden', pillClass: 'bg-danger-subtle text-danger' },
};

function getHealthBadge(health: ClientApp['health_status']) {
  switch (health) {
    case 'attention':
      return { label: 'Perhatian', badgeClass: 'bg-warning-subtle text-warning', dotClass: 'bg-warning' };
    case 'incident':
      return { label: 'Gangguan', badgeClass: 'bg-danger-subtle text-danger', dotClass: 'bg-danger' };
    case 'maintenance':
      return { label: 'Pemeliharaan', badgeClass: 'bg-info-subtle text-info', dotClass: 'bg-info' };
    default:
      return { label: 'Sehat', badgeClass: 'bg-success-subtle text-success', dotClass: 'bg-success' };
  }
}

function isStaffApp(app: ClientApp | StaffApp): app is StaffApp {
  return 'org_name_snapshot' in app || 'server_name' in app || 'repo_url' in app;
}

export function buildIssueHref(app: ClientApp) {
  return `/apps/${app.id}/report?kind=bug`;
}

export function buildChangeHref(app: ClientApp) {
  return `/apps/${app.id}/report?kind=improvement`;
}

export function AppDetailView({
  app,
  isStaff,
  isLoading,
  isError,
  onRetry,
  onEditApp,
  onOpenLogUpdate,
  updates,
  totalUpdates,
  hasMoreUpdates = false,
  isLoadingMoreUpdates = false,
  onLoadMoreUpdates,
  openTickets = [],
  onResolveTicket,
}: AppDetailViewProps) {
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!hasMoreUpdates || !onLoadMoreUpdates || isLoadingMoreUpdates) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMoreUpdates();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMoreUpdates, isLoadingMoreUpdates, onLoadMoreUpdates]);
  if (isLoading) {
    return (
      <div className="w-full max-w-4xl mx-auto py-4 space-y-6" aria-busy="true" aria-label="Memuat detail aplikasi">
        <Skeleton className="h-4 w-24 rounded" />
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-11 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-48 rounded" />
              <Skeleton className="h-3.5 w-36 rounded" />
            </div>
          </div>
          <Skeleton className="h-9 w-28 rounded-xl" />
        </div>
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !app) {
    return (
      <div className="w-full max-w-4xl mx-auto py-8 space-y-4">
        <Link
          href="/apps"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Aplikasi</span>
        </Link>
        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
          <p className="text-xs text-destructive">
            {isError ? 'Gagal memuat detail aplikasi.' : 'Aplikasi tidak ditemukan.'}
          </p>
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            Coba Lagi
          </Button>
        </div>
      </div>
    );
  }

  const healthMeta = getHealthBadge(app.health_status);
  const tierSpec = getTierSpec(app.tier);
  const staffData = isStaff && isStaffApp(app) ? app : null;
  const timelineLogs = updates ?? app.recent_updates ?? [];

  return (
    <div className="w-full max-w-6xl mx-auto py-4 space-y-6">
      <div className="space-y-4">
        <Link
          href="/apps"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Aplikasi</span>
        </Link>

        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {app.logo_url ? (
              <ProgressiveImage
                src={app.logo_url}
                alt={`Logo ${app.name}`}
                width={44}
                height={44}
                decoding="async"
                wrapperClassName="h-11 w-11 rounded-xl border border-border shrink-0"
                className="h-11 w-11 rounded-xl object-cover"
              />
            ) : (
              <Avatar name={app.name} size="default" className="h-11 w-11 rounded-xl shrink-0" />
            )}

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-foreground truncate">
                  {app.name}
                </h1>
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium',
                    healthMeta.badgeClass
                  )}
                >
                  <span className={cn('h-1.5 w-1.5 rounded-full', healthMeta.dotClass)} />
                  <span>{healthMeta.label}</span>
                </span>
              </div>
              <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-1.5">
                {staffData?.org_name_snapshot && (
                  <>
                    <span className="font-medium text-foreground">
                      {staffData.org_name_snapshot}
                    </span>
                    <span>·</span>
                  </>
                )}
                <span>{tierSpec.name}</span>
                <span>·</span>
                <span className="tabular-nums">
                  {formatIDR(app.monthly_price_idr)}
                  {getBillingPeriodSuffix(app.tier)}
                </span>
                {app.app_url && (
                  <>
                    <span>·</span>
                    <span className="font-mono">{app.app_url.replace(/^https?:\/\//, '')}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {app.app_url && (
              <a
                href={app.app_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-9"
              >
                <span>Buka Situs</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}

            {isStaff && staffData ? (
              <>
                {onEditApp && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onEditApp(staffData)}
                    className="min-h-[44px] sm:min-h-9"
                  >
                    <Pencil className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                    <span>Edit</span>
                  </Button>
                )}
                {onOpenLogUpdate && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onOpenLogUpdate(staffData)}
                    className="min-h-[44px] sm:min-h-9"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                    <span>Catat Update</span>
                  </Button>
                )}
              </>
            ) : (
              <>
                <Link
                  href={buildIssueHref(app)}
                  className="inline-flex items-center px-3 py-2 rounded-xl border border-border bg-card hover:bg-surface-raised text-xs font-medium text-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-9"
                >
                  Lapor Masalah
                </Link>
                <Link
                  href={buildChangeHref(app)}
                  className="inline-flex items-center px-3 py-2 rounded-xl bg-primary hover:bg-primary-hover text-xs font-medium text-primary-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-9"
                >
                  Minta Ubah
                </Link>
              </>
            )}
          </div>
        </header>
      </div>

      {/* Lean Specifications & Status Row */}
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-2xl border border-border bg-card p-5 text-xs">
        <div className="space-y-1">
          <dt className="text-muted-foreground">Versi Terpasang</dt>
          <dd className="font-mono font-semibold text-foreground text-sm">
            {app.current_version || 'v1.0.0'}
          </dd>
        </div>

        <div className="space-y-1">
          <dt className="text-muted-foreground">Jatah Jam</dt>
          <dd className="font-semibold text-foreground text-sm tabular-nums">
            {app.used_hours}/{app.included_hours} jam
          </dd>
        </div>

        <div className="space-y-1">
          <dt className="text-muted-foreground">Keamanan Bulan Ini</dt>
          <dd className="flex items-center gap-1.5 text-foreground font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-success shrink-0" aria-hidden="true" />
            <span>
              {app.security_updates_month > 0
                ? `${app.security_updates_month} pembaruan keamanan diterapkan bulan ini`
                : 'Terpantau normal'}
            </span>
          </dd>
        </div>

        {staffData ? (
          <div className="space-y-1">
            <dt className="text-muted-foreground">Stack &amp; VPS</dt>
            <dd className="text-foreground truncate">
              {staffData.stack || '-'} · {staffData.server_name || 'Belum ditautkan'}
            </dd>
          </div>
        ) : (
          <div className="space-y-1">
            <dt className="text-muted-foreground">SSL &amp; Domain</dt>
            <dd className="text-foreground tabular-nums">
              {app.ssl_expires_at ? `SSL s/d ${formatDateID(app.ssl_expires_at)}` : 'Terjadwal normal'}
            </dd>
          </div>
        )}
      </dl>

      {staffData && (staffData.repo_url || staffData.notes || staffData.last_backup_at) && (
        <div className="rounded-2xl border border-border bg-surface-raised/40 px-5 py-4 flex flex-wrap gap-6 text-xs text-muted-foreground">
          {staffData.repo_url && (
            <div>
              <span className="font-medium text-foreground">Repo: </span>
              <span className="font-mono">{staffData.repo_url}</span>
            </div>
          )}
          <div>
            <span className="font-medium text-foreground">Backup Terakhir: </span>
            <span className="tabular-nums">{formatDateID(staffData.last_backup_at)}</span>
          </div>
          {staffData.notes && (
            <div className="basis-full text-foreground/90">
              <span className="font-medium text-muted-foreground">Catatan Operasional: </span>
              {staffData.notes}
            </div>
          )}
        </div>
      )}

      {/* Unified 2-Column Grid: Left = Clean Timeline, Right = Active Issues & Changes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-1">
        <section
          aria-label="Riwayat Pemeliharaan & Rilis"
          className="lg:col-span-7 space-y-4"
        >
          {timelineLogs.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
              <p className="text-xs text-muted-foreground">
                Belum ada pembaruan yang tercatat pada aplikasi ini.
              </p>
              {isStaff && staffData && onOpenLogUpdate && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenLogUpdate(staffData)}
                >
                  Catat Update
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <ol className="space-y-0">
                {timelineLogs.map((log, idx) => {
                  const kindMeta = UPDATE_KIND_META[log.kind] ?? UPDATE_KIND_META.security;
                  const isLatest = idx === 0;
                  const isLast = idx === timelineLogs.length - 1;

                  return (
                    <li
                      key={log.id}
                      className="grid grid-cols-1 sm:grid-cols-[110px_28px_1fr] gap-2 sm:gap-3"
                    >
                      <div className="text-xs text-muted-foreground sm:text-right pt-0.5 tabular-nums">
                        {formatDateID(log.created_at)}
                      </div>

                      <div className="hidden sm:flex flex-col items-center">
                        <span
                          className={cn(
                            'h-3 w-3 rounded-full border-2 mt-1 shrink-0 bg-surface',
                            isLatest ? 'border-foreground' : 'border-border-strong'
                          )}
                          aria-hidden="true"
                        />
                        {!isLast && (
                          <span className="w-px flex-1 bg-border mt-1.5 min-h-8" aria-hidden="true" />
                        )}
                      </div>

                      <div className={cn('space-y-2', !isLast ? 'pb-7' : 'pb-2')}>
                        <div className="flex flex-wrap items-baseline gap-2">
                          {log.version_label && (
                            <span className="font-mono text-sm font-semibold text-foreground">
                              {log.version_label}
                            </span>
                          )}
                          <span className="text-sm font-semibold text-foreground">
                            {kindMeta.label}
                          </span>
                        </div>

                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {log.summary}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <span
                            className={cn(
                              'px-2.5 py-0.5 rounded-full text-xs font-medium',
                              kindMeta.pillClass
                            )}
                          >
                            {kindMeta.label}
                          </span>
                          {log.version_label && (
                            <span className="px-2.5 py-0.5 rounded-full border border-border bg-surface-raised text-xs text-muted-foreground font-mono">
                              {log.version_label}
                            </span>
                          )}
                          {log.actor_name && (
                            <span className="px-2.5 py-0.5 rounded-full border border-border bg-surface-raised text-xs text-muted-foreground">
                              {log.actor_name}
                            </span>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>

              {hasMoreUpdates && onLoadMoreUpdates && (
                <div ref={sentinelRef} className="pt-1 flex justify-center">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    isLoading={isLoadingMoreUpdates}
                    onClick={onLoadMoreUpdates}
                  >
                    Muat Lagi
                  </Button>
                </div>
              )}

              {typeof totalUpdates === 'number' && totalUpdates > 0 && (
                <p className="text-xs text-muted-foreground text-center tabular-nums">
                  {timelineLogs.length} dari {totalUpdates} catatan
                </p>
              )}
            </div>
          )}
        </section>

        <aside
          aria-label="Masalah & Perubahan"
          className="lg:col-span-5 rounded-2xl border border-border bg-card overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">Masalah &amp; Perubahan</h2>
            <span
              className={cn(
                'px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums',
                openTickets.length > 0
                  ? 'bg-warning-subtle text-warning'
                  : 'bg-secondary text-muted-foreground'
              )}
            >
              {openTickets.length}
            </span>
          </div>

          {openTickets.length === 0 ? (
            <div className="p-6 text-center space-y-1.5">
              <p className="text-xs font-medium text-foreground">Semua laporan sudah selesai</p>
              <p className="text-xs text-muted-foreground">
                Tidak ada laporan masalah atau permintaan perubahan yang masih diproses.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {openTickets.map((t) => {
                const isBug = t.kind === 'bug';
                const attachmentBase = isStaff ? '/api/v1/staff/assets' : '/api/v1/assets';

                return (
                  <li key={t.id} className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-xs font-medium',
                          isBug
                            ? 'bg-danger-subtle text-danger'
                            : 'bg-info-subtle text-info'
                        )}
                      >
                        {isBug ? 'Lapor Masalah' : 'Minta Ubah'}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {formatDateID(t.created_at)}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-foreground">{t.title}</p>
                      {t.description && (
                        <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                          {t.description}
                        </p>
                      )}
                    </div>

                    {t.attachments && t.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {t.attachments.map((att) => (
                          <a
                            key={att.asset_id}
                            href={`${attachmentBase}/${encodeURIComponent(att.asset_id)}/content`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-border bg-surface-raised text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          >
                            <Paperclip className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="max-w-40 truncate">{att.name}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    {isStaff && onResolveTicket && (
                      <div className="pt-1 flex justify-end">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => onResolveTicket(t)}
                          className="min-h-[44px] sm:min-h-8"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                          <span>Selesaikan</span>
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
