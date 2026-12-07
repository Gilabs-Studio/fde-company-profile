"use client";

import * as React from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import {
  playNotificationSound,
  registerNotificationSoundUnlock,
} from "@/shared/lib/notificationSound";

export type RealtimeConnectionStatus = "connecting" | "connected" | "reconnecting";

let currentRealtimeStatus: RealtimeConnectionStatus = "connecting";
const realtimeStatusListeners = new Set<() => void>();

function setRealtimeConnectionStatus(next: RealtimeConnectionStatus) {
  if (currentRealtimeStatus === next) return;
  currentRealtimeStatus = next;
  for (const listener of realtimeStatusListeners) {
    listener();
  }
}

function subscribeRealtimeStatus(listener: () => void) {
  realtimeStatusListeners.add(listener);
  return () => {
    realtimeStatusListeners.delete(listener);
  };
}

function getRealtimeStatusSnapshot(): RealtimeConnectionStatus {
  return currentRealtimeStatus;
}

/**
 * Reads the shared root SSE connection status without opening an extra EventSource.
 */
export function useRealtimeConnectionStatus(): RealtimeConnectionStatus {
  return React.useSyncExternalStore(
    subscribeRealtimeStatus,
    getRealtimeStatusSnapshot,
    () => "connecting"
  );
}

interface RealtimeEnvelope {
  id: string;
  type: string;
  org_id?: string;
  payload?: {
    request_id?: string;
    consultation_id?: string;
    org_id?: string;
    status?: string;
    title?: string;
    confirmed_at?: string | null;
    updated_at?: string;
    handled_by_name?: string;
    clarification_rounds?: unknown[];
    brief_title?: string;
    brief_summary?: string;
    open_decisions?: string;
    acceptance_criteria?: string;
    preliminary_estimate?: string;
    proposed_roadmap?: unknown[];
    client_revision_note?: string;
    converted_request_id?: string | null;
    reordered?: boolean;
    exclude_user_id?: string;
    sender_id?: string;
    category?: string;
    group_key?: string;
  };
  timestamp: string;
}

interface CachedConsultationItem {
  id: string;
  status?: string;
  handled_by_name?: string;
  clarification_rounds?: unknown[];
  brief_title?: string;
  brief_summary?: string;
  open_decisions?: string;
  acceptance_criteria?: string;
  preliminary_estimate?: string;
  proposed_roadmap?: unknown[];
  client_revision_note?: string;
  converted_request_id?: string | null;
  updated_at?: string;
  [key: string]: unknown;
}

interface CachedConsultationsListPayload {
  data?: CachedConsultationItem[];
  meta?: unknown;
}

interface CachedRequestsPayload {
  data?: Array<{
    id: string;
    status?: string;
    title?: string;
    confirmed_at?: string | null;
    updated_at?: string;
    [key: string]: unknown;
  }>;
  meta?: unknown;
}

const MAX_SEEN_EVENT_IDS = 256;
const INVALIDATE_COALESCE_MS = 250;
const BASE_RECONNECT_MS = 1000;
const MAX_RECONNECT_MS = 30000;

/**
 * Maintains a single SSE connection per tab at the application root for instant
 * consultation, request, dashboard, billing, asset, and notification updates.
 *
 * Includes:
 * - Event ID deduplication (idempotent handling)
 * - Coalesced active-query invalidation (prevents invalidation storms / DB spikes)
 * - Exponential backoff + jitter reconnect (prevents retry storms)
 * - Visibility-aware reconnect pausing & clean unmount teardown (prevents leaks)
 * - Optional notification sound chime (skips self-triggered events)
 */
