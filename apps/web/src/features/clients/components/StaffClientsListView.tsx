import * as React from 'react';
import { ChevronRight, Layers, Search, Users } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PaginationBar } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/shared/lib/cn';
import { formatDateID } from '@/shared/lib/format';
import type {
  ClientActivityFilter,
  StaffClientDirectoryItem,
} from '../types/clients.types';

export interface StaffClientsListViewProps {
  clients: StaffClientDirectoryItem[];
  totalCount: number;
  activeCount: number;
  inactiveCount: number;
  totalSlots?: number;
  filteredTotal?: number;
  page: number;
  perPage: number;
  activityFilter: ClientActivityFilter;
  searchQuery: string;
  isLoading: boolean;
  isError: boolean;
  onActivityFilterChange: (filter: ClientActivityFilter) => void;
  onSearchQueryChange: (q: string) => void;
  onPageChange: (page: number) => void;
  onSelectClient?: (orgId: string) => void;
  onRetry: () => void;
}

function getStatusMeta(item: StaffClientDirectoryItem): { label: string; badgeClass: string } {
  if (item.org_status === 'suspended') {
    return { label: 'Ditangguhkan', badgeClass: 'bg-danger-subtle text-danger' };
  }
  if (item.subscription_status === 'active') {
    return { label: 'Aktif', badgeClass: 'bg-success-subtle text-success' };
  }
  if (item.subscription_status === 'pending') {
    return { label: 'Pending', badgeClass: 'bg-warning-subtle text-warning' };
  }
  if (item.subscription_status === 'expired') {
    return { label: 'Kedaluwarsa', badgeClass: 'bg-danger-subtle text-danger' };
  }
  if (item.subscription_status === 'paused') {
    return { label: 'Dijeda', badgeClass: 'bg-secondary text-muted-foreground' };
  }
  return { label: 'Nonaktif', badgeClass: 'bg-secondary text-muted-foreground' };
}

export function StaffClientsListView({
  clients,
  totalCount,
  activeCount,
  inactiveCount,
  totalSlots,
  filteredTotal,
  page,
  perPage,
  activityFilter,
  searchQuery,
  isLoading,
  isError,
  onActivityFilterChange,
  onSearchQueryChange,
  onPageChange,
  onSelectClient,
  onRetry,
}: StaffClientsListViewProps) {
  const searchId = React.useId();
  const computedSlots =
    totalSlots ?? clients.reduce((acc, item) => acc + (item.active_slot_limit || 0), 0);
  const paginationTotal = filteredTotal ?? clients.length;

  return (
    <div className="w-full max-w-7xl mx-auto py-3">
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {/* Top Bar */}
        <header className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-bold tracking-tight text-foreground">Klien</h1>
            <p className="text-xs text-muted-foreground tabular-nums">
              {totalCount} organisasi · {activeCount} aktif
            </p>
          </div>
        </header>

        {/* Top 4-Column Metric Strip (Matches Reference Image 2) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border border-b border-border bg-surface-raised/30">
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Total Klien</div>
            <div className="text-lg font-bold text-foreground tabular-nums">{totalCount}</div>
          </div>
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Langganan Aktif</div>
            <div className="text-lg font-bold text-success tabular-nums">{activeCount}</div>
          </div>
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Nonaktif</div>
            <div className="text-lg font-bold text-foreground tabular-nums">{inactiveCount}</div>
          </div>
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Total Slot</div>
            <div className="text-lg font-bold text-foreground tabular-nums">{computedSlots}</div>
          </div>
        </div>

        {/* 2-Column Split Body: Left Scopes Rail + Right Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-border p-3.5 space-y-2 bg-surface-sunken/40">
            <div className="px-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">Status Klien</span>
              <span className="text-muted-foreground tabular-nums">{totalCount}</span>
            </div>

            <div className="space-y-1">
              {(
                [
                  { id: 'all', label: 'Semua Klien', count: totalCount, icon: Users },
                  { id: 'active', label: 'Aktif', count: activeCount, icon: Layers },
                  { id: 'inactive', label: 'Nonaktif', count: inactiveCount, icon: Layers },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const selected = activityFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onActivityFilterChange(opt.id)}
                    className={cn(
                      'w-full px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer',
                      selected
                        ? 'bg-secondary text-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                    )}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{opt.label}</span>
                    </span>
                    <span className="tabular-nums text-xs">{opt.count}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="lg:col-span-9 flex flex-col min-w-0">
            {/* Search Bar */}
            <div className="px-4 py-2.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 max-w-xs">
                <Search
                  className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <label htmlFor={searchId} className="sr-only">
                  Cari klien
                </label>
                <Input
                  id={searchId}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  placeholder="Cari nama atau slug..."
                  className="h-8 pl-8 text-xs"
                />
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                {paginationTotal} klien
              </span>
            </div>

            {isLoading ? (
              <div className="p-4 space-y-2">
                <Skeleton className="h-12 w-full rounded-lg" />
                <Skeleton className="h-12 w-full rounded-lg" />
                <Skeleton className="h-12 w-full rounded-lg" />
              </div>
            ) : isError ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-xs text-destructive">Gagal memuat daftar klien.</p>
                <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
                  Coba Lagi
                </Button>
              </div>
            ) : clients.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Tidak ada klien sesuai filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-max border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-border bg-surface-raised/60 text-muted-foreground text-left">
                      <th scope="col" className="px-4 py-2.5 font-medium">Klien</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Paket &amp; Slot</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Masa Aktif</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Terdaftar</th>
                      <th scope="col" className="px-4 py-2.5 text-right font-medium">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {clients.map((item) => {
                      const statusMeta = getStatusMeta(item);
                      return (
                        <tr key={item.org_id} className="hover:bg-muted/25 transition-colors">
                          <td className="px-4 py-3">
                            <Link
                              href={`/clients/${item.org_id}`}
                              onClick={() => onSelectClient?.(item.org_id)}
                              className="font-semibold text-foreground hover:underline cursor-pointer block"
                            >
                              {item.name}
                            </Link>
                            <span className="font-mono text-xs text-muted-foreground">
                              {item.slug}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={cn(
                                'px-2 py-0.5 rounded-md font-medium inline-block',
                                statusMeta.badgeClass
                              )}
                            >
                              {statusMeta.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-foreground tabular-nums">
                            {item.plan_name || '-'} · {item.active_slot_limit} slot
                          </td>
                          <td className="px-4 py-3 text-muted-foreground tabular-nums">
                            {item.days_remaining && item.days_remaining > 0
                              ? `${item.days_remaining} hari`
                              : '-'}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground tabular-nums">
                            {formatDateID(item.created_at)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Link
                              href={`/clients/${item.org_id}`}
                              onClick={() => onSelectClient?.(item.org_id)}
                              aria-label={`Buka detail ${item.name}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground cursor-pointer min-h-8"
                            >
                              <span>Buka</span>
                              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {paginationTotal > perPage && (
              <div className="px-4 py-2.5 border-t border-border">
                <PaginationBar
                  page={page}
                  perPage={perPage}
                  total={paginationTotal}
                  onPageChange={onPageChange}
                  ariaLabel="Halaman Daftar Klien"
                  itemLabel="klien"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
