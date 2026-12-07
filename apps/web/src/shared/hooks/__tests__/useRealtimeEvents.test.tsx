// @vitest-environment jsdom
import * as React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  useRealtimeEvents,
  useRealtimeConnectionStatus,
} from "../useRealtimeEvents";

vi.mock("@/shared/lib/notificationSound", () => ({
  playNotificationSound: vi.fn(),
  registerNotificationSoundUnlock: vi.fn(() => () => {}),
}));

class MockEventSource {
  static instances: MockEventSource[] = [];
  url: string;
  withCredentials: boolean;
  listeners = new Map<string, Set<EventListener>>();
  onerror: ((ev: Event) => void) | null = null;
  closed = false;

  constructor(url: string, init?: EventSourceInit) {
    this.url = url;
    this.withCredentials = Boolean(init?.withCredentials);
    MockEventSource.instances.push(this);
  }

  addEventListener(type: string, listener: EventListener) {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(listener);
  }

  removeEventListener(type: string, listener: EventListener) {
    this.listeners.get(type)?.delete(listener);
  }

  emit(type: string, data?: unknown) {
    const set = this.listeners.get(type);
    if (!set) return;
    const ev =
      data !== undefined
        ? new MessageEvent(type, { data: typeof data === "string" ? data : JSON.stringify(data) })
        : new Event(type);
    for (const listener of set) {
      listener(ev);
    }
  }

  triggerError() {
    this.onerror?.(new Event("error"));
  }

  close() {
    this.closed = true;
  }
}

function Harness({ isStaff, enabled = true }: { isStaff: boolean; enabled?: boolean }) {
  useRealtimeEvents({ isStaff, enabled, currentUserId: "user-1" });
  const status = useRealtimeConnectionStatus();
  return <span data-testid="sse-status">{status}</span>;
}

describe("useRealtimeEvents", () => {
  const OriginalEventSource = globalThis.EventSource;

  beforeEach(() => {
    vi.useFakeTimers();
    MockEventSource.instances = [];
    globalThis.EventSource = MockEventSource as unknown as typeof EventSource;
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    globalThis.EventSource = OriginalEventSource;
  });

  it("langsung menambal cache detail dan daftar konsultasi saat menerima event consultation.updated", () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    qc.setQueryData(["consultations", "detail", "client", "con-1"], {
      id: "con-1",
      org_id: "org-1",
      status: "submitted",
      discovery_answers: { business_name: "PT Sinar Jaya" },
      clarification_rounds: [],
    });
    qc.setQueryData(["consultations", "client", {}], {
      data: [
        {
          id: "con-1",
          org_id: "org-1",
          status: "submitted",
          clarification_rounds: [],
        },
      ],
    });

    render(
      <QueryClientProvider client={qc}>
        <Harness isStaff={false} />
      </QueryClientProvider>
    );

    expect(MockEventSource.instances).toHaveLength(1);
    const es = MockEventSource.instances[0];
    expect(es.url).toBe("/api/v1/events/stream");

    act(() => {
      es.emit("ready", { status: "connected" });
      es.emit("event", {
        id: "evt-1",
        type: "consultation.updated",
        org_id: "org-1",
        timestamp: "2026-12-07T05:00:00Z",
        payload: {
          consultation_id: "con-1",
          status: "needs_clarification",
          handled_by_name: "Dimas",
          clarification_rounds: [
            {
              round: 1,
              asked_by_name: "Dimas",
              asked_at: "2026-12-07T05:00:00Z",
              questions: [
                {
                  id: "q-1",
                  question: "Berapa jumlah cabang?",
                  reason: "Estimasi kapasitas",
                },
              ],
            },
          ],
        },
      });
    });

    const detail = qc.getQueryData<{
      status: string;
      handled_by_name?: string;
      discovery_answers?: { business_name?: string };
      clarification_rounds?: Array<{ round: number; questions: Array<{ question: string }> }>;
    }>(["consultations", "detail", "client", "con-1"]);

    expect(detail?.status).toBe("needs_clarification");
    expect(detail?.handled_by_name).toBe("Dimas");
    expect(detail?.discovery_answers?.business_name).toBe("PT Sinar Jaya");
    expect(detail?.clarification_rounds).toHaveLength(1);
    expect(detail?.clarification_rounds?.[0].questions[0].question).toBe("Berapa jumlah cabang?");

    const list = qc.getQueryData<{ data: Array<{ id: string; status: string }> }>([
      "consultations",
      "client",
      {},
    ]);
    expect(list?.data[0].status).toBe("needs_clarification");
  });

  it("memperbarui status koneksi SSE dan menginvalidasi query aktif saat tersambung ulang", () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries");

    render(
      <QueryClientProvider client={qc}>
        <Harness isStaff={true} />
      </QueryClientProvider>
    );

    expect(screen.getByTestId("sse-status").textContent).toBe("connecting");
    const firstEs = MockEventSource.instances[0];
    expect(firstEs.url).toBe("/api/v1/staff/events/stream");

    act(() => {
      firstEs.emit("ready", { status: "connected" });
    });
    expect(screen.getByTestId("sse-status").textContent).toBe("connected");
    expect(invalidateSpy).not.toHaveBeenCalled();

    act(() => {
      firstEs.triggerError();
    });
    expect(screen.getByTestId("sse-status").textContent).toBe("reconnecting");

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(MockEventSource.instances).toHaveLength(2);
    const secondEs = MockEventSource.instances[1];

    act(() => {
      secondEs.emit("ready", { status: "connected" });
      vi.advanceTimersByTime(300);
    });

    expect(screen.getByTestId("sse-status").textContent).toBe("connected");
    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: ["consultations"], refetchType: "active" })
    );
    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: ["requests"], refetchType: "active" })
    );
    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: ["notifications"], refetchType: "active" })
    );
  });
});
