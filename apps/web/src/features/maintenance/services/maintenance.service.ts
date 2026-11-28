import { apiClient } from '@/shared/lib/apiClient';
import type {
  ActivateDeployPayload,
  ApproveDeployResult,
  ClientApp,
  ClientDeployRequest,
  ClientMaintenanceSummary,
  CreateDeployRequestPayload,
  CreateStaffAppPayload,
  CreateUpdateLogPayload,
  SaveServerPayload,
  ServerItem,
  StaffApp,
  StaffDeployRequest,
  StaffMaintenanceSummary,
  SubmitDeployQuotePayload,
  TierSpec,
  UpdateLog,
  UpdateStaffAppPayload,
} from '../types/maintenance.types';

export const maintenanceService = {
  getTiers: async (): Promise<TierSpec[]> => {
    const res = await apiClient<TierSpec[]>('/api/v1/maintenance/tiers');
    return res.data ?? [];
  },

  getClientSummary: async (): Promise<ClientMaintenanceSummary> => {
    const res = await apiClient<ClientMaintenanceSummary>('/api/v1/maintenance/summary');
    return (
      res.data ?? {
        active_apps_count: 0,
        quoted_requests_count: 0,
        pending_requests_count: 0,
      }
    );
  },

  listClientApps: async (page = 1, perPage = 20) => {
    const res = await apiClient<ClientApp[]>('/api/v1/maintenance/apps', {
      params: { page, per_page: perPage },
    });
    return { apps: res.data ?? [], meta: res.meta };
  },

  listClientDeployRequests: async (page = 1, perPage = 20) => {
    const res = await apiClient<ClientDeployRequest[]>('/api/v1/maintenance/deploy-requests', {
      params: { page, per_page: perPage },
    });
    return { requests: res.data ?? [], meta: res.meta };
  },

  createDeployRequest: async (payload: CreateDeployRequestPayload): Promise<ClientDeployRequest> => {
    const res = await apiClient<ClientDeployRequest>('/api/v1/maintenance/deploy-requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  approveDeployQuote: async (id: string): Promise<ApproveDeployResult> => {
    const res = await apiClient<ApproveDeployResult>(
      `/api/v1/maintenance/deploy-requests/${encodeURIComponent(id)}/approve`,
      { method: 'POST' }
    );
    return res.data;
  },

  cancelDeployRequest: async (id: string): Promise<ClientDeployRequest> => {
    const res = await apiClient<ClientDeployRequest>(
      `/api/v1/maintenance/deploy-requests/${encodeURIComponent(id)}/cancel`,
      { method: 'POST' }
    );
    return res.data;
  },

  getStaffSummary: async (): Promise<StaffMaintenanceSummary> => {
    const res = await apiClient<StaffMaintenanceSummary>('/api/v1/staff/maintenance/summary');
    return (
      res.data ?? {
        total_apps: 0,
        healthy_apps: 0,
        attention_apps: 0,
        pending_deploy_count: 0,
        total_servers: 0,
        healthy_servers: 0,
      }
    );
  },

  listStaffApps: async (params: {
    q?: string;
    org_id?: string;
    health?: string;
    expiring_days?: number;
    page?: number;
    per_page?: number;
  } = {}) => {
    const res = await apiClient<StaffApp[]>('/api/v1/staff/maintenance/apps', {
      params: {
        q: params.q || undefined,
        org_id: params.org_id || undefined,
        health: params.health && params.health !== 'all' ? params.health : undefined,
        expiring_days: params.expiring_days || undefined,
        page: params.page ?? 1,
        per_page: params.per_page ?? 20,
      },
    });
    return { apps: res.data ?? [], meta: res.meta };
  },

  createStaffApp: async (payload: CreateStaffAppPayload): Promise<StaffApp> => {
    const res = await apiClient<StaffApp>('/api/v1/staff/maintenance/apps', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  updateStaffApp: async (id: string, payload: UpdateStaffAppPayload): Promise<StaffApp> => {
    const res = await apiClient<StaffApp>(
      `/api/v1/staff/maintenance/apps/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  logAppUpdate: async (appId: string, payload: CreateUpdateLogPayload): Promise<UpdateLog> => {
    const res = await apiClient<UpdateLog>(
      `/api/v1/staff/maintenance/apps/${encodeURIComponent(appId)}/updates`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  listStaffDeployRequests: async (params: {
    status?: string;
    org_id?: string;
    page?: number;
    per_page?: number;
  } = {}) => {
    const res = await apiClient<StaffDeployRequest[]>('/api/v1/staff/maintenance/deploy-requests', {
      params: {
        status: params.status && params.status !== 'all' ? params.status : undefined,
        org_id: params.org_id || undefined,
        page: params.page ?? 1,
        per_page: params.per_page ?? 20,
      },
    });
    return { requests: res.data ?? [], meta: res.meta };
  },

  updateDeployReadiness: async (
    id: string,
    payload: {
      ready_backup?: boolean;
      ready_monitoring?: boolean;
      ready_security?: boolean;
      ready_docs?: boolean;
    }
  ): Promise<StaffDeployRequest> => {
    const res = await apiClient<StaffDeployRequest>(
      `/api/v1/staff/maintenance/deploy-requests/${encodeURIComponent(id)}/readiness`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  submitDeployQuote: async (
    id: string,
    payload: SubmitDeployQuotePayload
  ): Promise<StaffDeployRequest> => {
    const res = await apiClient<StaffDeployRequest>(
      `/api/v1/staff/maintenance/deploy-requests/${encodeURIComponent(id)}/quote`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  rejectDeployRequest: async (id: string, note: string): Promise<StaffDeployRequest> => {
    const res = await apiClient<StaffDeployRequest>(
      `/api/v1/staff/maintenance/deploy-requests/${encodeURIComponent(id)}/reject`,
      {
        method: 'POST',
        body: JSON.stringify({ note }),
      }
    );
    return res.data;
  },

  activateDeployRequest: async (
    id: string,
    payload: ActivateDeployPayload
  ): Promise<StaffApp> => {
    const res = await apiClient<StaffApp>(
      `/api/v1/staff/maintenance/deploy-requests/${encodeURIComponent(id)}/activate`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  listServers: async (): Promise<ServerItem[]> => {
    const res = await apiClient<ServerItem[]>('/api/v1/staff/maintenance/servers');
    return res.data ?? [];
  },

  createServer: async (payload: SaveServerPayload): Promise<ServerItem> => {
    const res = await apiClient<ServerItem>('/api/v1/staff/maintenance/servers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  updateServer: async (id: string, payload: Partial<SaveServerPayload>): Promise<ServerItem> => {
    const res = await apiClient<ServerItem>(
      `/api/v1/staff/maintenance/servers/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  deleteServer: async (id: string): Promise<void> => {
    await apiClient(`/api/v1/staff/maintenance/servers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
