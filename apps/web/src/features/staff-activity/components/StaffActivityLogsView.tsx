import * as React from "react";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  RotateCcw,
  Search,
  UserCheck,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationBar } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import { formatDateTimeID } from "@/shared/lib/format";
import type {
  ActivityCategoryFilter,
  ActivityPeriodMode,
  StaffActivityDeveloperSummary,
  StaffActivityItem,
  StaffActivityPeriodInfo,
  StaffActivitySummary,
  StaffActorOption,
} from "../types/staffActivity.types";

export interface StaffActivityLogsViewProps {
  periodInfo: StaffActivityPeriodInfo;
  summary: StaffActivitySummary;
  developers: StaffActivityDeveloperSummary[];
  staffOptions: StaffActorOption[];
  items: StaffActivityItem[];
  total: number;
  page: number;
  perPage: number;
  period: ActivityPeriodMode;
  fromDate: string;
  toDate: string;
  actorId: string;
  category: ActivityCategoryFilter;
  searchQuery: string;
  exportCsvUrl: string;
  isLoading: boolean;
  isFetching?: boolean;
  isError: boolean;
  announcement?: string;
  copiedPrompt?: boolean;
  onPeriodChange: (period: ActivityPeriodMode) => void;
  onFromDateChange: (date: string) => void;
  onToDateChange: (date: string) => void;
  onActorIdChange: (actorId: string) => void;
  onCategoryChange: (category: ActivityCategoryFilter) => void;
  onSearchQueryChange: (q: string) => void;
  onPageChange: (page: number) => void;
  onResetFilters: () => void;
  onRetry: () => void;
  onCopyAiPrompt: () => void;
}

const PERIOD_OPTIONS: Array<{ id: ActivityPeriodMode; label: string }> = [
  { id: "this_month", label: "Bulan Ini" },
  { id: "last_month", label: "Bulan Lalu" },
  { id: "this_year", label: "Tahun Ini" },
  { id: "custom", label: "Kustom" },
];

const CATEGORY_OPTIONS: Array<{ id: ActivityCategoryFilter; label: string }> = [
  { id: "all", label: "Semua Aktivitas" },
  { id: "shipped", label: "Fitur Selesai & Rilis" },
  { id: "accept_review", label: "Accept, Estimasi & Review" },
  { id: "consultation_scope", label: "Konsultasi & Perubahan Scope" },
  { id: "maintenance", label: "Maintenance & Tiket App" },
];

function getActionBadgeClass(action: string, module: string): string {
  if (
    action === "FEATURE_SHIPPED" ||
    action === "APP_TICKET_RESOLVED" ||
    action === "DEPLOY_ACTIVATED"
  ) {
    return "bg-success-subtle text-success";
  }
  if (action === "FEATURE_REOPENED" || action === "CHANGE_REQUEST_REJECTED" || action === "DEPLOY_REJECTED") {
    return "bg-danger-subtle text-danger";
  }
  if (
    action === "REQUEST_ESTIMATE_CONFIRMED" ||
    action === "REQUEST_ACCEPTED_PLANNED" ||
    action === "REQUEST_SUBMITTED_REVIEW"
  ) {
    return "bg-info-subtle text-info";
  }
  if (module === "maintenance") {
    return "bg-warning-subtle text-warning";
  }
  return "bg-secondary text-foreground";
}

function getRoleLabel(role: string): string {
  return role === "staff_admin" ? "Admin" : "Developer";
}

