import * as React from "react";
import { ChevronDown } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationBar } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import { ProjectBriefMeta } from "@/shared/ui";
import type {
  ConfirmEstimatePayload,
  RequestItem,
  RoadmapItem,
} from "../types/request.types";

export interface StaffPendingRequestEntry {
  request: RequestItem;
  clientName: string;
  planName?: string;
  daysRemaining?: number;
}

export interface StaffPendingRequestsListProps {
  items: StaffPendingRequestEntry[];
  totalCount?: number;
  page?: number;
  perPage?: number;
  onPageChange?: (page: number) => void;
  isLoading?: boolean;
  confirmingRequestId?: string | null;
  errorMessage?: string | null;
  onConfirmEstimate: (
    requestId: string,
    payload: ConfirmEstimatePayload
  ) => Promise<unknown> | void;
  onOpenWorkspace?: (request: RequestItem) => void;
}

function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDurationFromDates(startISO: string, endISO: string): string {
  if (!startISO || !endISO) return "";
  const start = new Date(`${startISO}T00:00:00Z`);
  const end = new Date(`${endISO}T00:00:00Z`);
  const diffDays = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  if (Number.isNaN(diffDays) || diffDays < 1) return "";
  const fmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return `${fmt.format(start)} - ${fmt.format(end)} (${diffDays} hari)`;
}

function normalizeItems(items: RoadmapItem[]): RoadmapItem[] {
  return items.map((item, idx) => ({
    ...item,
    priority_order: idx + 1,
  }));
}

interface ExpandablePendingRequestRowProps {
  entry: StaffPendingRequestEntry;
  isConfirming: boolean;
  errorMessage?: string | null;
  onConfirmEstimate: (
    requestId: string,
    payload: ConfirmEstimatePayload
  ) => Promise<unknown> | void;
  onOpenWorkspace?: (request: RequestItem) => void;
}

