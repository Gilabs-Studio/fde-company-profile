import * as React from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  CreditCard,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import { formatDateID, formatIDR } from "@/shared/lib/format";
import type { StaffBillingAnalytics } from "../types/billing.types";

export interface AdminBillingDashboardProps {
  analytics: StaffBillingAnalytics | null;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onSelectClient?: (orgId: string) => void;
}

function formatCompactIDR(value: number): string {
  if (value <= 0) return "Rp0";
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    return `Rp${jt % 1 === 0 ? jt.toFixed(0) : jt.toFixed(1).replace(".", ",")} jt`;
  }
  return formatIDR(value);
}

export function AdminBillingDashboard({
  analytics,
  isLoading,
  isError,
  onRetry,
  onSelectClient,
}: AdminBillingDashboardProps) {
  const trend = analytics?.monthly_trend ?? [];
  const buyers = analytics?.recent_buyers ?? [];
  const summary = analytics?.summary;

  const maxCount = Math.max(1, ...trend.map((pt) => pt.purchase_count));
  const chartWidth = 600;
  const chartHeight = 140;
  const topPad = 24;
  const usableHeight = chartHeight - topPad;
  const colStep = trend.length > 0 ? chartWidth / trend.length : 100;
  const barWidth = 44;

  return (
    <section className="w-full max-w-4xl mx-auto pt-4 space-y-6" aria-labelledby="admin-dashboard-heading">
      <div className="space-y-0.5">
        <h1 id="admin-dashboard-heading" className="text-xl font-bold tracking-tight text-foreground">
          Dashboard Admin
        </h1>
        <p className="text-xs text-muted-foreground">
          Ringkasan pembelian paket, tren transaksi 6 bulan, dan langganan klien aktif
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <Skeleton className="h-64 w-full rounded-2xl lg:col-span-3" />
            <Skeleton className="h-64 w-full rounded-2xl lg:col-span-2" />
          </div>
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-card p-6 text-center space-y-3">
          <p className="text-xs text-destructive">Gagal memuat ringkasan pembelian &amp; tren langganan.</p>
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            Coba Lagi
          </Button>
        </div>
      ) : (
        <>
          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-border bg-card p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Klien Aktif</span>
                <Users className="h-4 w-4 text-primary" aria-hidden="true" />
              </div>
              <p className="text-xl font-bold tracking-tight text-foreground tabular-nums">
                {summary?.active_clients ?? 0}
              </p>
              <p className="text-xs text-muted-foreground">Langganan berjalan</p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>MRR Aktif</span>
                <CreditCard className="h-4 w-4 text-success" aria-hidden="true" />
              </div>
              <p className="text-xl font-bold tracking-tight text-foreground tabular-nums">
                {formatIDR(summary?.active_mrr_idr ?? 0)}
              </p>
              <p className="text-xs text-muted-foreground">Nilai berulang bulanan</p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Pembelian (30h)</span>
                <ShoppingBag className="h-4 w-4 text-info" aria-hidden="true" />
              </div>
              <p className="text-xl font-bold tracking-tight text-foreground tabular-nums">
                {summary?.purchases_30d ?? 0}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {formatIDR(summary?.revenue_30d_idr ?? 0)}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Segera Berakhir</span>
                <Clock
                  className={cn(
                    "h-4 w-4",
                    (summary?.expiring_soon_count ?? 0) > 0 ? "text-warning" : "text-muted-foreground"
                  )}
                  aria-hidden="true"
                />
              </div>
              <p className="text-xl font-bold tracking-tight text-foreground tabular-nums">
                {summary?.expiring_soon_count ?? 0}
              </p>
              <p className="text-xs text-muted-foreground">Sisa masa ≤ 7 hari</p>
            </div>
          </div>

          {/* Trend Chart + Recent Buyers */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <figure className="lg:col-span-3 rounded-2xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <h2 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <TrendingUp className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span>Tren Pembelian (6 Bulan)</span>
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Jumlah transaksi lunas dan pendapatan per bulan
                  </p>
                </div>
              </div>

              {trend.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted-foreground">
                  Belum ada riwayat transaksi bulanan.
                </div>
              ) : (
                <>
                  <svg
                    viewBox="0 0 600 175"
                    role="img"
                    aria-label="Grafik tren jumlah pembelian 6 bulan terakhir"
                    className="w-full h-44 overflow-visible"
                  >
                    {trend.map((pt, idx) => {
                      const cx = idx * colStep + colStep / 2;
                      const barX = cx - barWidth / 2;
                      const ratio = pt.purchase_count / maxCount;
                      const rawBarH = pt.purchase_count > 0 ? Math.max(10, Math.round(ratio * usableHeight)) : 4;
                      const barY = topPad + usableHeight - rawBarH;

                      return (
                        <g key={pt.month_key}>
                          <title>
                            {`${pt.label}: ${pt.purchase_count} pembelian (${formatIDR(pt.revenue_idr)})`}
                          </title>
                          <rect
                            x={barX}
                            y={topPad}
                            width={barWidth}
                            height={usableHeight}
                            rx={6}
                            className="fill-muted/35"
                          />
                          <rect
                            x={barX}
                            y={barY}
                            width={barWidth}
                            height={rawBarH}
                            rx={6}
                            className={cn(
                              "transition-colors",
                              pt.purchase_count > 0 ? "fill-primary" : "fill-border"
                            )}
                          />
                          <text
                            x={cx}
                            y={Math.max(14, barY - 6)}
                            textAnchor="middle"
                            className="fill-foreground text-xs font-semibold tabular-nums"
                          >
                            {pt.purchase_count}
                          </text>
                          <text
                            x={cx}
                            y={166}
                            textAnchor="middle"
                            className="fill-muted-foreground text-xs"
                          >
                            {pt.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  <dl className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2 border-t border-border/60">
                    {trend.map((pt) => (
                      <div key={pt.month_key} className="text-center space-y-0.5">
                        <dt className="text-xs text-muted-foreground">{pt.label}</dt>
                        <dd className="text-xs font-medium text-foreground tabular-nums">
                          {formatCompactIDR(pt.revenue_idr)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
              <figcaption className="sr-only">
                Tren jumlah pembelian dan pendapatan paket langganan selama enam bulan terakhir.
              </figcaption>
            </figure>

            <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">Pembeli Terbaru</h2>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {buyers.length} terbaru
                </span>
              </div>

              {buyers.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted-foreground">
                  Belum ada pembelian paket tercatat.
                </div>
              ) : (
                <ul
                  aria-label="Daftar Pembeli Terbaru"
                  className="divide-y divide-border/60"
                >
                  {buyers.map((buyer, idx) => (
                    <li
                      key={`${buyer.org_id}-${buyer.invoice_number || idx}`}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <Link
                          href={`/dashboard?org=${buyer.org_id}`}
                          onClick={() => onSelectClient?.(buyer.org_id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:underline cursor-pointer truncate max-w-full"
                        >
                          <span className="truncate">{buyer.org_name}</span>
                          <ArrowUpRight className="h-3 w-3 text-muted-foreground shrink-0" aria-hidden="true" />
                        </Link>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          {buyer.plan_name && <span>{buyer.plan_name}</span>}
                          {buyer.plan_name && <span aria-hidden="true">•</span>}
                          <span>{formatDateID(buyer.purchased_at)}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0 space-y-0.5">
                        <p className="text-xs font-semibold text-foreground tabular-nums">
                          {formatIDR(buyer.amount_idr)}
                        </p>
                        <span className="inline-flex items-center gap-1 text-xs text-success">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          <span>{buyer.status === "paid" ? "Lunas" : "Aktif"}</span>
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
