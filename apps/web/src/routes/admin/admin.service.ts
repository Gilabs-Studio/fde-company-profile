import { apiClient, type ApiMeta } from '@/shared/lib/apiClient';
import type {
  StaffOrg,
  StaffAuditLog,
  StaffTeamMember,
  StaffInvite,
  CreateOrgDTO,
  UpdateOrgDTO,
  ListOrgsParams,
  ListAuditLogsParams,
} from './admin.types';

export const adminService = {
  async listOrgs(params: ListOrgsParams = {}): Promise<{ data: StaffOrg[]; meta?: ApiMeta }> {
    const queryParams: Record<string, string | number | undefined> = {
      q: params.q?.trim() || undefined,
      status: params.status && params.status !== 'all' ? params.status : undefined,
      page: params.page || 1,
      per_page: params.per_page || 20,
    };

    return apiClient<StaffOrg[]>('/api/v1/staff/orgs', { params: queryParams });
  },

  async getOrg(id: string): Promise<StaffOrg> {
    const res = await apiClient<StaffOrg>(`/api/v1/staff/orgs/${encodeURIComponent(id)}`);
    return res.data;
  },

  async createOrg(payload: CreateOrgDTO): Promise<StaffOrg> {
    const res = await apiClient<StaffOrg>('/api/v1/staff/orgs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async updateOrg(id: string, payload: UpdateOrgDTO): Promise<StaffOrg> {
    const res = await apiClient<StaffOrg>(`/api/v1/staff/orgs/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async inviteFirstOwner(orgId: string, email: string): Promise<StaffInvite> {
    const res = await apiClient<StaffInvite>(
      `/api/v1/staff/orgs/${encodeURIComponent(orgId)}/invites`,
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      }
    );
    return res.data;
  },

  async getOrgMembers(
    orgId: string
  ): Promise<{ members: StaffTeamMember[]; invites: StaffInvite[] }> {
    const res = await apiClient<{ members: StaffTeamMember[]; invites: StaffInvite[] }>(
      `/api/v1/staff/orgs/${encodeURIComponent(orgId)}/members`
    );
    return res.data;
  },

  async listAuditLogs(
    params: ListAuditLogsParams = {}
  ): Promise<{ data: StaffAuditLog[]; meta?: ApiMeta }> {
    const queryParams: Record<string, string | number | undefined> = {
      org_id: params.org_id?.trim() || undefined,
      action: params.action && params.action !== 'all' ? params.action : undefined,
      from: params.from || undefined,
      to: params.to || undefined,
      page: params.page || 1,
      per_page: params.per_page || 20,
    };

    return apiClient<StaffAuditLog[]>('/api/v1/staff/audit-logs', { params: queryParams });
  },

  async transitionRequest(id: string, status: string, reason?: string): Promise<unknown> {
    const res = await apiClient(`/api/v1/staff/requests/${encodeURIComponent(id)}/transition`, {
      method: 'POST',
      body: JSON.stringify({ status, reason }),
    });
    return res.data;
  },
};