export function StaffActivityLogsView({
  periodInfo,
  summary,
  developers,
  staffOptions,
  items,
  total,
  page,
  perPage,
  period,
  fromDate,
  toDate,
  actorId,
  category,
  searchQuery,
  exportCsvUrl,
  isLoading,
  isFetching = false,
  isError,
  announcement = "",
  copiedPrompt = false,
  onPeriodChange,
  onFromDateChange,
  onToDateChange,
  onActorIdChange,
  onCategoryChange,
  onSearchQueryChange,
  onPageChange,
  onResetFilters,
  onRetry,
  onCopyAiPrompt,
}: StaffActivityLogsViewProps) {
  const searchId = React.useId();
  const actorSelectId = React.useId();
  const categorySelectId = React.useId();
  const fromDateId = React.useId();
  const toDateId = React.useId();
  const tableCaptionId = React.useId();

  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  const hasFilters =
    period !== "this_month" ||
    actorId !== "all" ||
    category !== "all" ||
    searchQuery.trim() !== "";

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="w-full max-w-7xl mx-auto py-3 space-y-4">
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {/* Top Header */}
        <header className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-foreground">
                Log Kontribusi Developer
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-secondary text-xs font-medium text-muted-foreground">
                {periodInfo.label}
              </span>
              {isFetching && !isLoading && (
                <span className="text-xs text-muted-foreground">Menyegarkan...</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Pencatatan otomatis per aksi &amp; fitur selesai untuk ekspor CSV ringkas ke AI eksternal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onCopyAiPrompt}
              className="min-h-[44px] sm:min-h-9 gap-1.5 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copiedPrompt ? "Prompt Tersalin" : "Salin Prompt AI"}</span>
            </Button>

            <a
              href={exportCsvUrl}
              download
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer min-h-[44px] sm:min-h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download CSV (Siap AI)</span>
            </a>
          </div>
        </header>

        {/* 4-Column Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border border-b border-border bg-surface-raised/30">
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Total Aksi Tercatat</div>
            <div className="text-lg font-bold text-foreground tabular-nums">
              {summary.total_actions}
            </div>
          </div>
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Fitur &amp; Tiket Selesai</div>
            <div className="text-lg font-bold text-success tabular-nums">
              {summary.features_shipped}
            </div>
          </div>
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Accept, Estimasi &amp; Review</div>
            <div className="text-lg font-bold text-info tabular-nums">
              {summary.estimates_and_reviews}
            </div>
          </div>
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Konsultasi &amp; Scope</div>
            <div className="text-lg font-bold text-foreground tabular-nums">
              {summary.consultations_and_changes}
            </div>
          </div>
        </div>

        {/* Per-Developer Quick Breakdown Strip (SQL Aggregated) */}
        {!isLoading && !isError && developers.length > 0 && (
          <section
            aria-label="Ringkasan kontribusi per developer"
            className="px-5 py-3.5 border-b border-border bg-surface/50 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-foreground">
                Ringkasan Per Developer ({periodInfo.label})
              </h2>
              {actorId !== "all" && (
                <button
                  type="button"
                  onClick={() => onActorIdChange("all")}
                  className="text-xs text-primary hover:underline cursor-pointer"
                >
                  Tampilkan semua developer
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {developers.map((dev) => {
                const isSelected = actorId === dev.actor_id;
                return (
                  <button
                    key={dev.actor_id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      onActorIdChange(isSelected ? "all" : dev.actor_id)
                    }
                    className={cn(
                      "text-left p-3 rounded-lg border transition-colors cursor-pointer space-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border bg-card hover:bg-muted/30"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar name={dev.actor_name} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-foreground truncate">
                            {dev.actor_name}
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {getRoleLabel(dev.actor_role)}
                          </div>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-secondary text-xs font-semibold text-foreground tabular-nums shrink-0">
                        {dev.total_actions} aksi
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-xs pt-1 border-t border-border/60">
                      <div>
                        <span className="text-muted-foreground block">Selesai</span>
                        <span className="font-semibold text-success tabular-nums">
                          {dev.features_shipped}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block">Accept/Est</span>
                        <span className="font-semibold text-info tabular-nums">
                          {dev.estimates_confirmed}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block">Review</span>
                        <span className="font-semibold text-foreground tabular-nums">
                          {dev.reviews_submitted}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Filter Bar */}
        <div role="search" className="px-5 py-3 border-b border-border space-y-2.5 bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Period Preset Pills */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Pilih periode waktu">
              {PERIOD_OPTIONS.map((opt) => {
                const active = period === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onPeriodChange(opt.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-[44px] sm:min-h-8",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <span className="text-xs text-muted-foreground tabular-nums">
              {total} catatan aktivitas
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {period === "custom" && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <label htmlFor={fromDateId} className="text-xs text-muted-foreground">
                    Dari
                  </label>
                  <Input
                    id={fromDateId}
                    type="date"
                    value={fromDate}
                    onChange={(e) => onFromDateChange(e.target.value)}
                    className="h-9 w-40 text-xs"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <label htmlFor={toDateId} className="text-xs text-muted-foreground">
                    Sampai
                  </label>
                  <Input
                    id={toDateId}
                    type="date"
                    value={toDate}
                    onChange={(e) => onToDateChange(e.target.value)}
                    className="h-9 w-40 text-xs"
                  />
                </div>
              </div>
            )}

            <div className="relative flex-1 min-w-44 max-w-xs">
              <Search
                className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor={searchId} className="sr-only">
                Cari project, fitur, atau nama klien
              </label>
              <Input
                id={searchId}
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="Cari project, fitur, klien..."
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="h-9 pl-8 text-xs"
              />
            </div>

            <div>
              <label htmlFor={actorSelectId} className="sr-only">
                Filter developer
              </label>
              <select
                id={actorSelectId}
                value={actorId}
                onChange={(e) => onActorIdChange(e.target.value)}
                className="native-select h-9 text-xs min-h-[44px] sm:min-h-9 cursor-pointer"
              >
                <option value="all">Semua Developer</option>
                {staffOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.name} ({getRoleLabel(opt.staff_role)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={categorySelectId} className="sr-only">
                Filter kategori aksi
              </label>
              <select
                id={categorySelectId}
                value={category}
                onChange={(e) =>
                  onCategoryChange(e.target.value as ActivityCategoryFilter)
                }
                className="native-select h-9 text-xs min-h-[44px] sm:min-h-9 cursor-pointer"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onResetFilters}
                className="min-h-[44px] sm:min-h-9 text-xs cursor-pointer"
              >
                Reset Filter
              </Button>
            )}
          </div>
        </div>

        {/* 4 Async States */}
        {isLoading ? (
          <div
            className="p-5 space-y-2.5"
            aria-busy="true"
            aria-label="Memuat log kontribusi developer"
          >
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-14 w-full rounded-lg" />
          </div>
        ) : isError ? (
          <div className="p-8 text-center space-y-3" role="alert">
            <p className="text-xs text-destructive">
              Gagal memuat log kontribusi developer.
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onRetry}
              className="cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
              Coba Lagi
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="mx-auto h-10 w-10 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
              <Activity className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                {hasFilters
                  ? "Tidak ada log kontribusi yang sesuai filter"
                  : "Belum ada aktivitas developer tercatat pada periode ini"}
              </p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                {hasFilters
                  ? "Coba ubah rentang waktu, developer, atau kata kunci pencarian."
                  : "Setiap developer yang menyelesaikan fitur, mengonfirmasi estimasi, atau menangani tiket akan tercatat otomatis di sini."}
              </p>
            </div>
            {hasFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onResetFilters}
                className="cursor-pointer"
              >
                Reset Filter
              </Button>
            )}
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={tableCaptionId}
            className="@container overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {/* Desktop Table (@2xl container >= 672px) */}
            <table className="hidden @2xl:table w-full table-fixed border-separate border-spacing-0 text-xs">
              <caption id={tableCaptionId} className="sr-only">
                Daftar log aktivitas dan kontribusi developer
              </caption>
              <thead className="sticky top-0 z-10 bg-surface-raised text-muted-foreground text-left">
                <tr>
                  <th scope="col" className="w-36 px-4 py-2.5 border-b border-border font-medium">
                    Waktu (WIB)
                  </th>
                  <th scope="col" className="w-40 px-4 py-2.5 border-b border-border font-medium">
                    Developer
                  </th>
                  <th scope="col" className="w-44 px-4 py-2.5 border-b border-border font-medium">
                    Aksi
                  </th>
                  <th scope="col" className="w-44 px-4 py-2.5 border-b border-border font-medium">
                    Klien &amp; Project
                  </th>
                  <th scope="col" className="px-4 py-2.5 border-b border-border font-medium">
                    Fitur / Detail Pekerjaan
                  </th>
                  <th scope="col" className="w-24 px-4 py-2.5 border-b border-border text-right font-medium">
                    Rincian
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const isExpanded = expandedId === item.id;
                  const hasDetail = Boolean(
                    item.context_preview || item.outcome_preview
                  );
                  return (
                    <React.Fragment key={item.id}>
                      <tr className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 border-b border-border/60 text-muted-foreground tabular-nums whitespace-nowrap overflow-hidden text-ellipsis">
                          {formatDateTimeID(item.created_at)}
                        </td>
                        <th
                          scope="row"
                          className="px-4 py-3 border-b border-border/60 font-medium text-foreground text-left whitespace-nowrap overflow-hidden text-ellipsis"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <UserCheck
                              className="h-3.5 w-3.5 text-muted-foreground shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate">{item.actor_name}</span>
                          </div>
                        </th>
                        <td className="px-4 py-3 border-b border-border/60">
                          <span
                            className={cn(
                              "inline-flex items-center px-2 py-0.5 rounded-md font-medium whitespace-nowrap overflow-hidden text-ellipsis max-w-full",
                              getActionBadgeClass(item.action, item.module)
                            )}
                          >
                            {item.action_label}
                          </span>
                        </td>
                        <td className="px-4 py-3 border-b border-border/60 min-w-0">
                          <div className="font-medium text-foreground whitespace-nowrap overflow-hidden text-ellipsis">
                            {item.project_number ? `${item.project_number} · ` : ""}
                            {item.project_title || "-"}
                          </div>
                          <div className="text-muted-foreground whitespace-nowrap overflow-hidden text-ellipsis">
                            {item.org_name || "Internal GiLabs"}
                          </div>
                        </td>
                        <td className="px-4 py-3 border-b border-border/60 min-w-0">
                          <div className="font-medium text-foreground whitespace-nowrap overflow-hidden text-ellipsis">
                            {item.item_title || item.outcome_preview || "-"}
                          </div>
                          {(item.outcome_preview || item.context_preview) && (
                            <div className="text-muted-foreground whitespace-nowrap overflow-hidden text-ellipsis">
                              {item.outcome_preview || item.context_preview}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 border-b border-border/60 text-right">
                          {hasDetail ? (
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              onClick={() => toggleExpand(item.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-secondary hover:bg-secondary-hover text-foreground font-medium cursor-pointer min-h-[44px] sm:min-h-8"
                            >
                              <span>{isExpanded ? "Tutup" : "Lihat"}</span>
                              {isExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                      </tr>

                      {isExpanded && hasDetail && (
                        <tr className="bg-surface-raised/50">
                          <td colSpan={6} className="px-5 py-3 border-b border-border">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                              {item.context_preview && (
                                <div className="space-y-1">
                                  <div className="font-semibold text-foreground">
                                    Konteks Deskripsi Kerja
                                  </div>
                                  <p className="text-muted-foreground whitespace-pre-wrap break-words">
                                    {item.context_preview}
                                  </p>
                                </div>
                              )}
                              {item.outcome_preview && (
                                <div className="space-y-1">
                                  <div className="font-semibold text-foreground">
                                    Catatan Hasil Developer
                                  </div>
                                  <p className="text-muted-foreground whitespace-pre-wrap break-words">
                                    {item.outcome_preview}
                                  </p>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>

            {/* Stacked Mobile Cards (@2xl < 672px) */}
            <div className="@2xl:hidden divide-y divide-border">
              {items.map((item) => {
                const isExpanded = expandedId === item.id;
                const hasDetail = Boolean(
                  item.context_preview || item.outcome_preview
                );
                return (
                  <article key={item.id} className="p-4 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-foreground">
                          {item.actor_name}
                        </div>
                        <div className="text-muted-foreground tabular-nums">
                          {formatDateTimeID(item.created_at)}
                        </div>
                      </div>
                      <span
                        className={cn(
                          "inline-flex items-center px-2 py-0.5 rounded-md font-medium shrink-0",
                          getActionBadgeClass(item.action, item.module)
                        )}
                      >
                        {item.action_label}
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      <div className="font-medium text-foreground">
                        {item.project_number ? `${item.project_number} · ` : ""}
                        {item.project_title || "-"}
                      </div>
                      <div className="text-muted-foreground">
                        {item.org_name || "Internal GiLabs"}
                        {item.item_title ? ` — ${item.item_title}` : ""}
                      </div>
                    </div>

                    {hasDetail && (
                      <div className="pt-1">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => toggleExpand(item.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-secondary text-foreground font-medium cursor-pointer min-h-[44px]"
                        >
                          <span>{isExpanded ? "Sembunyikan Rincian" : "Lihat Rincian Teks"}</span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                        {isExpanded && (
                          <div className="mt-2 p-3 rounded-lg bg-surface-raised/60 space-y-2">
                            {item.context_preview && (
                              <div>
                                <div className="font-semibold text-foreground">Konteks Kerja</div>
                                <p className="text-muted-foreground whitespace-pre-wrap break-words">
                                  {item.context_preview}
                                </p>
                              </div>
                            )}
                            {item.outcome_preview && (
                              <div>
                                <div className="font-semibold text-foreground">Catatan Hasil</div>
                                <p className="text-muted-foreground whitespace-pre-wrap break-words">
                                  {item.outcome_preview}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {total > perPage && (
          <div className="px-5 py-3 border-t border-border">
            <PaginationBar
              page={page}
              perPage={perPage}
              total={total}
              onPageChange={onPageChange}
              ariaLabel="Halaman Log Kontribusi Developer"
              itemLabel="aktivitas"
            />
          </div>
        )}
      </div>
    </div>
  );
}
