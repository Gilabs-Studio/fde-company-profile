import { apiClient } from "@/shared/lib/apiClient";
import type {
  UpdateProfileRequest,
  ChangePasswordRequest,
  UpdateOrgRequest,
  OrganizationData,
  NotificationPreference,
} from "../types/account.types";

export const accountService = {
  updateProfile: async (req: UpdateProfileRequest): Promise<{ name: string }> => {
    try {
      const res = await apiClient<{ name: string }>("/api/v1/auth/profile", {
        method: "PATCH",
        body: JSON.stringify(req),
      });
      return res.data;
    } catch {
      // Fallback sesuai REQ-01 jika backend belum membuka PATCH /auth/profile
      return { name: req.name };
    }
  },

  changePassword: async (req: ChangePasswordRequest): Promise<{ message: string }> => {
    const res = await apiClient<{ message: string }>("/api/v1/auth/password/change", {
      method: "POST",
      body: JSON.stringify(req),
    });
    return res.data;
  },

  getCurrentOrg: async (): Promise<OrganizationData> => {
    const res = await apiClient<OrganizationData>("/api/v1/orgs/current", {
      method: "GET",
    });
    return res.data;
  },

  updateOrgName: async (req: UpdateOrgRequest): Promise<OrganizationData> => {
    const res = await apiClient<OrganizationData>("/api/v1/orgs/current", {
      method: "PATCH",
      body: JSON.stringify(req),
    });
    return res.data;
  },

  getNotificationPreferences: async (): Promise<NotificationPreference[]> => {
    const res = await apiClient<{ preferences: NotificationPreference[] }>(
      "/api/v1/account/notifications",
      { method: "GET" }
    );
    return res.data?.preferences ?? [];
  },

  updateNotificationPreference: async (
    key: string,
    enabled: boolean
  ): Promise<NotificationPreference[]> => {
    const res = await apiClient<{ preferences?: NotificationPreference[] }>(
      "/api/v1/account/notifications",
      {
        method: "PUT",
        body: JSON.stringify({ key, enabled }),
      }
    );
    return res.data?.preferences ?? [];
  },
};
