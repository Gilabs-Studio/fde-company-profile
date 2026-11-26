export type ProgressTone = "normal" | "warning" | "danger" | "muted";

export interface SubscriptionProgressInput {
  status?: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  nowMs?: number;
}

export interface SubscriptionProgress {
  segments: number;
  daysRemaining: number;
  totalDays: number;
  timeLabel: string;
  tone: ProgressTone;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function computeSubscriptionProgress({
  status,
  periodStart,
  periodEnd,
  nowMs = Date.now(),
}: SubscriptionProgressInput): SubscriptionProgress {
  if (!status || status === "none") {
    return { segments: 0, daysRemaining: 0, totalDays: 30, timeLabel: "Belum aktif", tone: "muted" };
  }

  const startMs = periodStart ? Date.parse(periodStart) : NaN;
  const endMs = periodEnd ? Date.parse(periodEnd) : NaN;
  let totalMs = endMs - startMs;
  if (!Number.isFinite(totalMs) || totalMs <= 0) totalMs = 30 * DAY_MS;
  const totalDays = Math.max(1, Math.ceil(totalMs / DAY_MS));

  if (status === "pending") {
    return { segments: 0, daysRemaining: 0, totalDays, timeLabel: "Menunggu", tone: "warning" };
  }
  if (status !== "active") {
    return { segments: 0, daysRemaining: 0, totalDays, timeLabel: "Belum aktif", tone: "muted" };
  }
  if (!Number.isFinite(endMs) || endMs <= nowMs) {
    return { segments: 0, daysRemaining: 0, totalDays, timeLabel: "Habis", tone: "danger" };
  }

  const remMs = endMs - nowMs;
  const daysRemaining = Math.max(1, Math.ceil(remMs / DAY_MS));
  const ratio = Math.min(1, Math.max(0, remMs / totalMs));
  const segments = Math.min(5, Math.max(1, Math.ceil(ratio * 5)));
  const tone: ProgressTone = segments === 1 ? "danger" : segments === 2 ? "warning" : "normal";

  return { segments, daysRemaining, totalDays, timeLabel: `${daysRemaining} hari`, tone };
}
