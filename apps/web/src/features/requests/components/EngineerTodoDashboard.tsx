import * as React from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Clock,
  Inbox,
  ListTodo,
  Search,
  Star,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import type { RequestItem, RoadmapItem } from "../types/request.types";
import type { EngineerTodoTab } from "../stores/useEngineerTodoStore";

export interface EngineerTodoDashboardProps {
  requests: RequestItem[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  focusedFeatureIds: string[];
  onToggleFocus: (featureKey: string) => void;
  activeTab: EngineerTodoTab;
  onTabChange: (tab: EngineerTodoTab) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onToggleFeatureDone: (request: RequestItem, itemId: string) => Promise<void> | void;
  updatingRequestId?: string | null;
  onOpenWorkspace?: (request: RequestItem) => void;
  pendingSlot?: React.ReactNode;
  deploySlot?: React.ReactNode;
  pendingCount?: number;
}

interface TodoFeatureEntry {
  key: string;
  request: RequestItem;
  item: RoadmapItem;
  deadlineDate: string | null;
  daysLeft: number | null;
  isOverdue: boolean;
  isUrgent: boolean;
  isFocused: boolean;
}

const KIND_LABELS: Record<string, string> = {
  feature: "Fitur Baru",
  bug: "Perbaikan Bug",
  improvement: "Peningkatan",
  integration: "Integrasi",
  question: "Konsultasi",
};

function todayJakartaISO(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function diffDaysISO(targetDate: string, baseISO: string): number {
  const t = Date.parse(`${targetDate.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${baseISO.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(t) || Number.isNaN(b)) return 9999;
  return Math.round((t - b) / 86_400_000);
}

function formatDeadlineLabel(deadlineDate: string | null, daysLeft: number | null): string {
  if (!deadlineDate || daysLeft === null) return "Belum dijadwalkan";
  if (daysLeft < 0) return `Terlambat ${Math.abs(daysLeft)}h`;
  if (daysLeft === 0) return "Deadline hari ini";
  if (daysLeft === 1) return "Besok";
  return `${daysLeft} hari lagi`;
}

export function EngineerTodoDashboard({
  requests,
  isLoading,
  isError,
  onRetry,
  focusedFeatureIds,
  onToggleFocus,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  onToggleFeatureDone,
  updatingRequestId,
  onOpenWorkspace,
  pendingSlot,
  deploySlot,
  pendingCount = 0,
}: EngineerTodoDashboardProps) {
  const todayISO = React.useMemo(() => todayJakartaISO(), []);
  const focusedSet = React.useMemo(() => new Set(focusedFeatureIds), [focusedFeatureIds]);

  const allTodos = React.useMemo<TodoFeatureEntry[]>(() => {
    const rows: TodoFeatureEntry[] = [];
    for (const req of requests) {
      if (req.status === "cancelled" || req.status === "done") continue;
      for (const item of req.roadmap_items ?? []) {
        if (item.done) continue;
        const key = `${req.id}:${item.id}`;
        const deadlineDate = item.end_date || req.target_end_date || null;
        const daysLeft = deadlineDate ? diffDaysISO(deadlineDate, todayISO) : null;
        const isOverdue = daysLeft !== null && daysLeft < 0;
        const isUrgent = daysLeft !== null && daysLeft <= 3;
        rows.push({
          key,
          request: req,
          item,
          deadlineDate,
          daysLeft,
          isOverdue,
          isUrgent,
          isFocused: focusedSet.has(key),
        });
      }
    }
    return rows;
  }, [focusedSet, requests, todayISO]);

  const focusedTodos = React.useMemo(
    () => allTodos.filter((t) => t.isFocused),
    [allTodos]
  );

  const urgentDeadlines = React.useMemo(() => {
    return allTodos
      .filter((t) => t.daysLeft !== null)
      .sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999))
      .slice(0, 5);
  }, [allTodos]);

  const urgentCount = React.useMemo(
    () => allTodos.filter((t) => t.isUrgent).length,
    [allTodos]
  );

  const filteredTodos = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allTodos.filter((entry) => {
      if (activeTab === "focused" && !entry.isFocused) return false;
      if (activeTab === "urgent" && !entry.isUrgent) return false;
      if (!q) return true;
      return (
        entry.item.title.toLowerCase().includes(q) ||
        entry.request.title.toLowerCase().includes(q) ||
        (entry.request.org_name || "").toLowerCase().includes(q)
      );
    });
  }, [activeTab, allTodos, searchQuery]);

  const renderTodoRow = (entry: TodoFeatureEntry) => {
    const isMutating = updatingRequestId === entry.request.id;
    const deadlineText = formatDeadlineLabel(entry.deadlineDate, entry.daysLeft);

    return (
      <li
        key={entry.key}
        className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5 pt-0.5 shrink-0">
            <input
              id={`todo-check-${entry.key}`}
              name={`todo_check_${entry.key}`}
              type="checkbox"
              checked={entry.item.done}
              disabled={isMutating}
              aria-label={`Tandai selesai ${entry.item.title}`}
              onChange={() => void onToggleFeatureDone(entry.request, entry.item.id)}
              className="h-4 w-4 cursor-pointer accent-primary"
            />
            <button
              type="button"
              onClick={() => onToggleFocus(entry.key)}
              aria-pressed={entry.isFocused}
              aria-label={
                entry.isFocused
                  ? `Hapus ${entry.item.title} dari Lagi Dikerjakan`
                  : `Tandai ${entry.item.title} Lagi Dikerjakan`
              }
              title={entry.isFocused ? "Sedang dikerjakan" : "Tandai lagi dikerjakan"}
              className={cn(
                "p-1.5 rounded-lg transition-colors cursor-pointer",
                entry.isFocused
                  ? "text-warning bg-warning-subtle"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <Star
                className={cn("h-4 w-4", entry.isFocused && "fill-current")}
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-medium text-foreground">
                {entry.item.title}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-secondary text-xs text-muted-foreground">
                {KIND_LABELS[entry.item.kind || "feature"] || "Fitur Baru"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground truncate">
              {entry.request.org_name ? `${entry.request.org_name} • ` : ""}
              {entry.request.title}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pl-12 sm:pl-0">
          <span
            className={cn(
              "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium tabular-nums",
              entry.isOverdue
                ? "bg-danger-subtle text-danger"
                : entry.isUrgent
                ? "bg-warning-subtle text-warning"
                : entry.deadlineDate
                ? "bg-info-subtle text-info"
                : "bg-secondary text-muted-foreground"
            )}
          >
            {entry.isOverdue ? (
              <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : entry.deadlineDate ? (
              <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>{deadlineText}</span>
          </span>

          <Link
            href={`/workspace?request=${entry.request.id}`}
            onClick={() => onOpenWorkspace?.(entry.request)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-8"
          >
            <span>Workspace</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </li>
    );
  };

  return (
    <div className="w-full max-w-6xl mx-auto py-4 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Dashboard Engineer
          </h1>
          <p className="text-xs text-muted-foreground">
            Daftar TODO fitur, deadline terdekat, antrean deploy, dan pekerjaan yang sedang difokuskan
          </p>
        </div>
        <Link
          href="/apps"
          className="inline-flex items-center px-3 py-2 rounded-xl bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-9"
        >
          Deploy &amp; Aplikasi
        </Link>
      </div>

      {/* 4 Minimalist Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Lagi Dikerjakan</span>
            <Star className="h-4 w-4 text-warning" aria-hidden="true" />
          </div>
          <p className="text-xl font-bold text-foreground tabular-nums">
            {focusedTodos.length}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Deadline Dekat</span>
            <AlertTriangle
              className={cn("h-4 w-4", urgentCount > 0 ? "text-danger" : "text-muted-foreground")}
              aria-hidden="true"
            />
          </div>
          <p className="text-xl font-bold text-foreground tabular-nums">
            {urgentCount}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Total TODO Fitur</span>
            <ListTodo className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="text-xl font-bold text-foreground tabular-nums">
            {allTodos.length}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Menunggu Approve</span>
            <Inbox className="h-4 w-4 text-info" aria-hidden="true" />
          </div>
          <p className="text-xl font-bold text-foreground tabular-nums">
            {pendingCount}
          </p>
        </div>
      </div>

      {pendingSlot}

      {deploySlot}

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
          <p className="text-xs text-destructive">Gagal memuat daftar TODO engineer.</p>
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            Coba Lagi
          </Button>
        </div>
      ) : (
        <>
          {/* Section 1: Lagi Dikerjakan / Difokuskan */}
          <section className="space-y-2" aria-labelledby="focused-todo-heading">
            <div className="flex items-center justify-between">
              <h2
                id="focused-todo-heading"
                className="text-sm font-semibold text-foreground flex items-center gap-1.5"
              >
                <Star className="h-4 w-4 text-warning fill-current" aria-hidden="true" />
                <span>Lagi Dikerjakan</span>
              </h2>
              <span className="text-xs text-muted-foreground tabular-nums">
                {focusedTodos.length} fokus
              </span>
            </div>

            {focusedTodos.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card p-5 text-center text-xs text-muted-foreground">
                Belum ada fitur yang dibintangi. Klik ikon bintang pada daftar TODO di bawah untuk menandai yang sedang dikerjakan.
              </div>
            ) : (
              <ul
                aria-label="Fitur Lagi Dikerjakan"
                className="rounded-2xl border border-border bg-card divide-y divide-border/60 overflow-hidden"
              >
                {focusedTodos.map(renderTodoRow)}
              </ul>
            )}
          </section>

          {/* Section 2: Deadline Terdekat */}
          {urgentDeadlines.length > 0 && (
            <section className="space-y-2" aria-labelledby="nearest-deadline-heading">
              <div className="flex items-center justify-between">
                <h2
                  id="nearest-deadline-heading"
                  className="text-sm font-semibold text-foreground flex items-center gap-1.5"
                >
                  <Clock className="h-4 w-4 text-warning" aria-hidden="true" />
                  <span>Deadline Terdekat</span>
                </h2>
                <span className="text-xs text-muted-foreground">
                  Diurutkan dari tenggat paling dekat
                </span>
              </div>

              <ul
                aria-label="Daftar Deadline Terdekat"
                className="rounded-2xl border border-border bg-card divide-y divide-border/60 overflow-hidden"
              >
                {urgentDeadlines.map(renderTodoRow)}
              </ul>
            </section>
          )}

          {/* Section 3: Full Filterable TODO Fitur List */}
          <section className="space-y-3" aria-labelledby="all-todo-heading">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 flex-wrap" role="tablist" aria-label="Filter TODO fitur">
                {(
                  [
                    { id: "all", label: `Semua TODO (${allTodos.length})` },
                    { id: "focused", label: `Lagi Dikerjakan (${focusedTodos.length})` },
                    { id: "urgent", label: `Deadline Dekat (${urgentCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => onTabChange(tab.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer min-h-[44px] sm:min-h-8",
                      activeTab === tab.id
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <Input
                  id="engineer-todo-search"
                  name="engineer_todo_search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Cari fitur, project, klien..."
                  aria-label="Cari TODO fitur"
                  className="pl-8 h-9 text-xs"
                />
              </div>
            </div>

            {filteredTodos.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-8 text-center text-xs text-muted-foreground">
                {allTodos.length === 0
                  ? "Semua TODO fitur sudah selesai atau belum ada fitur aktif."
                  : "Tidak ada TODO fitur yang cocok dengan filter saat ini."}
              </div>
            ) : (
              <ul
                id="all-todo-heading"
                aria-label="Daftar TODO Fitur"
                className="rounded-2xl border border-border bg-card divide-y divide-border/60 overflow-hidden"
              >
                {filteredTodos.map(renderTodoRow)}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
