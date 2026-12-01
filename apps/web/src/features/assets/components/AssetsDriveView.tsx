import * as React from 'react';
import { ProgressiveImage } from '@/shared/ui/progressive-image';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  Eye,
  FileArchive,
  FileCode2,
  Folder,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  MoreVertical,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PaginationBar } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { ExpiredAssetCard } from '@/shared/ui/expired-asset-card';
import { cn } from '@/shared/lib/cn';
import { formatBytes, formatDateID, formatRemainingDaysID } from '@/shared/lib/format';
import {
  getCategoryLabel,
  getFileTypeBadge,
  getFilenameStem,
  getShortFileExt,
} from '../utils/retention.utils';
import type {
  AssetCategory,
  AssetItem,
  AssetStatus,
  AssetStorageSummary,
  ClientFolderActivityFilter,
  ClientFolderItem,
  ClientFolderSort,
} from '../types/assets.types';
import type { AssetsViewMode } from '../stores/useAssetsUIStore';

export interface ProjectSelectOption {
  id: string;
  title: string;
  org_id?: string;
}

export interface AssetsDriveViewProps {
  embedded?: boolean;
  isStaff: boolean;
  assets: AssetItem[];
  total: number;
  page: number;
  perPage: number;
  summary?: AssetStorageSummary;
  clientFolders?: ClientFolderItem[];
  projectOptions?: ProjectSelectOption[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  viewMode: AssetsViewMode;
  onViewModeChange: (mode: AssetsViewMode) => void;
  selectedOrgId: string;
  onSelectOrgId: (orgId: string) => void;
  selectedRequestRef: string;
  onSelectRequestRef: (ref: string) => void;
  categoryFilter: AssetCategory | 'all';
  onCategoryFilterChange: (cat: AssetCategory | 'all') => void;
  statusFilter: AssetStatus | 'all';
  onStatusFilterChange: (status: AssetStatus | 'all') => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onPageChange: (page: number) => void;
  clientActivityFilter?: ClientFolderActivityFilter;
  onClientActivityFilterChange?: (filter: ClientFolderActivityFilter) => void;
  clientSort?: ClientFolderSort;
  onClientSortChange?: (sort: ClientFolderSort) => void;
  clientSearchQuery?: string;
  onClientSearchQueryChange?: (q: string) => void;
  clientPage?: number;
  clientPerPage?: number;
  onClientPageChange?: (page: number) => void;
  onOpenUploadModal: (category: AssetCategory) => void;
  onSelectAsset: (asset: AssetItem) => void;
  getContentUrl: (assetId: string) => string;
}

type SortKey = 'name' | 'size' | 'created_at';
type SortDirection = 'ascending' | 'descending';

const NAME_COLLATOR = new Intl.Collator('id-ID', { numeric: true, sensitivity: 'base' });

export function AssetsDriveView({
  embedded = false,
  isStaff,
  assets,
  total,
  page,
  perPage,
  summary,
  clientFolders: clientFoldersProp,
  projectOptions = [],
  isLoading,
  isError,
  onRetry,
  viewMode,
  onViewModeChange,
  selectedOrgId,
  onSelectOrgId,
  selectedRequestRef,
  onSelectRequestRef,
  categoryFilter,
  onCategoryFilterChange,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchQueryChange,
  onPageChange,
  clientActivityFilter: clientActivityFilterProp,
  onClientActivityFilterChange,
  clientSort: clientSortProp,
  onClientSortChange,
  clientSearchQuery: clientSearchQueryProp,
  onClientSearchQueryChange,
  onOpenUploadModal,
  onSelectAsset,
  getContentUrl,
}: AssetsDriveViewProps) {
  const captionId = React.useId();
  const searchId = React.useId();
  const projectSelectId = React.useId();
  const scopeSearchId = React.useId();

  const [sortKey, setSortKey] = React.useState<SortKey>('created_at');
  const [sortDir, setSortDir] = React.useState<SortDirection>('descending');
  const [sortAnnouncement, setSortAnnouncement] = React.useState('');

  const [localClientActivity, setLocalClientActivity] =
    React.useState<ClientFolderActivityFilter>('all');
  const [localClientSort] = React.useState<ClientFolderSort>('recent');
  const [localClientSearch, setLocalClientSearch] = React.useState('');

  const clientActivityFilter = clientActivityFilterProp ?? localClientActivity;
  const setClientActivityFilter = onClientActivityFilterChange ?? setLocalClientActivity;
  const clientSort = clientSortProp ?? localClientSort;
  const clientSearchQuery = clientSearchQueryProp ?? localClientSearch;
  const setClientSearchQuery = onClientSearchQueryChange ?? setLocalClientSearch;
  void onClientSortChange;

  const policy = summary?.policy ?? {
    media_retention_days: 30,
    source_retention_days: 90,
    db_retention_days: 180,
  };

  const allClientFolders = React.useMemo<ClientFolderItem[]>(() => {
    if (clientFoldersProp && clientFoldersProp.length > 0) {
      return clientFoldersProp;
    }
    return (summary?.org_folders ?? []).map((f) => ({
      org_id: f.org_id || f.key,
      label: f.label,
      slug: f.org_slug,
      is_active: f.org_status ? f.org_status === 'active' : true,
      item_count: f.item_count,
      total_bytes: f.total_bytes,
      latest_at: f.latest_at,
    }));
  }, [clientFoldersProp, summary?.org_folders]);

  const filteredClientFolders = React.useMemo(() => {
    const q = clientSearchQuery.trim().toLowerCase();
    const list = allClientFolders.filter((folder) => {
      if (clientActivityFilter === 'active' && !folder.is_active) return false;
      if (clientActivityFilter === 'inactive' && folder.is_active) return false;
      if (clientActivityFilter === 'has_files' && folder.item_count <= 0) return false;
      if (!q) return true;
      return (
        folder.label.toLowerCase().includes(q) ||
        (folder.slug || '').toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (clientSort === 'name') {
        return NAME_COLLATOR.compare(a.label, b.label);
      }
      if (clientSort === 'files') {
        if (b.item_count !== a.item_count) return b.item_count - a.item_count;
        return NAME_COLLATOR.compare(a.label, b.label);
      }
      const ta = a.latest_at ? Date.parse(a.latest_at) : 0;
      const tb = b.latest_at ? Date.parse(b.latest_at) : 0;
      if (tb !== ta) return tb - ta;
      if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
      return NAME_COLLATOR.compare(a.label, b.label);
    });
    return sorted;
  }, [allClientFolders, clientActivityFilter, clientSearchQuery, clientSort]);

  const filteredProjects = React.useMemo(() => {
    if (!selectedOrgId) return projectOptions;
    return projectOptions.filter((p) => !p.org_id || p.org_id === selectedOrgId);
  }, [projectOptions, selectedOrgId]);

  const categoryCards = React.useMemo(() => {
    const counts = summary?.counts_by_category ?? {};
    const bytes = summary?.bytes_by_category ?? {};
    return [
      {
        id: 'source_code' as const,
        label: 'Source Code',
        count: counts.source_code ?? 0,
        meta: `${formatBytes(bytes.source_code ?? 0)} · ${policy.source_retention_days}h`,
        active: categoryFilter === 'source_code' && statusFilter !== 'expired',
        onClick: () => {
          onStatusFilterChange('all');
          onCategoryFilterChange(categoryFilter === 'source_code' ? 'all' : 'source_code');
        },
      },
      {
        id: 'feature_proof' as const,
        label: 'Bukti Fitur',
        count: counts.feature_proof ?? 0,
        meta: `${formatBytes(bytes.feature_proof ?? 0)} · ${policy.media_retention_days}h`,
        active: categoryFilter === 'feature_proof' && statusFilter !== 'expired',
        onClick: () => {
          onStatusFilterChange('all');
          onCategoryFilterChange(categoryFilter === 'feature_proof' ? 'all' : 'feature_proof');
        },
      },
      {
        id: 'client_reference' as const,
        label: 'Media Referensi',
        count: counts.client_reference ?? 0,
        meta: `${formatBytes(bytes.client_reference ?? 0)} · ${policy.media_retention_days}h`,
        active: categoryFilter === 'client_reference' && statusFilter !== 'expired',
        onClick: () => {
          onStatusFilterChange('all');
          onCategoryFilterChange(
            categoryFilter === 'client_reference' ? 'all' : 'client_reference'
          );
        },
      },
      {
        id: 'expired' as const,
        label: 'Terhapus',
        count: summary?.expired_count ?? 0,
        meta: `DB ${policy.db_retention_days}h`,
        active: statusFilter === 'expired',
        onClick: () => {
          onCategoryFilterChange('all');
          onStatusFilterChange(statusFilter === 'expired' ? 'all' : 'expired');
        },
      },
    ];
  }, [
    categoryFilter,
    onCategoryFilterChange,
    onStatusFilterChange,
    policy.db_retention_days,
    policy.media_retention_days,
    policy.source_retention_days,
    statusFilter,
    summary,
  ]);

  const handleSort = (nextKey: SortKey, label: string) => {
    const nextDir: SortDirection =
      sortKey === nextKey && sortDir === 'ascending' ? 'descending' : 'ascending';
    setSortKey(nextKey);
    setSortDir(nextDir);
    setSortAnnouncement(
      `Diurutkan berdasarkan ${label}, ${nextDir === 'ascending' ? 'naik' : 'turun'}, ${assets.length} item`
    );
  };

  const sortedAssets = React.useMemo(() => {
    const copy = [...assets];
    const factor = sortDir === 'ascending' ? 1 : -1;
    copy.sort((a, b) => {
      if (sortKey === 'name') {
        return factor * NAME_COLLATOR.compare(a.original_name, b.original_name);
      }
      if (sortKey === 'size') {
        return factor * (a.size_bytes - b.size_bytes);
      }
      return factor * (Date.parse(a.created_at) - Date.parse(b.created_at));
    });
    return copy;
  }, [assets, sortDir, sortKey]);

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="h-3 w-3 opacity-50" aria-hidden="true" />;
    }
    return sortDir === 'ascending' ? (
      <ArrowUp className="h-3 w-3 text-foreground" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3 w-3 text-foreground" aria-hidden="true" />
    );
  };

