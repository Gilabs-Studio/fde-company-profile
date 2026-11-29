import { apiClient, type ApiMeta } from "@/shared/lib/apiClient";
import { staffActivityListResponseSchema } from "../schemas/staffActivity.schema";
import type {
  StaffActivityListParams,
  StaffActivityListResponse,
} from "../types/staffActivity.types";

export const STAFF_ACTIVITY_KEY = ["staff-activity"] as const;

export const staffActivityService = {
  async list(
    params: StaffActivityListParams = {}
  ): Promise<{ data: StaffActivityListResponse; meta?: ApiMeta }> {
    return apiClient<StaffActivityListResponse>(
      "/api/v1/staff/activity-logs",
      {
        params: {
          period: params.period || "this_month",
          from: params.period === "custom" ? params.from || undefined : undefined,
          to: params.period === "custom" ? params.to || undefined : undefined,
          actor_id: params.actor_id || "all",
          module: params.module || "all",
          category: params.category || "all",
          q: params.q || undefined,
          page: params.page ?? 1,
          per_page: params.per_page ?? 25,
        },
      },
      staffActivityListResponseSchema
    );
  },

  buildExportCsvUrl(params: StaffActivityListParams = {}): string {
    const search = new URLSearchParams();
    search.set("period", params.period || "this_month");
    if (params.period === "custom") {
      if (params.from) search.set("from", params.from);
      if (params.to) search.set("to", params.to);
    }
    if (params.actor_id && params.actor_id !== "all") {
      search.set("actor_id", params.actor_id);
    }
    if (params.module && params.module !== "all") {
      search.set("module", params.module);
    }
    if (params.category && params.category !== "all") {
      search.set("category", params.category);
    }
    if (params.q && params.q.trim() !== "") {
      search.set("q", params.q.trim());
    }
    return `/api/v1/staff/activity-logs/export?${search.toString()}`;
  },
};