export function useRealtimeEvents({
  isStaff,
  enabled,
  currentUserId,
}: {
  isStaff: boolean;
  enabled: boolean;
  currentUserId?: string;
}) {
  const queryClient = useQueryClient();
  const currentUserIdRef = React.useRef(currentUserId);
  currentUserIdRef.current = currentUserId;

  React.useEffect(() => {
    if (!enabled || typeof EventSource === "undefined") {
      return;
    }

    const cleanupAudioUnlock = registerNotificationSoundUnlock();
    const url = isStaff ? "/api/v1/staff/events/stream" : "/api/v1/events/stream";

    let es: EventSource | null = null;
    let disposed = false;
    let hadConnected = false;
    let reconnectAttempt = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let flushTimer: ReturnType<typeof setTimeout> | null = null;

    // Bounded FIFO set for idempotent event deduplication
    const seenIds = new Set<string>();
    const seenOrder: string[] = [];

    // Coalesced query invalidation queue (deduplicates burst events)
    const pendingInvalidations = new Map<string, QueryKey>();

    const recordSeen = (id: string | undefined): boolean => {
      if (!id) return false;
      if (seenIds.has(id)) return true;
      seenIds.add(id);
      seenOrder.push(id);
      if (seenOrder.length > MAX_SEEN_EVENT_IDS) {
        const oldest = seenOrder.shift();
        if (oldest) seenIds.delete(oldest);
      }
      return false;
    };

    const flushInvalidations = () => {
      flushTimer = null;
      if (disposed || pendingInvalidations.size === 0) return;
      const keys = Array.from(pendingInvalidations.values());
      pendingInvalidations.clear();
      for (const queryKey of keys) {
        void queryClient.invalidateQueries({
          queryKey,
          refetchType: "active",
        });
      }
    };

    const scheduleInvalidate = (queryKey: QueryKey) => {
      const signature = JSON.stringify(queryKey);
      pendingInvalidations.set(signature, queryKey);
      if (!flushTimer) {
        flushTimer = setTimeout(flushInvalidations, INVALIDATE_COALESCE_MS);
      }
    };

    const handleEvent = (ev: MessageEvent) => {
      try {
        const parsed = JSON.parse(ev.data) as RealtimeEnvelope;
        if (!parsed?.type) return;
        if (recordSeen(parsed.id)) return;

        const p = parsed.payload;

        if (parsed.type === "consultation.updated") {
          if (p?.consultation_id) {
            const detailKey: QueryKey = [
              "consultations",
              "detail",
              isStaff ? "staff" : "client",
              p.consultation_id,
            ];
            const applyConsultationPatch = (
              item: CachedConsultationItem
            ): CachedConsultationItem => ({
              ...item,
              ...(p.status !== undefined ? { status: p.status } : {}),
              ...(p.handled_by_name !== undefined ? { handled_by_name: p.handled_by_name } : {}),
              ...(p.clarification_rounds !== undefined
                ? { clarification_rounds: p.clarification_rounds }
                : {}),
              ...(p.brief_title !== undefined ? { brief_title: p.brief_title } : {}),
              ...(p.brief_summary !== undefined ? { brief_summary: p.brief_summary } : {}),
              ...(p.open_decisions !== undefined ? { open_decisions: p.open_decisions } : {}),
              ...(p.acceptance_criteria !== undefined
                ? { acceptance_criteria: p.acceptance_criteria }
                : {}),
              ...(p.preliminary_estimate !== undefined
                ? { preliminary_estimate: p.preliminary_estimate }
                : {}),
              ...(p.proposed_roadmap !== undefined ? { proposed_roadmap: p.proposed_roadmap } : {}),
              ...(p.client_revision_note !== undefined
                ? { client_revision_note: p.client_revision_note }
                : {}),
              ...(p.converted_request_id !== undefined
                ? { converted_request_id: p.converted_request_id }
                : {}),
              ...(p.updated_at !== undefined ? { updated_at: p.updated_at } : {}),
            });

            queryClient.setQueryData<CachedConsultationItem | undefined>(detailKey, (old) =>
              old ? applyConsultationPatch(old) : old
            );
            queryClient.setQueriesData<CachedConsultationsListPayload>(
              { queryKey: ["consultations"] },
              (old) => {
                if (!old || !Array.isArray(old.data)) return old;
                let changed = false;
                const nextData = old.data.map((item) => {
                  if (item.id !== p.consultation_id) return item;
                  changed = true;
                  return applyConsultationPatch(item);
                });
                return changed ? { ...old, data: nextData } : old;
              }
            );
            scheduleInvalidate(detailKey);
          }
          scheduleInvalidate(["consultations"]);
        } else if (parsed.type === "request.updated") {
          if (p?.request_id && !p.reordered) {
            queryClient.setQueriesData<CachedRequestsPayload>(
              { queryKey: ["requests"] },
              (old) => {
                if (!old || !Array.isArray(old.data)) return old;
                let changed = false;
                const nextData = old.data.map((req) => {
                  if (req.id !== p.request_id) return req;
                  changed = true;
                  return {
                    ...req,
                    ...(p.status !== undefined ? { status: p.status } : {}),
                    ...(p.title !== undefined ? { title: p.title } : {}),
                    ...(p.confirmed_at !== undefined ? { confirmed_at: p.confirmed_at } : {}),
                    ...(p.updated_at !== undefined ? { updated_at: p.updated_at } : {}),
                  };
                });
                if (!changed) return old;
                return { ...old, data: nextData };
              }
            );
            scheduleInvalidate(["request", p.request_id]);
            scheduleInvalidate(["request-history", p.request_id]);
          }

          scheduleInvalidate(["requests"]);
          scheduleInvalidate(["change-requests"]);
          scheduleInvalidate(["capacity"]);
        } else if (parsed.type === "billing.updated") {
          scheduleInvalidate(["billing"]);
          scheduleInvalidate(["staff", "billing"]);
        } else if (parsed.type === "asset.updated") {
          scheduleInvalidate(["assets"]);
        } else if (parsed.type === "maintenance.updated") {
          scheduleInvalidate(["maintenance"]);
          scheduleInvalidate(["notifications"]);
        } else if (parsed.type === "feedback.created" || parsed.type === "feedback.updated") {
          scheduleInvalidate(["feedback"]);
        } else if (parsed.type === "staff.updated") {
          scheduleInvalidate(["staff-team"]);
        } else if (parsed.type === "staff_activity.created") {
          scheduleInvalidate(["staff-activity"]);
        } else if (parsed.type === "notification.created") {
          scheduleInvalidate(["notifications"]);
          const myId = currentUserIdRef.current;
          if (!myId || p?.exclude_user_id !== myId) {
            playNotificationSound();
          }
        } else if (parsed.type === "workspace.message") {
          scheduleInvalidate(["notifications"]);
          const myId = currentUserIdRef.current;
          if (!myId || p?.sender_id !== myId) {
            playNotificationSound();
          }
        }
      } catch {
        // Ignore malformed SSE frames
      }
    };

    const handleReady = () => {
      reconnectAttempt = 0;
      setRealtimeConnectionStatus("connected");
      if (hadConnected) {
        scheduleInvalidate(["consultations"]);
        scheduleInvalidate(["requests"]);
        scheduleInvalidate(["notifications"]);
      }
      hadConnected = true;
    };

    const closeStream = () => {
      if (!es) return;
      es.removeEventListener("event", handleEvent as EventListener);
      es.removeEventListener("ready", handleReady as EventListener);
      es.onerror = null;
      es.close();
      es = null;
    };

    const scheduleReconnect = () => {
      if (disposed || reconnectTimer) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        // Defer reconnect until tab returns to foreground
        return;
      }
      const expDelay = Math.min(MAX_RECONNECT_MS, BASE_RECONNECT_MS * 2 ** reconnectAttempt);
      const jitter = Math.floor(Math.random() * 500);
      reconnectAttempt = Math.min(reconnectAttempt + 1, 6);
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connect();
      }, expDelay + jitter);
    };

    const connect = () => {
      if (disposed || es) return;
      setRealtimeConnectionStatus(hadConnected ? "reconnecting" : "connecting");
      const source = new EventSource(url, { withCredentials: true });
      es = source;
      source.addEventListener("event", handleEvent as EventListener);
      source.addEventListener("ready", handleReady as EventListener);
      source.onerror = () => {
        setRealtimeConnectionStatus("reconnecting");
        // Close and use controlled exponential backoff + jitter instead of tight retry loops
        closeStream();
        scheduleReconnect();
      };
    };

    const handleVisibilityChange = () => {
      if (disposed) return;
      if (document.visibilityState === "visible" && !es) {
        if (reconnectTimer) {
          clearTimeout(reconnectTimer);
          reconnectTimer = null;
        }
        reconnectAttempt = 0;
        connect();
      }
    };

    const handlePageHide = () => {
      closeStream();
    };

    connect();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      disposed = true;
      cleanupAudioUnlock();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      pendingInvalidations.clear();
      closeStream();
      setRealtimeConnectionStatus("connecting");
    };
  }, [enabled, isStaff, queryClient]);
}
