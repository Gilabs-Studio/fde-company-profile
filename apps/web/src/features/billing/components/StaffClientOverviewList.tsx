import * as React from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import { SegmentedProgress } from "./SegmentedProgress";
import { PaginationBar } from "@/components/ui/pagination";
import type { StaffClientOverview } from "../types/billing.types";

export interface StaffClientOverviewListProps {
  topSlot?: React.ReactNode;
  embedded?: boolean;
  activeClients: StaffClientOverview[];
  inactiveClients: StaffClientOverview[];
  activeTotal?: number;
  activePage?: number;
  activePerPage?: number;
  onActivePageChange?: (page: number) => void;
  inactiveTotal?: number;
  inactivePage?: number;
  inactivePerPage?: number;
  onInactivePageChange?: (page: number) => void;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onSelectClient?: (orgId: string) => void;
}

function timeText(c: StaffClientOverview): string {
  return c.days_remaining > 0 ? `${c.days_remaining} hari` : "Habis";
}

function inactiveLabel(status: string): string {
  if (status === "pending") return "Menunggu pembayaran";
  if (status === "expired") return "Masa aktif habis";
  if (status === "paused") return "Dijeda";
  return "Belum langganan";
}

export function StaffClientOverviewList({
  topSlot,
  embedded = false,
  activeClients,
  inactiveClients,
  activeTotal,
  activePage = 1,
  activePerPage = 10,
  onActivePageChange,
  inactiveTotal,
  inactivePage = 1,
  inactivePerPage = 10,
  onInactivePageChange,
  isLoading,
  isError,
  onRetry,
  onSelectClient,
}: StaffClientOverviewListProps) {
  const displayActiveTotal = activeTotal ?? activeClients.length;
  const displayInactiveTotal = inactiveTotal ?? inactiveClients.length;

  return (
    <div className="w-full max-w-4xl mx-auto py-4 space-y-6">
      <div className="space-y-0.5">
        {embedded ? (
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Langganan Klien
          </h2>
        ) : (
          <h1 className="text-xl font-bold tracking-tight text-foreground">Klien</h1>
        )}
        <p className="text-xs text-muted-foreground">
          {displayActiveTotal} langganan aktif, diurutkan dari sisa waktu tersingkat
        </p>
      </div>

      {topSlot}

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
          <p className="text-xs text-destructive">Gagal memuat daftar klien.</p>
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            Coba Lagi
          </Button>
        </div>
      ) : (
        <>
          <section className="space-y-2" aria-labelledby="active-heading">
            <h2 id="active-heading" className="text-sm font-semibold text-foreground">
              Klien Aktif
            </h2>
            {activeClients.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-6 text-center text-xs text-muted-foreground">
                Belum ada klien dengan langganan aktif.
              </div>
            ) : (
              <ol
                aria-label="Prioritas Klien Aktif"
                className="rounded-2xl border border-border bg-card divide-y divide-border/60 overflow-hidden"
              >
                {activeClients.map((client, idx) => (
                  <li key={client.org_id}>
                    <Link
                      href={`/dashboard?org=${client.org_id}`}
                      onClick={() => onSelectClient?.(client.org_id)}
                      className="min-h-[44px] px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-muted/40 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="tabular-nums text-xs text-muted-foreground w-4 shrink-0">
                          {(activePage - 1) * activePerPage + idx + 1}
                        </span>
                        <span className="text-sm font-medium text-foreground truncate">
                          {client.org_name}
                        </span>
                        {client.plan_name && (
                          <span className="px-2 py-0.5 rounded-full bg-secondary text-xs text-muted-foreground shrink-0">
                            {client.plan_name}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={cn(
                            "text-xs tabular-nums",
                            client.progress_segments <= 1
                              ? "text-danger font-medium"
                              : client.progress_segments === 2
                              ? "text-warning font-medium"
                              : "text-muted-foreground"
                          )}
                        >
                          {timeText(client)}
                        </span>
                        <SegmentedProgress
                          segments={client.progress_segments}
                          ariaLabel={`Sisa langganan ${client.org_name}`}
                          valueText={`${timeText(client)}, ${client.progress_segments} dari 5`}
                        />
                        <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
            {onActivePageChange && (
              <PaginationBar
                page={activePage}
                perPage={activePerPage}
                total={displayActiveTotal}
                onPageChange={onActivePageChange}
                ariaLabel="Halaman Klien Aktif"
                itemLabel="klien"
              />
            )}
          </section>

          {displayInactiveTotal > 0 && (
            <details className="group">
              <summary className="text-xs text-muted-foreground hover:text-foreground cursor-pointer select-none py-2 min-h-[44px] sm:min-h-8 inline-flex items-center gap-1.5">
                Belum aktif ({displayInactiveTotal})
              </summary>
              <ul className="mt-2 rounded-2xl border border-border/60 bg-card/60 divide-y divide-border/50 overflow-hidden">
                {inactiveClients.map((client, idx) => (
                  <li key={client.org_id}>
                    <Link
                      href={`/dashboard?org=${client.org_id}`}
                      onClick={() => onSelectClient?.(client.org_id)}
                      className="min-h-[44px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-muted/40 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="tabular-nums text-xs text-muted-foreground w-4 shrink-0">
                          {(inactivePage - 1) * inactivePerPage + idx + 1}
                        </span>
                        <span className="text-sm text-foreground truncate">{client.org_name}</span>
                      </span>
                      <span className="flex items-center gap-3 shrink-0">
                        <span className="text-xs text-muted-foreground">
                          {inactiveLabel(client.subscription_status)}
                        </span>
                        <SegmentedProgress
                          segments={0}
                          ariaLabel={`Sisa langganan ${client.org_name}`}
                          valueText="0 dari 5"
                        />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {onInactivePageChange && (
                <PaginationBar
                  page={inactivePage}
                  perPage={inactivePerPage}
                  total={displayInactiveTotal}
                  onPageChange={onInactivePageChange}
                  ariaLabel="Halaman Klien Belum Aktif"
                  itemLabel="klien"
                />
              )}
            </details>
          )}
        </>
      )}
    </div>
  );
}
