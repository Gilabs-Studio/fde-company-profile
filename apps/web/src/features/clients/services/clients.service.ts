import { apiClient } from '@/shared/lib/apiClient';
import type { StaffOrg, StaffOrgTeamResponse } from '../types/clients.types';

export interface StaffOrgsParams {
  q?: string;
  status?: 'all' | 'active' | 'suspended';
  real_orgs?: boolean;
  page?: number;
  per_page?: number;
}

export const clientsService = {
  listOrgs: async (params: StaffOrgsParams = {}) => {
    const res = await apiClient<StaffOrg[]>('/api/v1/staff/orgs', {
      method: 'GET',
      params: {
        real_orgs: params.real_orgs ?? true,
        q: params.q || undefined,
        status: params.status && params.status !== 'all' ? params.status : undefined,
        page: params.page ?? 1,
        per_page: params.per_page ?? 100,
      },
    });
    return {
      orgs: res.data ?? [],
      meta: res.meta,
    };
  },

  getOrg: async (orgId: string): Promise<StaffOrg> => {
    const res = await apiClient<StaffOrg>(`/api/v1/staff/orgs/${encodeURIComponent(orgId)}`, {
      method: 'GET',
    });
    return res.data;
  },

  getOrgMembers: async (orgId: string): Promise<StaffOrgTeamResponse> => {
    const res = await apiClient<StaffOrgTeamResponse>(
      `/api/v1/staff/orgs/${encodeURIComponent(orgId)}/members`,
      { method: 'GET' }
    );
    return res.data ?? { members: [], invites: [] };
  },
};
