import * as React from 'react';
import { AlertTriangle, ExternalLink, Plus, ShieldCheck } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/shared/lib/cn';
import { formatDateID, formatIDR } from '@/shared/lib/format';
import { MAINTENANCE_TIER_CATALOG, daysUntilDate, getTierSpec } from '../utils/pricing';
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

function getAppHealthMeta(health: ClientApp['health_status']) {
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

function getDeployStatusMeta(status: ClientDeployRequest['status'], invoiceStatus?: string) {
  switch (status) {
    case 'quoted':
      return { label: 'Penawaran Siap', badgeClass: 'bg-info-subtle text-info' };
    case 'approved':
      return invoiceStatus === 'paid'
        ? { label: 'Siap Tayang', badgeClass: 'bg-success-subtle text-success' }
        : { label: 'Menunggu Bayar', badgeClass: 'bg-warning-subtle text-warning' };
    case 'live':
      return { label: 'Aktif', badgeClass: 'bg-success-subtle text-success' };
    case 'rejected':
      return { label: 'Ditolak', badgeClass: 'bg-danger-subtle text-danger' };
    case 'cancelled':
      return { label: 'Dibatalkan', badgeClass: 'bg-secondary text-muted-foreground' };
    default:
      return { label: 'Diminta', badgeClass: 'bg-warning-subtle text-warning' };
  }
}

function getExpirySummary(sslDate?: string | null, domainDate?: string | null): {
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
    return { text: `Perlu perpanjang (${minDays} hari)`, toneClass: 'text-danger font-medium' };
  }
  if (minDays <= 30) {
    return { text: `Segera diperbarui (${minDays} hari)`, toneClass: 'text-warning font-medium' };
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
  const activeDeploys = deployRequests.filter(
    (r) => r.status !== 'live' && r.status !== 'cancelled'
  );

  return (
    <div className="w-full max-w-3xl mx-auto py-4 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h1 className="text-xl font-bold tracking-tight text-foreground">Aplikasi</h1>
          <p className="text-xs text-muted-foreground">
            Status kesehatan, pembaruan keamanan, dan pengajuan deploy aplikasi Anda
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={onOpenRequestDeploy}
          className="min-h-11 sm:min-h-9"
        >
          <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
          <span>Ajukan Deploy</span>
        </Button>
      </header>

      {actionError && (
        <div role="alert" className="rounded-xl border border-danger/40 bg-danger-subtle px-4 py-3 text-xs text-destructive">
          {actionError}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Memuat daftar aplikasi">
          {[0, 1].map((idx) => (
            <div key={idx} className="threads-container p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-xl shrink-0" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-44 rounded" />
                    <Skeleton className="h-3 w-32 rounded" />
                  </div>
                </div>
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <Skeleton className="h-14 w-full rounded-xl" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="threads-container p-8 text-center space-y-3">
          <p className="text-xs text-destructive">Gagal memuat data aplikasi.</p>
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            Coba Lagi
          </Button>
        </div>
      ) : (
        <>
          {activeDeploys.length > 0 && (
            <section aria-label="Pengajuan Deploy Aktif" className="space-y-2.5">
              <h2 className="text-xs font-semibold text-muted-foreground">
                Pengajuan Deploy ({activeDeploys.length})
              </h2>
              <div className="space-y-2.5">
                {activeDeploys.map((req) => {
                  const statusMeta = getDeployStatusMeta(req.status, req.invoice_status);
                  const tierSpec = req.quoted_tier ? getTierSpec(req.quoted_tier) : null;
                  const unpaidApproved =
                    req.status === 'approved' &&
                    Boolean(req.invoice_ref) &&
                    req.invoice_status !== 'paid';

                  return (
                    <article key={req.id} className="threads-container p-4 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-foreground truncate">
                              {req.app_name}
                            </h3>
                            <span
                              className={cn(
                                'px-2 py-0.5 rounded-full text-xs font-medium',
                                statusMeta.badgeClass
                              )}
                            >
                              {statusMeta.label}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {req.hosting_type === 'client' ? 'Server milik klien' : 'Dikelola GiLabs'}
                            {req.domain ? ` · ${req.domain}` : ''}
                            {req.target_go_live_date
                              ? ` · Target ${formatDateID(req.target_go_live_date)}`
                              : ''}
                          </p>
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
                        <div className="rounded-xl border border-border bg-surface-raised p-3.5 space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                            <div>
                              <div className="text-muted-foreground">Setup Sekali Bayar</div>
                              <div className="font-semibold text-foreground tabular-nums">
                                {formatIDR(req.setup_fee_idr)}
                              </div>
                            </div>
                            <div>
                              <div className="text-muted-foreground">
                                Maintenance {tierSpec ? tierSpec.name : ''}
                              </div>
                              <div className="font-semibold text-foreground tabular-nums">
                                {formatIDR(req.monthly_price_idr)}/bln · {req.included_hours} jam
                              </div>
                            </div>
                            <div>
                              <div className="text-muted-foreground">Estimasi Pihak Ketiga</div>
                              <div className="font-semibold text-foreground tabular-nums">
                                {req.third_party_est_idr > 0
                                  ? `${formatIDR(req.third_party_est_idr)}/bln`
                                  : 'Terpisah sesuai pemakaian'}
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
                                  Tagihan diterbitkan setelah Anda menyetujui penawaran ini.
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
                        <div className="rounded-xl border border-border bg-surface-raised p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="text-muted-foreground">Tagihan: </span>
                            <span className="font-semibold text-foreground">
                              {req.invoice_number_snapshot || 'Diterbitkan'}
                            </span>
                            <span className="text-muted-foreground">
                              {unpaidApproved
                                ? ' · Selesaikan pembayaran agar tim menyiapkan go-live.'
                                : ' · Pembayaran terverifikasi, tim sedang menyiapkan tayang.'}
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
            </section>
          )}

          {apps.length === 0 ? (
            <section className="space-y-4">
              <div className="threads-container p-8 text-center space-y-3">
                <div className="text-sm font-semibold text-foreground">
                  Belum ada aplikasi yang dirawat
                </div>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Saat project selesai dibangun, Anda dapat mengajukan deploy dan pemeliharaan berkala dari sini.
                </p>
                <div className="pt-1">
                  <Button type="button" size="sm" onClick={onOpenRequestDeploy}>
                    Ajukan Deploy
                  </Button>
                </div>
              </div>

              <div className="threads-container p-5 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-xs font-semibold text-foreground">
                    Estimasi Paket Maintenance
                  </h2>
                  <span className="text-xs text-muted-foreground">
                    Biaya hosting, domain, dan API pihak ketiga terpisah
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MAINTENANCE_TIER_CATALOG.map((tier) => (
                    <div
                      key={tier.code}
                      className="rounded-xl border border-border bg-surface-raised p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">{tier.name}</span>
                        <span className="text-xs font-medium text-foreground tabular-nums">
                          {formatIDR(tier.min_monthly_idr)} - {formatIDR(tier.max_monthly_idr)}/bln
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">{tier.examples}</p>
                      <p className="text-xs text-muted-foreground">{tier.summary}</p>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Pemeliharaan berfokus pada pemantauan, backup, dan pembaruan berkala sesuai jatah jam bulanan, bukan pengembangan fitur baru tanpa batas atau penetration test.
                </p>
              </div>
            </section>
          ) : (
            <section aria-label="Aplikasi Aktif" className="space-y-3">
              {apps.map((app) => {
                const healthMeta = getAppHealthMeta(app.health_status);
                const tierSpec = getTierSpec(app.tier);
                const expiry = getExpirySummary(app.ssl_expires_at, app.domain_expires_at);
                const securityText =
                  app.security_updates_month > 0
                    ? `${app.security_updates_month} pembaruan keamanan diterapkan bulan ini`
                    : 'Belum ada pembaruan keamanan bulan ini';

                return (
                  <article key={app.id} className="threads-container p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {app.logo_url ? (
                          <img
                            src={app.logo_url}
                            alt={`Logo ${app.name}`}
                            width={40}
                            height={40}
                            className="h-10 w-10 rounded-xl object-cover border border-border shrink-0"
                          />
                        ) : (
                          <Avatar name={app.name} size="default" className="rounded-xl shrink-0" />
                        )}

                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-sm font-bold text-foreground truncate">
                              {app.name}
                            </h2>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium',
                                healthMeta.badgeClass
                              )}
                            >
                              <span className={cn('h-1.5 w-1.5 rounded-full', healthMeta.dotClass)} />
                              <span>{healthMeta.label}</span>
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-1.5">
                            <span>Paket {tierSpec.name}</span>
                            <span>·</span>
                            <span className="tabular-nums">{formatIDR(app.monthly_price_idr)}/bln</span>
                            {app.app_url && (
                              <>
                                <span>·</span>
                                <span className="font-mono truncate">{app.app_url.replace(/^https?:\/\//, '')}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {app.app_url && (
                        <a
                          href={app.app_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer min-h-9"
                        >
                          <span>Buka Situs</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-border bg-surface-raised p-3.5 text-xs">
                      <div className="space-y-0.5">
                        <div className="text-muted-foreground">Versi Terpasang</div>
                        <div className="font-mono font-semibold text-foreground">
                          {app.current_version || 'v1.0.0'}
                        </div>
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-muted-foreground">Pembaruan Terakhir</div>
                        <div className="text-foreground tabular-nums">
                          {app.last_security_update_at
                            ? formatDateID(app.last_security_update_at)
                            : formatDateID(app.last_deployed_at)}
                        </div>
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-muted-foreground">Jatah Jam</div>
                        <div className="font-semibold text-foreground tabular-nums">
                          {app.used_hours}/{app.included_hours} jam
                        </div>
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-muted-foreground">SSL &amp; Domain</div>
                        <div className={expiry.toneClass}>{expiry.text}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl bg-surface-sunken/70 px-3.5 py-2.5 text-xs text-foreground">
                      {app.health_status === 'incident' ? (
                        <AlertTriangle className="h-4 w-4 text-danger shrink-0" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="h-4 w-4 text-success shrink-0" aria-hidden="true" />
                      )}
                      <span>{securityText}</span>
                    </div>

                    {app.recent_updates && app.recent_updates.length > 0 && (
                      <details className="rounded-xl border border-border/70 px-3.5 py-2 text-xs">
                        <summary className="font-medium text-muted-foreground hover:text-foreground cursor-pointer">
                          Riwayat Pemeliharaan ({app.recent_updates.length})
                        </summary>
                        <ul className="mt-2.5 space-y-2 border-t border-border/50 pt-2.5">
                          {app.recent_updates.map((log) => (
                            <li key={log.id} className="flex items-start justify-between gap-3">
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
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-border/50">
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
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}
    </div>
  );
}
