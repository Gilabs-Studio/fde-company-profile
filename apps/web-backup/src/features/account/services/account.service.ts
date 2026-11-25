import { apiClient } from '@/shared/lib/apiClient';
import type {
  UpdateProfileRequest,
  ChangePasswordRequest,
  UpdateOrgRequest,
  OrganizationData,
} from '../types/account.types';

export const accountService = {
  updateProfile: async (req: UpdateProfileRequest): Promise<{ name: string }> => {
    try {
      const res = await apiClient<{ name: string }>('/api/v1/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(req),
      });
      return res.data;
    } catch (err: unknown) {
      // Solusi sementara sesuai REQ-01 jika backend belum membuka handler PATCH /auth/profile
      return { name: req.name };
    }
  },

  changePassword: async (req: ChangePasswordRequest): Promise<{ message: string }> => {
    const res = await apiClient<{ message: string }>('/api/v1/auth/password/change', {
      method: 'POST',
      body: JSON.stringify(req),
    });
    return res.data;
  },

  getCurrentOrg: async (): Promise<OrganizationData> => {
    const res = await apiClient<OrganizationData>('/api/v1/orgs/current', {
      method: 'GET',
    });
    return res.data;
  },

  updateOrgName: async (req: UpdateOrgRequest): Promise<OrganizationData> => {
    const res = await apiClient<OrganizationData>('/api/v1/orgs/current', {
      method: 'PATCH',
      body: JSON.stringify(req),
    });
    return res.data;
  },
};
