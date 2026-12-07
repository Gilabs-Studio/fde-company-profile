import * as React from "react";
import { Calendar, ChevronLeft, ChevronRight, GripHorizontal } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import {
  computeDailySlotUsage,
  computeTodaySlotSummary,
  type SlotProjectInput,
} from "@/shared/lib/slotCapacity";
import { SlotUsageBadge } from "@/shared/ui";
import type { WorkspaceRoadmapItem } from "../types/workspace.types";

export interface FeatureGanttMiniProps {
  items: WorkspaceRoadmapItem[];
  projectStartDate?: string;
  projectEndDate?: string;
  canEdit: boolean;
  isSaving?: boolean;
  slotLimit?: number;
  planName?: string;
  currentProjectId?: string;
  currentProjectTitle?: string;
  otherProjects?: SlotProjectInput[];
  onUpdateItems: (items: WorkspaceRoadmapItem[]) => Promise<unknown> | void;
}

const KIND_LABELS: Record<string, string> = {
  feature: "Fitur",
  improvement: "Peningkatan",
  integration: "Integrasi",
  bug: "Bug",
  question: "Konsultasi",
};

function parseISO(iso?: string): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function toISO(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysISO(iso: string, delta: number): string {
  const d = parseISO(iso);
  if (!d) return iso;
  d.setUTCDate(d.getUTCDate() + delta);
  return toISO(d);
}

function diffDays(aISO: string, bISO: string): number {
  const a = parseISO(aISO);
  const b = parseISO(bISO);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

function getTodayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

interface DragState {
  index: number;
  mode: "move" | "resize-end";
  startX: number;
  origStart: string;
  origEnd: string;
  previewDelta: number;
  colWidthPx: number;
}

export function FeatureGanttMini({
  items,
  projectStartDate,
  projectEndDate,
  canEdit,
  isSaving = false,
  slotLimit = 0,
  planName,
  currentProjectId = "current-project",
  currentProjectTitle = "",
  otherProjects = [],
  onUpdateItems,
}: FeatureGanttMiniProps) {
  const todayISO = React.useMemo(() => getTodayISO(), []);
  const initialStart = React.useMemo(() => {
    const dated = items.find((it) => parseISO(it.start_date));
    if (dated?.start_date) return addDaysISO(dated.start_date, -1);
    if (projectStartDate && parseISO(projectStartDate)) return addDaysISO(projectStartDate, -1);
    return addDaysISO(todayISO, -2);
  }, [items, projectStartDate, todayISO]);

  const [windowStart, setWindowStart] = React.useState<string>(initialStart);
  const [dragState, setDragState] = React.useState<DragState | null>(null);
  const tableRef = React.useRef<HTMLTableElement>(null);

  React.useEffect(() => {
    setWindowStart(initialStart);
  }, [initialStart]);

  React.useEffect(() => {
    if (!dragState) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDragState(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dragState]);

  const DAYS_COUNT = 14;
  const days = React.useMemo(
    () => Array.from({ length: DAYS_COUNT }, (_, idx) => addDaysISO(windowStart, idx)),
    [windowStart]
  );
  const windowEnd = days[days.length - 1];

  const getEffectiveRange = (item: WorkspaceRoadmapItem, idx: number) => {
    const baseStart = item.start_date || "";
    const baseEnd = item.end_date || item.start_date || "";

    if (!baseStart || !baseEnd) return null;

    if (dragState && dragState.index === idx) {
      if (dragState.mode === "move") {
        return {
          start: addDaysISO(dragState.origStart, dragState.previewDelta),
          end: addDaysISO(dragState.origEnd, dragState.previewDelta),
        };
      }
      const nextEnd = addDaysISO(dragState.origEnd, dragState.previewDelta);
      return {
        start: dragState.origStart,
        end: nextEnd >= dragState.origStart ? nextEnd : dragState.origStart,
      };
    }

    return { start: baseStart, end: baseEnd >= baseStart ? baseEnd : baseStart };
  };

  const commitItemDates = (index: number, nextStart: string, nextEnd: string) => {
    const normalizedEnd = nextEnd >= nextStart ? nextEnd : nextStart;
    const updated = items.map((item, idx) =>
      idx === index
        ? { ...item, start_date: nextStart, end_date: normalizedEnd }
        : item
    );
    void onUpdateItems(updated);
  };

  const measureDayColWidth = (): number => {
    const th = tableRef.current?.querySelector<HTMLElement>("thead th[data-day-col]");
    return th ? Math.max(th.getBoundingClientRect().width, 28) : 36;
  };

  const startPointerDrag = (
    e: React.PointerEvent<HTMLElement>,
    index: number,
    mode: "move" | "resize-end",
    origStart: string,
    origEnd: string
  ) => {
    if (!canEdit || isSaving) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      index,
      mode,
      startX: e.clientX,
      origStart,
      origEnd,
      previewDelta: 0,
      colWidthPx: measureDayColWidth(),
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragState) return;
    const delta = Math.round((e.clientX - dragState.startX) / dragState.colWidthPx);
    if (delta !== dragState.previewDelta) {
      setDragState((prev) => (prev ? { ...prev, previewDelta: delta } : null));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragState) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const { index, mode, origStart, origEnd, previewDelta } = dragState;
    setDragState(null);
    if (previewDelta === 0) return;

    if (mode === "move") {
      commitItemDates(
        index,
        addDaysISO(origStart, previewDelta),
        addDaysISO(origEnd, previewDelta)
      );
    } else {
      const candidateEnd = addDaysISO(origEnd, previewDelta);
      commitItemDates(index, origStart, candidateEnd >= origStart ? candidateEnd : origStart);
    }
  };

  const indexedItems = React.useMemo(
    () => items.map((item, idx) => ({ item, idx })),
    [items]
  );
  const scheduledEntries = React.useMemo(
    () => indexedItems.filter(({ item }) => Boolean(parseISO(item.start_date))),
    [indexedItems]
  );
  const unscheduledEntries = React.useMemo(
    () => indexedItems.filter(({ item }) => !parseISO(item.start_date)),
    [indexedItems]
  );

  const effectiveCurrentItems = items.map((item, idx) => {
    const range = getEffectiveRange(item, idx);
    if (!range) return item;
    return {
      ...item,
      start_date: range.start,
      end_date: range.end,
    };
  });

  const combinedSlotProjects: SlotProjectInput[] = [
    ...otherProjects.filter((p) => p.id !== currentProjectId),
    {
      id: currentProjectId,
      title: currentProjectTitle,
      status: "active",
      roadmap_items: effectiveCurrentItems,
    },
  ];

  const hasSlotLimit = slotLimit > 0;
  const dailySlots = hasSlotLimit
    ? computeDailySlotUsage(combinedSlotProjects, days, slotLimit)
    : {};
  const todaySlotSummary = hasSlotLimit
    ? computeTodaySlotSummary(combinedSlotProjects, slotLimit, todayISO)
    : null;

  if (items.length === 0) {
    return (
      <div className="space-y-2.5">
        {todaySlotSummary && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-raised/60 px-3 py-2 text-xs">
            <SlotUsageBadge summary={todaySlotSummary} planName={planName} />
            <span className="text-text-muted">
              Info kapasitas fleksibel lintas semua project klien (tidak memblokir penjadwalan).
            </span>
          </div>
        )}
        <div className="rounded-lg border border-dashed border-border p-4 text-xs text-text-muted text-center">
          Tambahkan fitur pada project ini untuk menata timeline Gantt per fitur.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {todaySlotSummary && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-raised/60 px-3 py-2 text-xs">
          <SlotUsageBadge summary={todaySlotSummary} planName={planName} />
          <span className="text-text-muted">
            Info kapasitas fleksibel lintas semua project klien (tidak memblokir penjadwalan).
          </span>
        </div>
      )}

      {scheduledEntries.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-text-muted">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {canEdit
                ? "Seret balok fitur atau ujung kanannya untuk geser tanggal. Tekan Esc untuk batal."
                : "Timeline masing-masing fitur yang sudah dijadwalkan."}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setWindowStart((s) => addDaysISO(s, -7))}
              aria-label="Mundur 7 hari"
              className="p-1.5 rounded border border-border bg-surface hover:bg-surface-raised cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setWindowStart(addDaysISO(todayISO, -2))}
              className="px-2.5 py-1 rounded border border-border bg-surface hover:bg-surface-raised text-xs cursor-pointer"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => setWindowStart((s) => addDaysISO(s, 7))}
              aria-label="Maju 7 hari"
              className="p-1.5 rounded border border-border bg-surface hover:bg-surface-raised cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {scheduledEntries.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-4 text-xs text-text-muted text-center">
          Belum ada fitur yang dijadwalkan pada timeline.
        </div>
      ) : (
      <div
        tabIndex={0}
        role="region"
        aria-label="Timeline Gantt per fitur"
        className="overflow-x-auto rounded-lg border border-border bg-surface"
      >
        <table ref={tableRef} className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-surface-raised/60 border-b border-border text-text-muted">
              <th scope="col" className="text-left font-medium px-3 py-2 min-w-44 border-r border-border">
                Fitur
              </th>
              {days.map((dayISO) => {
                const isToday = dayISO === todayISO;
                return (
                  <th
                    key={dayISO}
                    scope="col"
                    data-day-col="true"
                    className={cn(
                      "px-1 py-2 text-center font-normal tabular-nums min-w-9 border-r border-border/40",
                      isToday && "border-l-2 border-l-info text-info font-semibold"
                    )}
                  >
                    {dayISO.slice(8)}
                    <span className="block text-xs opacity-70">{dayISO.slice(5, 7)}</span>
                  </th>
                );
              })}
            </tr>
            {hasSlotLimit && (
              <tr className="bg-surface-sunken/60 border-b border-border text-xs">
                <th
                  scope="row"
                  className="text-left font-medium px-3 py-1.5 border-r border-border text-text-muted"
                >
                  Slot / hari
                </th>
                {days.map((dayISO) => {
                  const entry = dailySlots[dayISO];
                  const isToday = dayISO === todayISO;
                  const used = entry?.used ?? 0;
                  const limit = entry?.limit ?? slotLimit;
                  const toneClass = entry?.isOverLimit
                    ? "bg-warning-subtle text-warning font-semibold"
                    : entry?.isFull
                    ? "bg-success-subtle/70 text-success font-semibold"
                    : used > 0
                    ? "bg-info-subtle/50 text-info font-medium"
                    : "text-text-muted";
                  const tooltip =
                    entry && entry.features.length > 0
                      ? `${dayISO}: ${used}/${limit} slot (${entry.features
                          .map((f) =>
                            f.projectTitle ? `${f.projectTitle}: ${f.featureTitle}` : f.featureTitle
                          )
                          .join(", ")})`
                      : `${dayISO}: 0/${limit} slot terpakai`;

                  return (
                    <td
                      key={`slot-${dayISO}`}
                      title={tooltip}
                      aria-label={tooltip}
                      className={cn(
                        "px-1 py-1.5 text-center tabular-nums border-r border-border/40",
                        isToday && "border-l-2 border-l-info",
                        toneClass
                      )}
                    >
                      {used}/{limit}
                    </td>
                  );
                })}
              </tr>
            )}
          </thead>

          <tbody>
            {scheduledEntries.map(({ item, idx }) => {
              const range = getEffectiveRange(item, idx);
              const visibleStartIdx = range
                ? Math.max(0, diffDays(windowStart, range.start))
                : -1;
              const visibleEndIdx = range
                ? Math.min(DAYS_COUNT - 1, diffDays(windowStart, range.end))
                : -1;
              const hasVisibleBar =
                range !== null && visibleStartIdx <= DAYS_COUNT - 1 && visibleEndIdx >= 0;

              return (
                <tr key={item.id || `${item.title}-${idx}`} className="border-b border-border/50 last:border-b-0">
                  <th
                    scope="row"
                    className="text-left font-normal px-3 py-2 border-r border-border align-middle bg-surface"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className={cn("font-medium text-text truncate", item.done && "line-through opacity-60")}>
                          {idx + 1}. {item.title}
                        </p>
                        <div className="flex items-center gap-1.5 text-xs text-text-muted mt-0.5">
                          <span>{KIND_LABELS[item.kind || "feature"] || "Fitur"}</span>
                          {range && (
                            <span className="tabular-nums">
                              • {range.start.slice(5)}-{range.end.slice(5)}
                            </span>
                          )}
                        </div>
                      </div>

                      {canEdit && range && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={isSaving}
                            aria-label={`Geser mundur 1 hari ${item.title}`}
                            onClick={() =>
                              commitItemDates(
                                idx,
                                addDaysISO(range.start, -1),
                                addDaysISO(range.end, -1)
                              )
                            }
                            className="px-1.5 py-0.5 rounded border border-border text-xs text-text-muted hover:text-text cursor-pointer"
                          >
                            -1h
                          </button>
                          <button
                            type="button"
                            disabled={isSaving}
                            aria-label={`Geser maju 1 hari ${item.title}`}
                            onClick={() =>
                              commitItemDates(
                                idx,
                                addDaysISO(range.start, 1),
                                addDaysISO(range.end, 1)
                              )
                            }
                            className="px-1.5 py-0.5 rounded border border-border text-xs text-text-muted hover:text-text cursor-pointer"
                          >
                            +1h
                          </button>
                        </div>
                      )}
                    </div>
                  </th>

                  {!hasVisibleBar ? (
                    days.map((dayISO) => (
                      <td
                        key={dayISO}
                        className={cn(
                          "border-r border-border/30 text-center text-xs text-text-muted",
                          dayISO === todayISO && "border-l-2 border-l-info"
                        )}
                      />
                    ))
                  ) : (
                    <>
                      {Array.from({ length: visibleStartIdx }, (_, i) => (
                        <td
                          key={`pre-${i}`}
                          className={cn(
                            "border-r border-border/30",
                            days[i] === todayISO && "border-l-2 border-l-info"
                          )}
                        />
                      ))}
                      <td
                        colSpan={Math.max(1, visibleEndIdx - visibleStartIdx + 1)}
                        className="px-1 py-1.5 border-r border-border/30 align-middle"
                      >
                        <div
                          onPointerDown={(e) =>
                            range &&
                            startPointerDrag(e, idx, "move", range.start, range.end)
                          }
                          onPointerMove={handlePointerMove}
                          onPointerUp={handlePointerUp}
                          className={cn(
                            "relative flex items-center justify-between gap-1 rounded-md px-2 py-1 text-xs font-medium select-none",
                            canEdit && "cursor-grab active:cursor-grabbing drag-handle-touch",
                            item.done
                              ? "bg-success-subtle text-success border border-success/30"
                              : "bg-primary/15 text-text border border-primary/30"
                          )}
                        >
                          <span className="inline-flex items-center gap-1 truncate">
                            {canEdit && <GripHorizontal className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />}
                            <span className="truncate">{item.title}</span>
                          </span>
                          {canEdit && (
                            <span
                              role="separator"
                              aria-label={`Ubah durasi ${item.title}`}
                              onPointerDown={(e) =>
                                range &&
                                startPointerDrag(e, idx, "resize-end", range.start, range.end)
                              }
                              onPointerMove={handlePointerMove}
                              onPointerUp={handlePointerUp}
                              className="w-2.5 h-4 shrink-0 cursor-ew-resize drag-handle-touch rounded-sm bg-primary/40 hover:bg-primary"
                            />
                          )}
                        </div>
                      </td>
                      {Array.from(
                        { length: Math.max(0, DAYS_COUNT - 1 - visibleEndIdx) },
                        (_, i) => {
                          const dayIdx = visibleEndIdx + 1 + i;
                          return (
                            <td
                              key={`post-${i}`}
                              className={cn(
                                "border-r border-border/30",
                                days[dayIdx] === todayISO && "border-l-2 border-l-info"
                              )}
                            />
                          );
                        }
                      )}
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}

      {canEdit && unscheduledEntries.length > 0 && (
        <div className="rounded-lg border border-dashed border-border bg-surface-raised/50 p-3 space-y-2 text-xs">
          <div className="font-medium text-text-muted">
            Belum Dijadwalkan ({unscheduledEntries.length})
          </div>
          <ul className="space-y-1.5">
            {unscheduledEntries.map(({ item, idx }) => (
              <li
                key={item.id || `${item.title}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-surface px-2.5 py-1.5"
              >
                <div className="min-w-0">
                  <span className={cn("font-medium text-text truncate block", item.done && "line-through opacity-60")}>
                    {idx + 1}. {item.title}
                  </span>
                  <span className="text-text-muted">
                    {KIND_LABELS[item.kind || "feature"] || "Fitur"}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() =>
                    commitItemDates(
                      idx,
                      projectStartDate || todayISO,
                      addDaysISO(projectStartDate || todayISO, 2)
                    )
                  }
                  className="px-2 py-1 rounded border border-primary/40 bg-primary/10 text-primary text-xs font-medium shrink-0 cursor-pointer"
                >
                  Jadwalkan
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
