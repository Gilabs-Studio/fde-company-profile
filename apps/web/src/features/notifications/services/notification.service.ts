import { apiClient, type ApiMeta } from "@/shared/lib/apiClient";
import type {
  InAppNotification,
  NotificationListParams,
  NotificationSummary,
} from "../types/notification.types";

export const notificationService = {
  async list(
    params: NotificationListParams = {}
  ): Promise<{ data: InAppNotification[]; meta?: ApiMeta }> {
    return apiClient<InAppNotification[]>("/api/v1/notifications", {
      params: {
        status: params.status || "all",
        category: params.category && params.category !== "all" ? params.category : undefined,
        org_id: params.org_id && params.org_id !== "all" ? params.org_id : undefined,
        q: params.q?.trim() || undefined,
        page: params.page ?? 1,
        per_page: params.per_page ?? 20,
      },
    });
  },

  async getSummary(): Promise<NotificationSummary> {
    const res = await apiClient<NotificationSummary>("/api/v1/notifications/summary");
    return res.data;
  },

  async markRead(id: string): Promise<InAppNotification> {
    const res = await apiClient<InAppNotification>(`/api/v1/notifications/${id}/read`, {
      method: "POST",
    });
    return res.data;
  },

  async markAllRead(payload?: {
    category?: string;
    org_id?: string;
  }): Promise<{ updated: number }> {
    const res = await apiClient<{ updated: number }>("/api/v1/notifications/read-all", {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    });
    return res.data;
  },

  async markGroupRead(groupKey: string): Promise<{ updated: number }> {
    const res = await apiClient<{ updated: number }>("/api/v1/notifications/read-group", {
      method: "POST",
      body: JSON.stringify({ group_key: groupKey }),
    });
    return res.data;
  },
};
