import { apiClient, type ApiMeta } from '@/shared/lib/apiClient';
import type {
  Release,
  ReleaseScope,
  CreateReleaseDTO,
  UpdateReleaseDTO,
} from '../types/releases.types';

export const releasesService = {
  list: async (
    scope: ReleaseScope,
    page = 1,
    perPage = 20
  ): Promise<{ data: Release[]; meta?: ApiMeta }> => {
    const url =
      scope.scope === 'client'
        ? '/api/v1/releases'
        : `/api/v1/staff/orgs/${encodeURIComponent(scope.orgId)}/releases`;

    const res = await apiClient<Release[]>(url, {
      method: 'GET',
      params: { page, per_page: perPage },
    });

    return {
      data: res.data ?? [],
      meta: res.meta,
    };
  },

  get: async (scope: ReleaseScope, id: string): Promise<Release> => {
    const url =
      scope.scope === 'client'
        ? `/api/v1/releases/${encodeURIComponent(id)}`
        : `/api/v1/staff/releases/${encodeURIComponent(id)}`;

    const res = await apiClient<Release>(url, {
      method: 'GET',
    });

    return res.data;
  },

  create: async (orgId: string, payload: CreateReleaseDTO): Promise<Release> => {
    const res = await apiClient<Release>(
      `/api/v1/staff/orgs/${encodeURIComponent(orgId)}/releases`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  update: async (id: string, payload: UpdateReleaseDTO): Promise<Release> => {
    const res = await apiClient<Release>(
      `/api/v1/staff/releases/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  publish: async (id: string): Promise<Release> => {
    const res = await apiClient<Release>(
      `/api/v1/staff/releases/${encodeURIComponent(id)}/publish`,
      {
        method: 'POST',
      }
    );
    return res.data;
  },
};
