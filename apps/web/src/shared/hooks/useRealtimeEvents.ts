"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";

interface RealtimeEnvelope {
  id: string;
  type: string;
  org_id?: string;
  payload?: {
    request_id?: string;
    org_id?: string;
    status?: string;
    title?: string;
    confirmed_at?: string | null;
    updated_at?: string;
    reordered?: boolean;
  };
  timestamp: string;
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

/**
 * Maintains a single SSE connection per tab for instant request, review, and asset updates
 * without any periodic polling.
 */
export function useRealtimeEvents({
  isStaff,
  enabled,
}: {
  isStaff: boolean;
  enabled: boolean;
}) {
  const queryClient = useQueryClient();

  React.useEffect(() => {
    if (!enabled || typeof EventSource === "undefined") {
      return;
    }

    const url = isStaff ? "/api/v1/staff/events/stream" : "/api/v1/events/stream";
    const es = new EventSource(url, { withCredentials: true });

    const handleEvent = (ev: MessageEvent) => {
      try {
        const parsed = JSON.parse(ev.data) as RealtimeEnvelope;
        if (!parsed?.type) return;

        if (parsed.type === "request.updated") {
          const p = parsed.payload;
          let patchedAny = false;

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
                patchedAny = true;
                return { ...old, data: nextData };
              }
            );
          }

          // Reconcile full fields (roadmap, counts, new requests) only on active queries
          void queryClient.invalidateQueries({
            queryKey: ["requests"],
            refetchType: patchedAny ? "active" : "active",
          });
          void queryClient.invalidateQueries({
            queryKey: ["consultations"],
            refetchType: "active",
          });
          void queryClient.invalidateQueries({
            queryKey: ["change-requests"],
            refetchType: "active",
          });
        } else if (parsed.type === "asset.updated") {
          void queryClient.invalidateQueries({
            queryKey: ["assets"],
            refetchType: "active",
          });
        } else if (parsed.type === "maintenance.updated") {
          void queryClient.invalidateQueries({
            queryKey: ["maintenance"],
            refetchType: "active",
          });
          void queryClient.invalidateQueries({
            queryKey: ["notifications"],
            refetchType: "active",
          });
        } else if (parsed.type === "feedback.created" || parsed.type === "feedback.updated") {
          void queryClient.invalidateQueries({
            queryKey: ["feedback"],
            refetchType: "active",
          });
        } else if (parsed.type === "staff.updated") {
          void queryClient.invalidateQueries({
            queryKey: ["staff-team"],
            refetchType: "active",
          });
        } else if (parsed.type === "staff_activity.created") {
          void queryClient.invalidateQueries({
            queryKey: ["staff-activity"],
            refetchType: "active",
          });
        } else if (
          parsed.type === "notification.created" ||
          parsed.type === "workspace.message"
        ) {
          void queryClient.invalidateQueries({
            queryKey: ["notifications"],
            refetchType: "active",
          });
        }
      } catch {
        // Ignore malformed SSE frames
      }
    };

    const handlePageHide = () => {
      es.close();
    };

    es.addEventListener("event", handleEvent as EventListener);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      es.removeEventListener("event", handleEvent as EventListener);
      es.close();
    };
  }, [enabled, isStaff, queryClient]);
}
