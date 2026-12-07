export interface SlotFeatureInput {
  id?: string;
  title: string;
  status?: string;
  done?: boolean;
  start_date?: string;
  end_date?: string;
}

export interface SlotProjectInput {
  id: string;
  title?: string;
  status?: string;
  roadmap_items?: SlotFeatureInput[];
}

export interface SlotActiveFeatureRef {
  projectId: string;
  projectTitle: string;
  featureId: string;
  featureTitle: string;
}

export interface DailySlotEntry {
  date: string;
  used: number;
  limit: number;
  remaining: number;
  isFull: boolean;
  isOverLimit: boolean;
  features: SlotActiveFeatureRef[];
}

export interface TodaySlotSummary {
  used: number;
  limit: number;
  remaining: number;
  isFull: boolean;
  isOverLimit: boolean;
  activeFeatures: SlotActiveFeatureRef[];
}

function isValidISODate(iso?: string): iso is string {
  return Boolean(iso && /^\d{4}-\d{2}-\d{2}$/.test(iso));
}

function normalizeEffectiveEnd(startDate: string, endDate?: string): string {
  if (isValidISODate(endDate) && endDate >= startDate) {
    return endDate;
  }
  return startDate;
}

function isFeatureActiveForSlot(item: SlotFeatureInput): boolean {
  return !item.done && item.status !== "done" && item.status !== "cancelled";
}

export function getJakartaTodayISO(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function computeDailySlotUsage(
  projects: SlotProjectInput[],
  dates: string[],
  slotLimit: number
): Record<string, DailySlotEntry> {
  const limit = Math.max(0, slotLimit || 0);
  const result: Record<string, DailySlotEntry> = {};

  for (const dayISO of dates) {
    const seen = new Set<string>();
    const features: SlotActiveFeatureRef[] = [];

    for (const proj of projects) {
      if (proj.status === "cancelled") continue;
      for (const item of proj.roadmap_items ?? []) {
        if (!isFeatureActiveForSlot(item)) continue;
        if (!isValidISODate(item.start_date)) continue;

        const effectiveEnd = normalizeEffectiveEnd(item.start_date, item.end_date);
        if (dayISO < item.start_date || dayISO > effectiveEnd) continue;

        const dedupKey = `${proj.id}:${item.id || item.title}`;
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);

        features.push({
          projectId: proj.id,
          projectTitle: proj.title || "",
          featureId: item.id || item.title,
          featureTitle: item.title,
        });
      }
    }

    const used = features.length;
    result[dayISO] = {
      date: dayISO,
      used,
      limit,
      remaining: Math.max(0, limit - used),
      isFull: limit > 0 && used === limit,
      isOverLimit: limit > 0 && used > limit,
      features,
    };
  }

  return result;
}

export function computeTodaySlotSummary(
  projects: SlotProjectInput[],
  slotLimit: number,
  todayISO?: string
): TodaySlotSummary {
  const limit = Math.max(0, slotLimit || 0);
  const today = isValidISODate(todayISO) ? todayISO : getJakartaTodayISO();
  const seen = new Set<string>();
  const activeFeatures: SlotActiveFeatureRef[] = [];

  for (const proj of projects) {
    if (proj.status === "cancelled") continue;
    for (const item of proj.roadmap_items ?? []) {
      if (!isFeatureActiveForSlot(item)) continue;

      const isInProgress = item.status === "in_progress";
      let isScheduledToday = false;
      if (isValidISODate(item.start_date)) {
        const effectiveEnd = normalizeEffectiveEnd(item.start_date, item.end_date);
        isScheduledToday = today >= item.start_date && today <= effectiveEnd;
      }

      if (!isInProgress && !isScheduledToday) continue;

      const dedupKey = `${proj.id}:${item.id || item.title}`;
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);

      activeFeatures.push({
        projectId: proj.id,
        projectTitle: proj.title || "",
        featureId: item.id || item.title,
        featureTitle: item.title,
      });
    }
  }

  const used = activeFeatures.length;
  return {
    used,
    limit,
    remaining: Math.max(0, limit - used),
    isFull: limit > 0 && used === limit,
    isOverLimit: limit > 0 && used > limit,
    activeFeatures,
  };
}
