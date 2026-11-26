import * as React from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationBar } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import type { RequestItem, RequestStatus, RoadmapItem } from "../types/request.types";

export interface GanttClientOption {
  org_id: string;
  org_name: string;
  subscription_end?: string | null;
}

export interface GanttTimelineProps {
  isStaff: boolean;
  requests: RequestItem[];
  total: number;
  page: number;
  perPage: number;
  onPageChange: (page: number) => void;
  onPerPageChange?: (perPage: number) => void;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  selectedClientId?: string;
  clientOptions?: GanttClientOption[];
  onClientFilterChange?: (orgId: string) => void;
  subscriptionEndDate?: string | null;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onCreateProject?: () => void;
  onSaveSchedule?: (
    requestId: string,
    payload: { target_start_date: string; target_end_date: string; developer_note?: string }
  ) => Promise<unknown> | void;
  onToggleMilestoneDone?: (request: RequestItem, items: RoadmapItem[]) => Promise<unknown> | void;
  onTransitionStatus?: (requestId: string, toStatus: string) => Promise<unknown> | void;
  isMutating?: boolean;
}

type DayScale = 14 | 28;

function toUTCDateISO(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

function parseISODate(iso?: string | null): Date | null {
  if (!iso) return null;
  const clean = iso.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
  const d = new Date(`${clean}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function addDays(base: Date, days: number): Date {
  const copy = new Date(base.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

function diffDays(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / 86_400_000);
}

function formatDayShort(d: Date): { dayNum: string; weekday: string } {
  const dayNum = String(d.getUTCDate());
  const weekday = new Intl.DateTimeFormat("id-ID", { weekday: "narrow", timeZone: "UTC" }).format(d);
  return { dayNum, weekday };
}

function formatRangeHeader(start: Date, end: Date): string {
  const fmt = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

function getStatusMeta(status: RequestStatus | string): {
  label: string;
  dotClass: string;
  barClass: string;
} {
  switch (status) {
    case "active":
      return {
        label: "Dikerjakan",
        dotClass: "bg-info",
        barClass: "bg-info-subtle text-info border border-info/30",
      };
    case "in_review":
      return {
        label: "Review Klien",
        dotClass: "bg-warning",
        barClass: "bg-warning-subtle text-warning border border-warning/30",
      };
    case "done":
      return {
        label: "Selesai",
        dotClass: "bg-success",
        barClass: "bg-success-subtle text-success border border-success/30",
      };
    case "planned":
      return {
        label: "Terjadwal",
        dotClass: "bg-muted-foreground",
        barClass: "bg-secondary text-foreground border border-border",
      };
    case "parked":
      return {
        label: "Ditunda",
        dotClass: "bg-muted-foreground/50",
        barClass: "bg-muted text-muted-foreground border border-border/60",
      };
    default:
      return {
        label: "Menunggu",
        dotClass: "bg-warning/70",
        barClass: "bg-muted/70 text-muted-foreground border border-dashed border-border",
      };
  }
}

function getDueBadgeText(req: RequestItem, todayDate: Date): { text: string; toneClass: string } {
  if (req.status === "done") {
    return { text: "Selesai", toneClass: "text-success" };
  }
  const end = parseISODate(req.target_end_date);
  if (!end) {
    return { text: "Belum dijadwal", toneClass: "text-muted-foreground" };
  }
  const rem = diffDays(end, todayDate);
  if (rem < 0) {
    return { text: `Lewat ${Math.abs(rem)}h`, toneClass: "text-danger font-medium" };
  }
  if (rem === 0) {
    return { text: "Hari ini", toneClass: "text-warning font-medium" };
  }
  if (rem <= 3) {
    return { text: `${rem}h lagi`, toneClass: "text-warning font-medium" };
  }
  return { text: `${rem}h lagi`, toneClass: "text-muted-foreground" };
}

function clampRangeToWindow(
  startISO: string | undefined,
  endISO: string | undefined,
  days: Date[]
): { startCol: number; span: number; clippedLeft: boolean; clippedRight: boolean } | null {
  const s = parseISODate(startISO);
  const e = parseISODate(endISO) || s;
  if (!s || !e || days.length === 0) return null;
  const winStart = days[0];
  const winEnd = days[days.length - 1];
  if (e < winStart || s > winEnd) return null;
  const startCol = Math.max(0, diffDays(s, winStart));
  const endCol = Math.min(days.length - 1, diffDays(e, winStart));
  return {
    startCol,
    span: Math.max(1, endCol - startCol + 1),
    clippedLeft: s < winStart,
    clippedRight: e > winEnd,
  };
}

interface InlineScheduleEditorProps {
  request: RequestItem;
  isMutating: boolean;
  onSave: (payload: { target_start_date: string; target_end_date: string; developer_note?: string }) => Promise<unknown> | void;
  onTransitionStatus?: (requestId: string, toStatus: string) => Promise<unknown> | void;
  onClose: () => void;
}

function InlineScheduleEditor({
  request,
  isMutating,
  onSave,
  onTransitionStatus,
  onClose,
}: InlineScheduleEditorProps) {
  const todayStr = toUTCDateISO(new Date());
  const [start, setStart] = React.useState(request.target_start_date || todayStr);
  const [end, setEnd] = React.useState(
    request.target_end_date || toUTCDateISO(addDays(new Date(`${(request.target_start_date || todayStr)}T00:00:00Z`), 7))
  );
  const [note, setNote] = React.useState(request.developer_note || "");
  const [err, setErr] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!start || !end) {
      setErr("Tanggal mulai dan selesai wajib diisi.");
      return;
    }
    if (end < start) {
      setErr("Target selesai tidak boleh sebelum tanggal mulai.");
      return;
    }
    setErr(null);
    await onSave({ target_start_date: start, target_end_date: end, developer_note: note.trim() });
    onClose();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-end gap-2.5 p-3 rounded-xl border border-border/70 bg-surface-raised/60"
    >
      <div className="space-y-1">
        <label htmlFor={`sch-start-${request.id}`} className="block text-xs text-muted-foreground">
          Mulai
        </label>
        <Input
          id={`sch-start-${request.id}`}
          type="date"
          value={start}
          onChange={(e) => {
            setStart(e.target.value);
            if (err) setErr(null);
          }}
        />
      </div>
      <div className="space-y-1">
        <label htmlFor={`sch-end-${request.id}`} className="block text-xs text-muted-foreground">
          Target Selesai
        </label>
        <Input
          id={`sch-end-${request.id}`}
          type="date"
          value={end}
          min={start || undefined}
          onChange={(e) => {
            setEnd(e.target.value);
            if (err) setErr(null);
          }}
        />
      </div>
      <div className="space-y-1 flex-1 min-w-44">
        <label htmlFor={`sch-note-${request.id}`} className="block text-xs text-muted-foreground">
          Catatan FDE
        </label>
        <Input
          id={`sch-note-${request.id}`}
          value={note}
          placeholder="Catatan jadwal / prioritas..."
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      <div className="flex items-center gap-1.5">
        {onTransitionStatus && request.status === "planned" && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isMutating}
            onClick={() => void onTransitionStatus(request.id, "active")}
          >
            Mulai
          </Button>
        )}
        {onTransitionStatus && request.status === "active" && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isMutating}
            onClick={() => void onTransitionStatus(request.id, "in_review")}
          >
            Kirim Review
          </Button>
        )}
        <Button type="submit" size="sm" isLoading={isMutating}>
          Simpan Jadwal
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          Batal
        </Button>
      </div>
      {err && (
        <p role="alert" className="w-full text-xs text-destructive">
          {err}
        </p>
      )}
    </form>
  );
}

export function GanttTimeline({
  isStaff,
  requests,
  total,
  page,
  perPage,
  onPageChange,
  onPerPageChange,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchQueryChange,
  selectedClientId = "",
  clientOptions = [],
  onClientFilterChange,
  subscriptionEndDate,
  isLoading,
  isError,
  onRetry,
  onCreateProject,
  onSaveSchedule,
  onToggleMilestoneDone,
  onTransitionStatus,
  isMutating = false,
}: GanttTimelineProps) {
  const captionId = React.useId();
  const statusSelectId = React.useId();
  const clientSelectId = React.useId();
  const searchInputId = React.useId();

  const todayDate = React.useMemo(() => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }, []);
  const todayISO = toUTCDateISO(todayDate);

  const [scale, setScale] = React.useState<DayScale>(14);
  const [windowStart, setWindowStart] = React.useState<Date>(() => addDays(todayDate, -2));
  const [expandedIds, setExpandedIds] = React.useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = React.useState<string | null>(null);

  const days = React.useMemo(
    () => Array.from({ length: scale }, (_, i) => addDays(windowStart, i)),
    [scale, windowStart]
  );
  const windowEnd = days[days.length - 1];

  const subEndISO = React.useMemo(() => {
    if (subscriptionEndDate) return subscriptionEndDate.slice(0, 10);
    if (isStaff && selectedClientId) {
      return clientOptions.find((c) => c.org_id === selectedClientId)?.subscription_end?.slice(0, 10) || null;
    }
    return null;
  }, [clientOptions, isStaff, selectedClientId, subscriptionEndDate]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !(prev[id] ?? true),
    }));
  };

  const renderDayCells = (
    barStartISO: string | undefined,
    barEndISO: string | undefined,
    opts: {
      isParent: boolean;
      barClass: string;
      label: string;
      progressPct?: number;
      showStepLead?: boolean;
    }
  ) => {
    const spanInfo = clampRangeToWindow(barStartISO, barEndISO, days);
    const cells: React.ReactNode[] = [];
    let col = 0;

    while (col < days.length) {
      const dayISO = toUTCDateISO(days[col]);
      const isTodayCol = dayISO === todayISO;
      const isSubBoundaryCol = Boolean(subEndISO && dayISO === subEndISO);

      if (spanInfo && col === spanInfo.startCol) {
        cells.push(
          <td
            key={`bar-${col}`}
            colSpan={spanInfo.span}
            className={cn(
              "p-1 align-middle border-b border-border/40 relative",
              isTodayCol && "border-l-2 border-l-info",
              isSubBoundaryCol && "border-r-2 border-r-warning border-dashed"
            )}
          >
            {opts.isParent ? (
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={cn(
                    "flex-1 h-2 bg-secondary rounded-full overflow-hidden flex items-center",
                    !spanInfo.clippedLeft && "border-l-2 border-l-foreground/40",
                    !spanInfo.clippedRight && "border-r-2 border-r-foreground/40"
                  )}
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      opts.progressPct && opts.progressPct >= 100
                        ? "bg-success w-full"
                        : opts.progressPct && opts.progressPct >= 75
                        ? "bg-info w-3/4"
                        : opts.progressPct && opts.progressPct >= 50
                        ? "bg-info w-1/2"
                        : opts.progressPct && opts.progressPct > 0
                        ? "bg-info w-1/4"
                        : "bg-muted-foreground/40 w-1/6"
                    )}
                  />
                </div>
                <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                  {opts.progressPct ?? 0}%
                </span>
              </div>
            ) : (
              <div
                className={cn(
                  "h-6 px-2 rounded-md text-xs font-medium flex items-center truncate",
                  opts.barClass
                )}
              >
                <span className="truncate">{opts.label}</span>
              </div>
            )}
          </td>
        );
        col += spanInfo.span;
      } else {
        const isPreStep = Boolean(opts.showStepLead && spanInfo && col === spanInfo.startCol - 1);
        cells.push(
          <td
            key={`empty-${col}`}
            className={cn(
              "p-1 align-middle border-b border-border/30 border-l border-l-border/20 text-center text-xs text-muted-foreground/50",
              isTodayCol && "border-l-2 border-l-info bg-info-subtle/20",
              isSubBoundaryCol && "border-r-2 border-r-warning border-dashed bg-warning-subtle/15"
            )}
          >
            {isPreStep ? "└→" : ""}
          </td>
        );
        col += 1;
      }
    }
    return cells;
  };

  const totalCols = 3 + days.length;

  return (
    <div className="w-full max-w-6xl mx-auto py-4 space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            {isStaff ? "Scheduler" : "Timeline Project"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {isStaff
              ? "Jadwal pengerjaan project & milestone lintas klien"
              : "Perkiraan jadwal pengerjaan dan batas siklus langganan Anda"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isStaff && onCreateProject && (
            <Button type="button" size="sm" onClick={onCreateProject} className="min-h-[44px] sm:min-h-8">
              <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
              Project Baru
            </Button>
          )}
        </div>
      </div>

      {/* Navigation & Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3 py-2.5">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setWindowStart(addDays(todayDate, -2))}
            className="min-h-[44px] sm:min-h-8"
          >
            Hari Ini
          </Button>
          <button
            type="button"
            aria-label="Geser rentang ke belakang"
            onClick={() => setWindowStart((prev) => addDays(prev, -(scale / 2)))}
            className="min-h-[44px] sm:min-h-8 w-8 rounded-lg border border-border bg-background hover:bg-muted inline-flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Geser rentang ke depan"
            onClick={() => setWindowStart((prev) => addDays(prev, scale / 2))}
            className="min-h-[44px] sm:min-h-8 w-8 rounded-lg border border-border bg-background hover:bg-muted inline-flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="ml-1.5 text-xs font-semibold text-foreground inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <span>{formatRangeHeader(windowStart, windowEnd)}</span>
          </span>
        </div>

        <search className="flex flex-wrap items-center gap-2">
          <label htmlFor={searchInputId} className="sr-only">
            Cari project
          </label>
          <Input
            id={searchInputId}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Cari project..."
            className="h-8 w-40 text-xs"
          />

          {isStaff && onClientFilterChange && clientOptions.length > 0 && (
            <div>
              <label htmlFor={clientSelectId} className="sr-only">
                Filter klien
              </label>
              <select
                id={clientSelectId}
                value={selectedClientId}
                onChange={(e) => onClientFilterChange(e.target.value)}
                className="h-8 rounded-lg border border-border bg-background px-2 text-xs text-foreground cursor-pointer"
              >
                <option value="">Semua Klien</option>
                {clientOptions.map((c) => (
                  <option key={c.org_id} value={c.org_id}>
                    {c.org_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor={statusSelectId} className="sr-only">
              Filter status
            </label>
            <select
              id={statusSelectId}
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              className="h-8 rounded-lg border border-border bg-background px-2 text-xs text-foreground cursor-pointer"
            >
              <option value="all">Semua Status</option>
              <option value="inbox">Menunggu</option>
              <option value="planned">Terjadwal</option>
              <option value="active">Dikerjakan</option>
              <option value="in_review">Review Klien</option>
              <option value="done">Selesai</option>
            </select>
          </div>

          <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
            <button
              type="button"
              onClick={() => setScale(14)}
              aria-pressed={scale === 14}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs cursor-pointer transition-colors",
                scale === 14
                  ? "bg-secondary text-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              14 Hari
            </button>
            <button
              type="button"
              onClick={() => setScale(28)}
              aria-pressed={scale === 28}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs cursor-pointer transition-colors",
                scale === 28
                  ? "bg-secondary text-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              28 Hari
            </button>
          </div>
        </search>
      </div>

      {/* States: Loading / Error / Empty / Gantt Table */}
      {isLoading ? (
        <div className="space-y-2 rounded-2xl border border-border bg-card p-4">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
          <p className="text-xs text-destructive">Gagal memuat data jadwal project.</p>
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            Coba Lagi
          </Button>
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-3">
          <p className="text-sm font-medium text-foreground">Belum ada jadwal project ditemukan.</p>
          <p className="text-xs text-muted-foreground">
            {isStaff
              ? "Approve Request Baru di Dashboard atau sesuaikan filter di atas."
              : "Buat project pertama Anda agar tim FDE menjadwalkan pengerjaannya."}
          </p>
          {!isStaff && onCreateProject && (
            <Button type="button" size="sm" onClick={onCreateProject}>
              Buat Project Baru
            </Button>
          )}
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={captionId}
          className="gantt-scroll-container overflow-x-auto rounded-2xl border border-border bg-card"
        >
          <table className="w-full min-w-max border-collapse text-xs">
            <caption id={captionId} className="sr-only">
              Gantt Timeline Project dan Milestone ({formatRangeHeader(windowStart, windowEnd)})
            </caption>
            <colgroup>
              <col className="w-60" />
              <col className="w-28" />
              <col className="w-24" />
              {days.map((d) => (
                <col key={toUTCDateISO(d)} className="min-w-11" />
              ))}
            </colgroup>

            <thead>
              <tr className="border-b border-border bg-surface-raised text-muted-foreground">
                <th
                  scope="col"
                  className="md:sticky md:left-0 z-20 bg-surface-raised px-3 py-2.5 text-left font-medium border-r border-border/60 w-60"
                >
                  Project / Milestone
                </th>
                <th
                  scope="col"
                  className="md:sticky md:left-60 z-20 bg-surface-raised px-2.5 py-2.5 text-left font-medium border-r border-border/40 w-28"
                >
                  Status
                </th>
                <th
                  scope="col"
                  className="md:sticky md:left-88 z-20 bg-surface-raised px-2.5 py-2.5 text-left font-medium border-r-2 border-r-border w-24"
                >
                  Tenggat
                </th>
                {days.map((d) => {
                  const iso = toUTCDateISO(d);
                  const { dayNum, weekday } = formatDayShort(d);
                  const isTodayCol = iso === todayISO;
                  const isSubBoundaryCol = Boolean(subEndISO && iso === subEndISO);
                  return (
                    <th
                      key={iso}
                      scope="col"
                      className={cn(
                        "py-1.5 px-1 text-center font-normal border-l border-l-border/20",
                        isTodayCol && "bg-info-subtle text-info font-semibold border-l-2 border-l-info",
                        isSubBoundaryCol && "border-r-2 border-r-warning border-dashed text-warning font-semibold"
                      )}
                    >
                      <div className="tabular-nums leading-tight">{dayNum}</div>
                      <div className="text-muted-foreground/70 leading-tight">{weekday}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {requests.map((req) => {
                const milestones = req.roadmap_items || [];
                const isExpanded = expandedIds[req.id] ?? true;
                const statusMeta = getStatusMeta(req.status);
                const dueMeta = getDueBadgeText(req, todayDate);
                const doneCount = milestones.filter((m) => m.done).length;
                const progressPct =
                  req.status === "done"
                    ? 100
                    : milestones.length > 0
                    ? Math.round((doneCount / milestones.length) * 100)
                    : req.status === "in_review"
                    ? 90
                    : req.status === "active"
                    ? 35
                    : 0;
                const fallbackDate = req.created_at?.slice(0, 10);
                const parentStart = req.target_start_date || fallbackDate;
                const parentEnd = req.target_end_date || req.target_start_date || fallbackDate;
                const clientCycleEnd = isStaff
                  ? clientOptions.find((c) => c.org_id === req.org_id)?.subscription_end?.slice(0, 10)
                  : subEndISO;
                const isOverSubscriptionCycle = Boolean(
                  clientCycleEnd && req.target_end_date && req.target_end_date > clientCycleEnd
                );

                return (
                  <React.Fragment key={req.id}>
                    {/* Parent Project Row */}
                    <tr className="bg-card hover:bg-muted/20 transition-colors">
                      <th
                        scope="row"
                        className="md:sticky md:left-0 z-10 bg-card px-3 py-2.5 text-left font-normal border-b border-border/50 border-r border-border/60 w-60"
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-label={`Buka detail ${req.title}`}
                            onClick={() => toggleExpand(req.id)}
                            className="mt-0.5 h-6 w-6 rounded hover:bg-muted inline-flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <ChevronDown
                              className={cn(
                                "h-3.5 w-3.5 text-muted-foreground transition-transform",
                                !isExpanded && "-rotate-90"
                              )}
                              aria-hidden="true"
                            />
                          </button>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Link
                                href={`/workspace?request=${req.id}`}
                                className="font-semibold text-foreground hover:underline truncate cursor-pointer"
                              >
                                {req.title}
                              </Link>
                              {req.client_reordered && isStaff && (
                                <span className="px-1.5 py-0.5 rounded bg-warning-subtle text-warning shrink-0">
                                  Urutan diubah
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
                              <span className="tabular-nums">
                                {req.formatted_number || `REQ-${req.request_number}`}
                              </span>
                              {isStaff && req.org_name && <span className="truncate">• {req.org_name}</span>}
                              {isOverSubscriptionCycle && (
                                <span className="text-warning">• Lanjut siklus depan</span>
                              )}
                              {isStaff && onSaveSchedule && (
                                <button
                                  type="button"
                                  onClick={() => setEditingId(editingId === req.id ? null : req.id)}
                                  className="text-info hover:underline cursor-pointer"
                                >
                                  {editingId === req.id ? "Tutup" : "Atur Jadwal"}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </th>

                      <td className="md:sticky md:left-60 z-10 bg-card px-2.5 py-2.5 align-middle border-b border-border/50 border-r border-border/40 w-28">
                        <span className="inline-flex items-center gap-1.5 text-foreground whitespace-nowrap">
                          <span className={cn("h-2 w-2 rounded-full shrink-0", statusMeta.dotClass)} aria-hidden="true" />
                          <span>{statusMeta.label}</span>
                        </span>
                      </td>

                      <td
                        className={cn(
                          "md:sticky md:left-88 z-10 bg-card px-2.5 py-2.5 align-middle border-b border-border/50 border-r-2 border-r-border tabular-nums whitespace-nowrap w-24",
                          dueMeta.toneClass
                        )}
                      >
                        {dueMeta.text}
                      </td>

                      {renderDayCells(parentStart, parentEnd, {
                        isParent: true,
                        barClass: statusMeta.barClass,
                        label: req.title,
                        progressPct,
                      })}
                    </tr>

                    {/* Staff Inline Schedule Editor */}
                    {isStaff && editingId === req.id && onSaveSchedule && (
                      <tr>
                        <td
                          colSpan={totalCols}
                          className="p-0 border-b border-border/60 bg-surface-raised/30"
                        >
                          <div className="gantt-inline-panel p-2.5">
                            <InlineScheduleEditor
                              request={req}
                              isMutating={isMutating}
                              onSave={(payload) => onSaveSchedule(req.id, payload)}
                              onTransitionStatus={onTransitionStatus}
                              onClose={() => setEditingId(null)}
                            />
                          </div>
                        </td>
                      </tr>
                    )}

                    {/* Child Milestone Rows */}
                    {isExpanded &&
                      milestones.map((item, idx) => {
                        const mBarClass = item.done
                          ? "bg-success-subtle text-success border border-success/30"
                          : req.status === "active" && idx === doneCount
                          ? "bg-info-subtle text-info border border-info/30"
                          : "bg-secondary text-foreground border border-border";
                        const mStatusLabel = item.done
                          ? "Selesai"
                          : req.status === "active" && idx === doneCount
                          ? "Berjalan"
                          : "Antre";
                        const mDotClass = item.done
                          ? "bg-success"
                          : req.status === "active" && idx === doneCount
                          ? "bg-info"
                          : "bg-muted-foreground/60";

                        return (
                          <tr key={item.id || `${req.id}-m-${idx}`} className="bg-surface/95 hover:bg-muted/20">
                            <th
                              scope="row"
                              className="md:sticky md:left-0 z-10 bg-surface px-3 py-2 pl-9 text-left font-normal border-b border-border/30 border-r border-border/60 w-60"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {isStaff && onToggleMilestoneDone ? (
                                  <input
                                    type="checkbox"
                                    checked={item.done}
                                    aria-label={`Tandai ${item.title} selesai`}
                                    onChange={() => {
                                      const next = milestones.map((m, i) =>
                                        i === idx ? { ...m, done: !m.done } : m
                                      );
                                      void onToggleMilestoneDone(req, next);
                                    }}
                                  />
                                ) : null}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span
                                      className={cn(
                                        "truncate",
                                        item.done ? "line-through text-muted-foreground" : "text-foreground"
                                      )}
                                    >
                                      {idx + 1}. {item.title}
                                    </span>
                                    {item.kind && (
                                      <span className="text-xs px-1 py-0.5 rounded bg-surface-raised border border-border text-muted-foreground shrink-0">
                                        {item.kind}
                                      </span>
                                    )}
                                  </div>
                                  {item.description && (
                                    <p className="text-xs text-muted-foreground truncate">
                                      {item.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </th>

                            <td className="md:sticky md:left-60 z-10 bg-surface px-2.5 py-2 align-middle border-b border-border/30 border-r border-border/40 text-muted-foreground w-28">
                              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", mDotClass)} aria-hidden="true" />
                                <span>{mStatusLabel}</span>
                              </span>
                            </td>

                            <td className="md:sticky md:left-88 z-10 bg-surface px-2.5 py-2 align-middle border-b border-border/30 border-r-2 border-r-border text-muted-foreground tabular-nums whitespace-nowrap w-24">
                              {item.end_date ? item.end_date.slice(5) : "—"}
                            </td>

                            {renderDayCells(item.start_date || parentStart, item.end_date || parentEnd, {
                              isParent: false,
                              barClass: mBarClass,
                              label: item.title,
                              showStepLead: idx > 0,
                            })}
                          </tr>
                        );
                      })}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Legend & Server-Side Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-0.5 bg-info inline-block" aria-hidden="true" />
            <span>Hari Ini</span>
          </span>
          {subEndISO && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-0.5 bg-warning inline-block" aria-hidden="true" />
              <span>Batas Siklus Langganan ({subEndISO})</span>
            </span>
          )}
        </div>

        <PaginationBar
          page={page}
          perPage={perPage}
          total={total}
          onPageChange={onPageChange}
          onPerPageChange={onPerPageChange}
          ariaLabel="Halaman Jadwal Project"
          itemLabel="project"
          className="pt-0"
        />
      </div>
    </div>
  );
}
