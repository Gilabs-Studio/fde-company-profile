import { apiClient, type ApiMeta } from "@/shared/lib/apiClient";
import type {
  CreateStaffMemberPayload,
  ResetStaffPasswordPayload,
  StaffMember,
  StaffTeamListParams,
  StaffTeamListResponse,
  UpdateStaffMemberPayload,
} from "../types/staffTeam.types";

export const staffTeamService = {
  async list(
    params: StaffTeamListParams = {}
  ): Promise<{ data: StaffTeamListResponse; meta?: ApiMeta }> {
    return apiClient<StaffTeamListResponse>("/api/v1/staff/team", {
      params: {
        role: params.role || "all",
        status: params.status || "all",
        q: params.q || undefined,
        page: params.page ?? 1,
        per_page: params.per_page ?? 20,
      },
    });
  },

  async create(payload: CreateStaffMemberPayload): Promise<StaffMember> {
    const res = await apiClient<StaffMember>("/api/v1/staff/team", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async update(id: string, payload: UpdateStaffMemberPayload): Promise<StaffMember> {
    const res = await apiClient<StaffMember>(`/api/v1/staff/team/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async resetPassword(
    id: string,
    payload: ResetStaffPasswordPayload
  ): Promise<{ message: string }> {
    const res = await apiClient<{ message: string }>(
      `/api/v1/staff/team/${id}/reset-password`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async revokeSessions(id: string): Promise<{ revoked_count: number; message: string }> {
    const res = await apiClient<{ revoked_count: number; message: string }>(
      `/api/v1/staff/team/${id}/revoke-sessions`,
      {
        method: "POST",
      }
    );
    return res.data;
  },

  async remove(id: string): Promise<{ message: string }> {
    const res = await apiClient<{ message: string }>(`/api/v1/staff/team/${id}`, {
      method: "DELETE",
    });
    return res.data;
  },
};
