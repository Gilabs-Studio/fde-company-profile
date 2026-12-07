import * as React from "react";
import { cn } from "@/shared/lib/cn";
import type { TodaySlotSummary } from "@/shared/lib/slotCapacity";

export interface SlotUsageBadgeProps {
  summary: TodaySlotSummary;
  planName?: string;
  compact?: boolean;
  className?: string;
}

export function SlotUsageBadge({
  summary,
  planName,
  compact = false,
  className,
}: SlotUsageBadgeProps) {
  if (summary.limit <= 0) return null;

  const toneClass = summary.isOverLimit
    ? "bg-warning-subtle text-warning border-warning/30"
    : summary.isFull
    ? "bg-success-subtle text-success border-success/30"
    : summary.used > 0
    ? "bg-info-subtle text-info border-info/30"
    : "bg-secondary text-foreground border-border";

  const statusSuffix = summary.isOverLimit
    ? `(melebihi ${summary.used - summary.limit} slot)`
    : `(sisa ${summary.remaining} slot)`;

  const featureTooltip =
    summary.activeFeatures.length > 0
      ? `Aktif hari ini: ${summary.activeFeatures
          .map((f) => (f.projectTitle ? `${f.projectTitle} — ${f.featureTitle}` : f.featureTitle))
          .join(", ")}`
      : "Belum ada fitur yang dijadwalkan atau berjalan hari ini";

  return (
    <span
      title={featureTooltip}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border text-xs font-medium tabular-nums",
        compact ? "px-2 py-0.5" : "px-2.5 py-1",
        toneClass,
        className
      )}
    >
      <span>
        Slot hari ini: {summary.used}/{summary.limit}
      </span>
      <span className="font-normal opacity-90">{statusSuffix}</span>
      {planName && <span className="opacity-80">· {planName}</span>}
    </span>
  );
}