function ExpandablePendingRequestRow({
  entry,
  isConfirming,
  errorMessage,
  onConfirmEstimate,
  onOpenWorkspace,
}: ExpandablePendingRequestRowProps) {
  const { request, clientName, planName, daysRemaining } = entry;
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [draftRoadmap, setDraftRoadmap] = React.useState<RoadmapItem[]>(
    () => normalizeItems(request.roadmap_items || [])
  );
  const [startDate, setStartDate] = React.useState(
    () => request.target_start_date || todayISO()
  );
  const [endDate, setEndDate] = React.useState(
    () => request.target_end_date || addDaysISO(todayISO(), 7)
  );
  const [estDuration, setEstDuration] = React.useState(request.estimated_duration || "");
  const [devNote, setDevNote] = React.useState(request.developer_note || "");
  const [validationErr, setValidationErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    setDraftRoadmap(normalizeItems(request.roadmap_items || []));
    const defaultStart = request.target_start_date || todayISO();
    setStartDate(defaultStart);
    setEndDate(request.target_end_date || addDaysISO(defaultStart, 7));
    setEstDuration(request.estimated_duration || "");
    setDevNote(request.developer_note || "");
  }, [
    request.id,
    request.updated_at,
    request.roadmap_items,
    request.estimated_duration,
    request.developer_note,
    request.target_start_date,
    request.target_end_date,
  ]);

  const doneCount = draftRoadmap.filter((item) => item.done).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      setValidationErr("Tanggal mulai dan target selesai wajib dipilih.");
      return;
    }
    if (endDate < startDate) {
      setValidationErr("Target selesai tidak boleh lebih awal dari tanggal mulai.");
      return;
    }
    setValidationErr(null);
    const computedDuration = estDuration.trim() || formatDurationFromDates(startDate, endDate);
    await onConfirmEstimate(request.id, {
      target_start_date: startDate,
      target_end_date: endDate,
      estimated_duration: computedDuration,
      developer_note: devNote.trim(),
      roadmap_items: normalizeItems(draftRoadmap),
      auto_plan: true,
    });
  };

  return (
    <li>
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded((prev) => !prev)}
        className="min-h-[44px] w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-muted/40 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-2 w-2 rounded-full bg-warning shrink-0" aria-hidden="true" />
          <div className="min-w-0 space-y-0.5">
            <div className="text-sm font-semibold text-foreground truncate">
              {request.title}
            </div>
            <div className="text-xs text-muted-foreground truncate">
              {clientName}
              {planName ? ` • ${planName}` : ""}
              {typeof daysRemaining === "number" && daysRemaining > 0
                ? ` • ${daysRemaining} hari`
                : ""}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2 py-0.5 rounded-full bg-secondary text-xs text-muted-foreground">
            {request.ui_style || "normal"}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 text-muted-foreground transition-transform",
              isExpanded && "rotate-180"
            )}
            aria-hidden="true"
          />
        </div>
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 pt-3 space-y-4 bg-surface-raised/40 border-t border-border/50">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="text-xs text-muted-foreground leading-relaxed flex-1 min-w-48">
              {request.description}
            </p>
            <Link
              href={`/workspace?request=${request.id}`}
              onClick={() => onOpenWorkspace?.(request)}
              className="text-xs font-medium text-foreground hover:underline shrink-0 cursor-pointer min-h-[44px] sm:min-h-0 inline-flex items-center"
            >
              Buka Workspace
            </Link>
          </div>

          <ProjectBriefMeta
            compact
            priority={request.priority}
            uiStyle={request.ui_style}
            uiStyleNote={request.ui_style_note}
            colorTheme={request.color_theme}
            secondaryColor={request.secondary_color}
            accentColor={request.accent_color}
          />

          <div className="space-y-2.5 border-t border-border/50 pt-3">
            <div className="text-xs font-semibold text-foreground">
              Request &amp; Milestone ({doneCount}/{draftRoadmap.length})
            </div>

            {draftRoadmap.length === 0 ? (
              <div className="p-3.5 rounded-xl border border-dashed border-border text-xs text-muted-foreground text-center">
                Belum ada request fitur di project ini.
              </div>
            ) : (
              <ol className="space-y-1.5">
                {draftRoadmap.map((item, idx) => {
                  const hasSchedule = Boolean(item.start_date && item.end_date);
                  const scheduleLabel = item.done
                    ? "Selesai"
                    : hasSchedule
                    ? `Terjadwal ${item.start_date!.slice(5)}-${item.end_date!.slice(5)}`
                    : "Belum Dijadwalkan";
                  return (
                  <li
                    key={item.id || `${item.title}-${idx}`}
                    className="p-2.5 rounded-xl border border-border/60 bg-surface space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-foreground truncate">
                          {idx + 1}. {item.title}
                        </span>
                        {item.kind && (
                          <span className="px-1.5 py-0.5 rounded bg-surface-raised border border-border text-xs text-muted-foreground shrink-0">
                            {item.kind}
                          </span>
                        )}
                      </div>

                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-xs font-medium shrink-0",
                          item.done
                            ? "bg-success-subtle text-success"
                            : hasSchedule
                            ? "bg-info-subtle text-info"
                            : "bg-warning-subtle text-warning"
                        )}
                      >
                        {scheduleLabel}
                      </span>
                    </div>

                    {item.description && (
                      <p className="text-xs text-muted-foreground">{item.description}</p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Input
                        aria-label={`Mulai fitur ${item.title}`}
                        type="date"
                        value={item.start_date || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftRoadmap((prev) =>
                            prev.map((m, i) => (i === idx ? { ...m, start_date: val } : m))
                          );
                        }}
                      />
                      <Input
                        aria-label={`Selesai fitur ${item.title}`}
                        type="date"
                        value={item.end_date || ""}
                        min={item.start_date || undefined}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftRoadmap((prev) =>
                            prev.map((m, i) => (i === idx ? { ...m, end_date: val } : m))
                          );
                        }}
                      />
                    </div>
                  </li>
                  );
                })}
              </ol>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 border-t border-border/50 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                Konfirmasi Perkiraan FDE
              </span>
              {startDate && endDate && endDate >= startDate && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {formatDurationFromDates(startDate, endDate)}
                </span>
              )}
            </div>

            {(validationErr || errorMessage) && (
              <p role="alert" className="text-xs text-destructive">
                {validationErr || errorMessage}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <label
                  htmlFor={`est-start-${request.id}`}
                  className="block text-xs font-medium text-foreground"
                >
                  Mulai Pengerjaan
                </label>
                <Input
                  id={`est-start-${request.id}`}
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    if (validationErr) setValidationErr(null);
                  }}
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor={`est-end-${request.id}`}
                  className="block text-xs font-medium text-foreground"
                >
                  Target Selesai
                </label>
                <Input
                  id={`est-end-${request.id}`}
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    if (validationErr) setValidationErr(null);
                  }}
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor={`est-note-${request.id}`}
                  className="block text-xs font-medium text-foreground"
                >
                  Catatan Scope FDE
                </label>
                <Input
                  id={`est-note-${request.id}`}
                  placeholder="Cakupan & prioritas pengerjaan..."
                  value={devNote}
                  onChange={(e) => setDevNote(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="submit"
                size="sm"
                isLoading={isConfirming}
                className="min-h-[44px] sm:min-h-8"
              >
                Approve Request
              </Button>
            </div>
          </form>
        </div>
      )}
    </li>
  );
}

export function StaffPendingRequestsList({
  items,
  totalCount,
  page = 1,
  perPage = 5,
  onPageChange,
  isLoading = false,
  confirmingRequestId = null,
  errorMessage,
  onConfirmEstimate,
  onOpenWorkspace,
}: StaffPendingRequestsListProps) {
  const resolvedTotal = totalCount ?? items.length;
  if (!isLoading && items.length === 0 && resolvedTotal === 0) {
    return null;
  }

  return (
    <section className="space-y-2" aria-labelledby="pending-requests-heading">
      <div className="flex items-center gap-2">
        <h2 id="pending-requests-heading" className="text-sm font-semibold text-foreground">
          Request Baru
        </h2>
        <span className="px-2 py-0.5 rounded-full bg-warning-subtle text-warning text-xs font-semibold tabular-nums">
          {resolvedTotal}
        </span>
      </div>

      {isLoading ? (
        <Skeleton className="h-16 w-full rounded-2xl" />
      ) : (
        <>
          <ul className="rounded-2xl border border-border bg-card divide-y divide-border/60 overflow-hidden">
            {items.map((entry) => (
              <ExpandablePendingRequestRow
                key={entry.request.id}
                entry={entry}
                isConfirming={confirmingRequestId === entry.request.id}
                errorMessage={errorMessage}
                onConfirmEstimate={onConfirmEstimate}
                onOpenWorkspace={onOpenWorkspace}
              />
            ))}
          </ul>
          {onPageChange && (
            <PaginationBar
              page={page}
              perPage={perPage}
              total={resolvedTotal}
              onPageChange={onPageChange}
              ariaLabel="Halaman Request Baru"
              itemLabel="request"
            />
          )}
        </>
      )}
    </section>
  );
}
