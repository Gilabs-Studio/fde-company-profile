import { describe, expect, it } from "vitest";
import { computeSubscriptionProgress } from "./subscriptionProgress";

const DAY = 24 * 60 * 60 * 1000;
const start = Date.parse("2026-01-01T00:00:00Z");
const end = start + 30 * DAY;
const base = {
  status: "active",
  periodStart: new Date(start).toISOString(),
  periodEnd: new Date(end).toISOString(),
};

describe("computeSubscriptionProgress", () => {
  it("returns 5 segments at period start", () => {
    const r = computeSubscriptionProgress({ ...base, nowMs: start });
    expect(r.segments).toBe(5);
    expect(r.timeLabel).toBe("30 hari");
    expect(r.tone).toBe("normal");
  });

  it("maps remaining time to 4, 3, 2 and 1 segments", () => {
    expect(computeSubscriptionProgress({ ...base, nowMs: start + 10 * DAY }).segments).toBe(4);
    expect(computeSubscriptionProgress({ ...base, nowMs: start + 15 * DAY }).segments).toBe(3);
    const two = computeSubscriptionProgress({ ...base, nowMs: start + 20 * DAY });
    expect(two.segments).toBe(2);
    expect(two.tone).toBe("warning");
    const one = computeSubscriptionProgress({ ...base, nowMs: start + 28 * DAY });
    expect(one.segments).toBe(1);
    expect(one.tone).toBe("danger");
  });

  it("returns empty bar for expired, pending and none", () => {
    const expired = computeSubscriptionProgress({ ...base, nowMs: end + DAY });
    expect(expired.segments).toBe(0);
    expect(expired.timeLabel).toBe("Habis");
    expect(computeSubscriptionProgress({ ...base, status: "pending", nowMs: start }).timeLabel).toBe("Menunggu");
    expect(computeSubscriptionProgress({ status: "none" }).segments).toBe(0);
  });
});