  const cloudStorage = summary?.cloud_storage;
  const activeOrgLabel = selectedOrgId
    ? allClientFolders.find((c) => c.org_id === selectedOrgId)?.label || selectedOrgId
    : '';
  const hasActiveFilter =
    Boolean(selectedOrgId && !embedded) ||
    Boolean(selectedRequestRef) ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    Boolean(searchQuery.trim());

  const showLeftScopeRail = !embedded;

  return (
    <div className={cn(embedded ? 'w-full' : 'w-full max-w-7xl mx-auto py-3')}>
      <div className="sr-only" role="status" aria-live="polite">
        {sortAnnouncement}
      </div>

      {/* Framed Structured Container (Matches Reference Image 2: Memory Manager) */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {/* Top Bar */}
        <header className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {embedded ? (
                <h2 className="text-sm font-semibold text-foreground">Asset</h2>
              ) : (
                <h1 className="text-base font-bold tracking-tight text-foreground">
                  {isStaff ? 'Master Asset' : 'Asset'}
                </h1>
              )}
              {!embedded && isStaff && selectedOrgId && (
                <Link
                  href={`/clients/${selectedOrgId}`}
                  className="text-xs text-muted-foreground hover:text-foreground hover:underline cursor-pointer"
                >
                  Detail {activeOrgLabel}
                </Link>
              )}
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">
              {summary?.total_count ?? total} file · {summary?.active_count ?? 0} aktif
              {isStaff && cloudStorage
                ? ` · Cloudflare R2 ${formatBytes(cloudStorage.total_bytes)} (${cloudStorage.object_count} objek)`
                : ''}
            </p>
          </div>

          {!embedded && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isStaff ? (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => onOpenUploadModal('feature_proof')}
                    className="min-h-[44px] sm:min-h-8"
                  >
                    <ImageIcon className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                    <span>Upload Bukti</span>
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={() => onOpenUploadModal('source_code')}
                    className="min-h-[44px] sm:min-h-8"
                  >
                    <Upload className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                    <span>Deliver Source Code</span>
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => onOpenUploadModal('client_reference')}
                  className="min-h-[44px] sm:min-h-8"
                >
                  <Upload className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  <span>Upload Referensi</span>
                </Button>
              )}
            </div>
          )}
        </header>

        {/* Top 4-Column Category Metric & Filter Strip (Single source of category filters - no duplicate dropdown) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border border-b border-border bg-surface-raised/30">
          {categoryCards.map((card) => (
            <button
              key={card.id}
              type="button"
              aria-pressed={card.active}
              onClick={card.onClick}
              className={cn(
                'px-5 py-3 text-left transition-colors cursor-pointer space-y-0.5',
                card.active ? 'bg-secondary/80' : 'hover:bg-muted/30'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">{card.label}</span>
                {card.active && (
                  <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                )}
              </div>
              <div className="text-lg font-bold text-foreground tabular-nums">{card.count}</div>
              <div className="text-xs text-muted-foreground tabular-nums truncate">{card.meta}</div>
            </button>
          ))}
        </div>

        {/* Main 2-Column Split Body (Left Scopes Rail + Right Live All-Assets Table/Grid) */}
        <div className={cn('grid grid-cols-1', showLeftScopeRail && 'lg:grid-cols-12')}>
          {showLeftScopeRail && (
            <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-border p-3.5 space-y-3 bg-surface-sunken/40">
              {isStaff ? (
                <>
                  <div className="px-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">Klien</span>
                    <span className="text-muted-foreground tabular-nums">
                      {allClientFolders.length} klien
                    </span>
                  </div>

                  {/* All Clients Scope (Default Selected) */}
                  <button
                    type="button"
                    aria-pressed={!selectedOrgId}
                    onClick={() => onSelectOrgId('')}
                    className={cn(
                      'w-full px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer space-y-0.5',
                      !selectedOrgId
                        ? 'bg-secondary text-foreground'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold truncate">
                        <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Semua Klien</span>
                      </span>
                      <span className="tabular-nums">{summary?.total_count ?? total}</span>
                    </div>
                  </button>

                  {/* Compact Client Activity Filter + Search */}
                  <div className="space-y-2 pt-1 border-t border-border/60">
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'all', label: 'Semua' },
                          { id: 'active', label: 'Aktif' },
                          { id: 'has_files', label: 'Ada File' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          aria-pressed={clientActivityFilter === f.id}
                          onClick={() => setClientActivityFilter(f.id)}
                          className={cn(
                            'px-1.5 py-1 rounded-md text-xs transition-colors cursor-pointer truncate',
                            clientActivityFilter === f.id
                              ? 'bg-secondary text-foreground font-semibold'
                              : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                          )}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative">
                      <Search
                        className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <label htmlFor={scopeSearchId} className="sr-only">
                        Cari klien
                      </label>
                      <Input
                        id={scopeSearchId}
                        type="search"
                        value={clientSearchQuery}
                        onChange={(e) => setClientSearchQuery(e.target.value)}
                        placeholder="Cari klien..."
                        className="h-8 pl-8 text-xs"
                      />
                    </div>
                  </div>

                  {/* Client Scopes List */}
                  <div className="space-y-1 max-h-96 overflow-y-auto pr-0.5">
                    {filteredClientFolders.length === 0 ? (
                      <div className="px-2 py-4 text-center text-xs text-muted-foreground">
                        Klien tidak ditemukan
                      </div>
                    ) : (
                      filteredClientFolders.map((folder) => {
                        const active = selectedOrgId === folder.org_id;
                        return (
                          <button
                            key={folder.org_id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onSelectOrgId(active ? '' : folder.org_id)}
                            className={cn(
                              'w-full px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer space-y-0.5',
                              active
                                ? 'bg-secondary text-foreground'
                                : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                            )}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="inline-flex items-center gap-1.5 min-w-0">
                                <span
                                  className={cn(
                                    'h-1.5 w-1.5 rounded-full shrink-0',
                                    folder.is_active ? 'bg-success' : 'bg-muted-foreground'
                                  )}
                                />
                                <span
                                  className={cn(
                                    'truncate',
                                    active ? 'font-semibold text-foreground' : 'text-foreground'
                                  )}
                                >
                                  {folder.label}
                                </span>
                              </span>
                              <span className="tabular-nums shrink-0">{folder.item_count}</span>
                            </div>
                            <div className="pl-3 text-xs text-muted-foreground tabular-nums truncate">
                              {folder.total_bytes > 0 ? formatBytes(folder.total_bytes) : 'Kosong'}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="px-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">Project</span>
                    <span className="text-muted-foreground tabular-nums">
                      {filteredProjects.length}
                    </span>
                  </div>

                  <button
                    type="button"
                    aria-pressed={!selectedRequestRef}
                    onClick={() => onSelectRequestRef('')}
                    className={cn(
                      'w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer',
                      !selectedRequestRef
                        ? 'bg-secondary text-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                    )}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Semua Project</span>
                    </span>
                    <span className="tabular-nums">{summary?.total_count ?? total}</span>
                  </button>

                  <div className="space-y-1 max-h-96 overflow-y-auto pr-0.5">
                    {filteredProjects.map((proj) => {
                      const active = selectedRequestRef === proj.id;
                      return (
                        <button
                          key={proj.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onSelectRequestRef(active ? '' : proj.id)}
                          className={cn(
                            'w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center gap-2 transition-colors cursor-pointer',
                            active
                              ? 'bg-secondary text-foreground font-semibold'
                              : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                          )}
                        >
                          <Folder className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{proj.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </aside>
          )}

          {/* RIGHT MAIN PANEL: All Assets Shown by Default + Clean Filter Bar */}
          <div className={cn('flex flex-col min-w-0', showLeftScopeRail ? 'lg:col-span-9' : 'w-full')}>
            <div className="px-4 py-2.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                <div className="relative flex-1 max-w-xs min-w-40">
                  <Search
                    className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <label htmlFor={searchId} className="sr-only">
                    Cari file
                  </label>
                  <Input
                    id={searchId}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchQueryChange(e.target.value)}
                    placeholder="Cari file atau versi..."
                    className="h-8 pl-8 text-xs"
                  />
                </div>

                {(isStaff || embedded) && filteredProjects.length > 0 && (
                  <div>
                    <label htmlFor={projectSelectId} className="sr-only">
                      Filter project
                    </label>
                    <select
                      id={projectSelectId}
                      value={selectedRequestRef}
                      onChange={(e) => onSelectRequestRef(e.target.value)}
                      className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground cursor-pointer max-w-48"
                    >
                      <option value="">Semua Project</option>
                      {filteredProjects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!embedded) onSelectOrgId('');
                      onSelectRequestRef('');
                      onCategoryFilterChange('all');
                      onStatusFilterChange('all');
                      onSearchQueryChange('');
                    }}
                    className="text-xs text-muted-foreground hover:text-foreground hover:underline cursor-pointer px-1"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 shrink-0">
                <button
                  type="button"
                  aria-label="Tampilan daftar"
                  aria-pressed={viewMode === 'list'}
                  onClick={() => onViewModeChange('list')}
                  className={cn(
                    'p-1.5 rounded-md cursor-pointer transition-colors',
                    viewMode === 'list'
                      ? 'bg-secondary text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Tampilan grid"
                  aria-pressed={viewMode === 'grid'}
                  onClick={() => onViewModeChange('grid')}
                  className={cn(
                    'p-1.5 rounded-md cursor-pointer transition-colors',
                    viewMode === 'grid'
                      ? 'bg-secondary text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="p-4 space-y-2">
                <Skeleton className="h-10 w-full rounded-lg" />
                <Skeleton className="h-12 w-full rounded-lg" />
                <Skeleton className="h-12 w-full rounded-lg" />
              </div>
            ) : isError ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-xs text-destructive">Gagal memuat daftar asset.</p>
                <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
                  Coba Lagi
                </Button>
              </div>
            ) : sortedAssets.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-xs text-muted-foreground">Belum ada file sesuai filter.</p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onOpenUploadModal(isStaff ? 'source_code' : 'client_reference')}
                >
                  <Upload className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  <span>{isStaff ? 'Deliver Source Code' : 'Upload Referensi'}</span>
                </Button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {sortedAssets.map((asset) => {
                  const isExpired = asset.status === 'expired';
                  const isImage = asset.mime_type.startsWith('image/');
                  return (
                    <div
                      key={asset.id}
                      className="rounded-xl border border-border bg-surface-raised/60 p-3 flex flex-col justify-between gap-2.5 min-w-0"
                    >
                      {isExpired ? (
                        <ExpiredAssetCard
                          compact
                          originalName={asset.original_name}
                          category={asset.category}
                          createdAt={asset.created_at}
                          purgedAt={asset.purged_at}
                          expiresAt={asset.expires_at}
                          dbPurgeAt={asset.db_purge_at}
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectAsset(asset)}
                          className="text-left space-y-2 cursor-pointer group min-w-0"
                        >
                          <div className="aspect-video w-full rounded-lg border border-border/60 bg-surface-sunken overflow-hidden flex items-center justify-center">
                            {isImage ? (
                              <ProgressiveImage
                                src={getContentUrl(asset.id)}
                                alt={asset.original_name}
                                loading="lazy"
                                decoding="async"
                                wrapperClassName="h-full w-full"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <FileArchive
                                className="h-7 w-7 text-muted-foreground"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="space-y-0.5 min-w-0">
                            <div className="text-xs font-semibold text-foreground flex min-w-0 group-hover:underline">
                              <span className="truncate">{getFilenameStem(asset.original_name)}</span>
                              <span className="shrink-0">{getShortFileExt(asset.original_name)}</span>
                            </div>
                            <div className="text-xs text-muted-foreground truncate">
                              {getCategoryLabel(asset.category)}
                              {asset.version_label ? ` · ${asset.version_label}` : ''}
                            </div>
                          </div>
                        </button>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50 text-xs text-muted-foreground tabular-nums">
                        <span>
                          {isExpired
                            ? `DB ${formatRemainingDaysID(asset.db_purge_at)}`
                            : `Hapus ${formatRemainingDaysID(asset.expires_at)}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectAsset(asset)}
                          className="text-foreground hover:underline font-medium cursor-pointer"
                        >
                          Detail
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby={captionId}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-max border-collapse text-xs">
                  <caption id={captionId} className="sr-only">
                    Daftar Asset dan Source Code
                  </caption>
                  <thead>
                    <tr className="border-b border-border bg-surface-raised/60 text-muted-foreground">
                      <th
                        scope="col"
                        aria-sort={sortKey === 'name' ? sortDir : undefined}
                        className="text-left font-medium p-0"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort('name', 'Nama')}
                          className="w-full px-3.5 py-2.5 flex items-center gap-1.5 hover:text-foreground cursor-pointer"
                        >
                          <span>Nama</span>
                          {renderSortIcon('name')}
                        </button>
                      </th>
                      <th scope="col" className="px-3.5 py-2.5 text-left font-medium">
                        Kategori
                      </th>
                      <th scope="col" className="px-3.5 py-2.5 text-left font-medium">
                        {isStaff && !embedded ? 'Klien / Project' : 'Project'}
                      </th>
                      <th
                        scope="col"
                        aria-sort={sortKey === 'size' ? sortDir : undefined}
                        className="text-left font-medium p-0"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort('size', 'Ukuran')}
                          className="w-full px-3.5 py-2.5 flex items-center gap-1.5 hover:text-foreground cursor-pointer"
                        >
                          <span>Ukuran</span>
                          {renderSortIcon('size')}
                        </button>
                      </th>
                      <th
                        scope="col"
                        aria-sort={sortKey === 'created_at' ? sortDir : undefined}
                        className="text-left font-medium p-0"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort('created_at', 'Retensi')}
                          className="w-full px-3.5 py-2.5 flex items-center gap-1.5 hover:text-foreground cursor-pointer"
                        >
                          <span>Retensi</span>
                          {renderSortIcon('created_at')}
                        </button>
                      </th>
                      <th scope="col" className="px-3.5 py-2.5 text-right font-medium">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {sortedAssets.map((asset) => {
                      const isExpired = asset.status === 'expired';
                      const stem = getFilenameStem(asset.original_name);
                      const ext = getShortFileExt(asset.original_name);

                      return (
                        <tr key={asset.id} className="hover:bg-muted/25 transition-colors">
                          <td className="px-3.5 py-2.5 max-w-64">
                            <button
                              type="button"
                              onClick={() => onSelectAsset(asset)}
                              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group w-full"
                            >
                              {isExpired ? (
                                <Trash2
                                  className="h-4 w-4 text-warning shrink-0"
                                  aria-hidden="true"
                                />
                              ) : asset.category === 'source_code' ? (
                                <FileCode2
                                  className="h-4 w-4 text-info shrink-0"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ImageIcon
                                  className="h-4 w-4 text-muted-foreground shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex min-w-0 font-medium text-foreground group-hover:underline">
                                  <span className="truncate">{stem}</span>
                                  <span className="shrink-0">{ext}</span>
                                </div>
                                <div className="text-xs text-muted-foreground truncate">
                                  {getFileTypeBadge(asset)}
                                  {asset.version_label ? ` · ${asset.version_label}` : ''}
                                </div>
                              </div>
                            </button>
                          </td>

                          <td className="px-3.5 py-2.5">
                            <span
                              className={cn(
                                'px-2 py-0.5 rounded-md text-xs font-medium inline-block',
                                isExpired
                                  ? 'bg-warning-subtle text-warning'
                                  : asset.category === 'source_code'
                                  ? 'bg-info-subtle text-info'
                                  : 'bg-secondary text-muted-foreground'
                              )}
                            >
                              {isExpired ? 'Terhapus' : getCategoryLabel(asset.category)}
                            </span>
                          </td>

                          <td className="px-3.5 py-2.5 max-w-44">
                            {isStaff && !embedded && asset.org_name_snapshot && (
                              <div className="font-medium text-foreground truncate">
                                {asset.org_name_snapshot}
                              </div>
                            )}
                            <div className="text-xs text-muted-foreground truncate">
                              {asset.request_title_snapshot || '-'}
                            </div>
                          </td>

                          <td className="px-3.5 py-2.5 tabular-nums" data-value={asset.size_bytes}>
                            <span className="font-medium text-foreground">
                              {isExpired ? 'Terhapus' : formatBytes(asset.size_bytes)}
                            </span>
                          </td>

                          <td
                            className="px-3.5 py-2.5 tabular-nums"
                            data-value={Date.parse(asset.created_at) || 0}
                          >
                            <div className="text-foreground">{formatDateID(asset.created_at)}</div>
                            <div
                              className={cn(
                                'text-xs',
                                isExpired ? 'text-warning' : 'text-muted-foreground'
                              )}
                            >
                              {isExpired
                                ? `DB ${formatRemainingDaysID(asset.db_purge_at)}`
                                : `Hapus ${formatRemainingDaysID(asset.expires_at)}`}
                            </div>
                          </td>

                          <td className="px-3.5 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              {!isExpired && (
                                <a
                                  href={getContentUrl(asset.id)}
                                  download={asset.original_name}
                                  aria-label={`Unduh ${asset.original_name}`}
                                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                                >
                                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                </a>
                              )}
                              <button
                                type="button"
                                aria-label={`Lihat detail ${asset.original_name}`}
                                onClick={() => onSelectAsset(asset)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                              >
                                {isExpired ? (
                                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <MoreVertical className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {total > perPage && (
              <div className="px-4 py-2.5 border-t border-border">
                <PaginationBar
                  page={page}
                  perPage={perPage}
                  total={total}
                  onPageChange={onPageChange}
                  ariaLabel="Halaman Asset"
                  itemLabel="asset"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
