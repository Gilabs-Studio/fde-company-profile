import { apiClient, type ApiMeta } from '@/shared/lib/apiClient';
import { compressImageToHDWebP } from '@/shared/lib/mediaCompression';
import type {
  ActivateDeployPayload,
  AppTicket,
  ApproveDeployResult,
  ClientApp,
  ClientDeployRequest,
  ClientMaintenanceSummary,
  CreateAppTicketPayload,
  CreateDeployRequestPayload,
  CreateStaffAppPayload,
  CreateUpdateLogPayload,
  ResolveAppTicketPayload,
  ResolveAppTicketResult,
  SaveServerPayload,
  ServerItem,
  StaffApp,
  StaffDeployRequest,
  StaffMaintenanceSummary,
  SubmitDeployQuotePayload,
  TicketAttachment,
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

  getClientApp: async (id: string): Promise<ClientApp> => {
    const res = await apiClient<ClientApp>(`/api/v1/maintenance/apps/${encodeURIComponent(id)}`);
    return res.data;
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

  getStaffApp: async (id: string): Promise<StaffApp> => {
    const res = await apiClient<StaffApp>(`/api/v1/staff/maintenance/apps/${encodeURIComponent(id)}`);
    return res.data;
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

  listAppUpdates: async (
    appId: string,
    isStaff: boolean,
    page = 1,
    perPage = 10
  ): Promise<{ items: UpdateLog[]; meta?: ApiMeta }> => {
    const endpoint = isStaff
      ? `/api/v1/staff/maintenance/apps/${encodeURIComponent(appId)}/updates`
      : `/api/v1/maintenance/apps/${encodeURIComponent(appId)}/updates`;
    const res = await apiClient<UpdateLog[]>(endpoint, {
      params: { page, per_page: perPage },
    });
    return { items: res.data ?? [], meta: res.meta };
  },

  uploadTicketMedia: async (file: File, appName?: string): Promise<TicketAttachment> => {
    const prepared = await compressImageToHDWebP(file);
    const formData = new FormData();
    formData.append('file', prepared.file);
    formData.append('category', 'client_reference');
    formData.append('skip_notification', 'true');
    if (appName) {
      formData.append('note', `Lampiran laporan aplikasi ${appName}`);
    }
    const res = await apiClient<{
      id: string;
      original_name: string;
      mime_type: string;
      size_bytes: number;
    }>('/api/v1/assets', {
      method: 'POST',
      body: formData,
    });
    return {
      asset_id: res.data.id,
      name: res.data.original_name || prepared.file.name,
      mime_type: res.data.mime_type || prepared.file.type,
      size_bytes: res.data.size_bytes ?? prepared.file.size,
    };
  },

  getTicketAttachmentUrl: (assetId: string, isStaff: boolean): string => {
    return isStaff
      ? `/api/v1/staff/assets/${encodeURIComponent(assetId)}/content`
      : `/api/v1/assets/${encodeURIComponent(assetId)}/content`;
  },

  createClientAppTicket: async (
    appId: string,
    payload: CreateAppTicketPayload
  ): Promise<AppTicket> => {
    const res = await apiClient<AppTicket>(
      `/api/v1/maintenance/apps/${encodeURIComponent(appId)}/tickets`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  listClientAppTickets: async (
    appId: string,
    page = 1,
    perPage = 20
  ): Promise<{ tickets: AppTicket[]; meta?: ApiMeta }> => {
    const res = await apiClient<AppTicket[]>(
      `/api/v1/maintenance/apps/${encodeURIComponent(appId)}/tickets`,
      { params: { page, per_page: perPage } }
    );
    return { tickets: res.data ?? [], meta: res.meta };
  },

  listStaffAppTickets: async (
    params: { status?: string; app_id?: string; org_id?: string; page?: number; per_page?: number } = {}
  ): Promise<{ tickets: AppTicket[]; meta?: ApiMeta }> => {
    const res = await apiClient<AppTicket[]>('/api/v1/staff/maintenance/tickets', {
      params: {
        status: params.status && params.status !== 'all' ? params.status : undefined,
        app_id: params.app_id || undefined,
        org_id: params.org_id || undefined,
        page: params.page ?? 1,
        per_page: params.per_page ?? 20,
      },
    });
    return { tickets: res.data ?? [], meta: res.meta };
  },

  resolveStaffAppTicket: async (
    ticketId: string,
    payload: ResolveAppTicketPayload
  ): Promise<ResolveAppTicketResult> => {
    const res = await apiClient<ResolveAppTicketResult>(
      `/api/v1/staff/maintenance/tickets/${encodeURIComponent(ticketId)}/resolve`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },
};
