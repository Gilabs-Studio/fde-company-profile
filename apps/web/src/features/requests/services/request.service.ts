import { apiClient, type ApiMeta } from '@/shared/lib/apiClient';
import type {
  RequestItem,
  CommentItem,
  StatusHistoryItem,
  CapacityData,
  ServiceScope,
  RequestFilterParams,
  ConfirmEstimatePayload,
  RoadmapItem,
} from '../types/request.types';
import type {
  CreateRequestFormValues,
  UpdateRequestFormValues,
} from '../schemas/request.schema';

function getBasePath(scope?: ServiceScope): string {
  if (scope && 'staff' in scope && scope.staff && scope.orgId) {
    return `/api/v1/staff/orgs/${scope.orgId}/requests`;
  }
  return '/api/v1/requests';
}

export const requestService = {
  async getRequests(
    filters: RequestFilterParams = {},
    scope?: ServiceScope
  ): Promise<{ data: RequestItem[]; meta?: ApiMeta }> {
    const isStaff = scope && 'staff' in scope && scope.staff;
    const url = isStaff ? `/api/v1/staff/requests` : `/api/v1/requests`;

    const params: Record<string, string | number | undefined> = {
      status: filters.status && filters.status !== 'all' ? filters.status : undefined,
      kind: filters.kind && filters.kind !== 'all' ? filters.kind : undefined,
      priority: filters.priority && filters.priority !== 'all' ? filters.priority : undefined,
      q: filters.q ? filters.q.trim() : undefined,
      sort: filters.sort || undefined,
      real_orgs: filters.real_orgs ? 'true' : undefined,
      unconfirmed: filters.unconfirmed ? 'true' : undefined,
      exclude_cancelled: filters.exclude_cancelled ? 'true' : undefined,
      scheduled: filters.scheduled ? 'true' : undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
      page: filters.page || 1,
      per_page: filters.per_page || 20,
    };

    if (isStaff && scope.orgId) {
      params.org_id = scope.orgId;
    }

    return apiClient<RequestItem[]>(url, { params });
  },

  async getRequestDetail(id: string, scope?: ServiceScope): Promise<RequestItem> {
    const isStaff = scope && 'staff' in scope && scope.staff;
    const url = isStaff
      ? `/api/v1/staff/requests/${encodeURIComponent(id)}`
      : `/api/v1/requests/${encodeURIComponent(id)}`;

    // Note: if staff detail is not directly exposed as GET /staff/requests/:id,
    // staff can also fetch via /api/v1/requests/:id when using staff session or fall back gracefully
    try {
      const res = await apiClient<RequestItem>(`/api/v1/requests/${encodeURIComponent(id)}`);
      return res.data;
    } catch {
      const res = await apiClient<RequestItem>(url);
      return res.data;
    }
  },

  async createRequest(
    data: CreateRequestFormValues,
    scope?: ServiceScope
  ): Promise<RequestItem> {
    const url = getBasePath(scope);
    const res = await apiClient<RequestItem>(url, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async updateRequest(
    id: string,
    data: UpdateRequestFormValues,
    scope?: ServiceScope
  ): Promise<RequestItem> {
    const isStaff = scope && 'staff' in scope && scope.staff;
    const url = isStaff
      ? `/api/v1/staff/requests/${encodeURIComponent(id)}`
      : `/api/v1/requests/${encodeURIComponent(id)}`;

    const res = await apiClient<RequestItem>(url, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async transitionRequest(
    id: string,
    toStatus: string,
    notes?: string,
    scope?: ServiceScope
  ): Promise<RequestItem> {
    const isStaff = scope && 'staff' in scope && scope.staff;
    const url = isStaff
      ? `/api/v1/staff/requests/${encodeURIComponent(id)}/transition`
      : `/api/v1/requests/${encodeURIComponent(id)}/transition`;

    const res = await apiClient<RequestItem>(url, {
      method: 'POST',
      body: JSON.stringify({
        to_status: toStatus,
        notes: notes || '',
      }),
    });
    return res.data;
  },

  async getCapacity(_scope?: ServiceScope): Promise<CapacityData> {
    const res = await apiClient<CapacityData>('/api/v1/requests/capacity');
    return res.data;
  },

  async getComments(
    requestId: string,
    scope?: ServiceScope
  ): Promise<CommentItem[]> {
    const isStaff = scope && 'staff' in scope && scope.staff;
    const url = isStaff
      ? `/api/v1/staff/requests/${encodeURIComponent(requestId)}/comments`
      : `/api/v1/requests/${encodeURIComponent(requestId)}/comments`;

    const res = await apiClient<CommentItem[]>(url);
    return res.data;
  },

  async createComment(
    requestId: string,
    body: string,
    isInternal = false,
    scope?: ServiceScope
  ): Promise<CommentItem> {
    const isStaff = scope && 'staff' in scope && scope.staff;
    const url = isStaff
      ? `/api/v1/staff/requests/${encodeURIComponent(requestId)}/comments`
      : `/api/v1/requests/${encodeURIComponent(requestId)}/comments`;

    const res = await apiClient<CommentItem>(url, {
      method: 'POST',
      body: JSON.stringify({
        body,
        is_internal: isStaff ? isInternal : false,
      }),
    });
    return res.data;
  },

  async getStatusHistory(
    requestId: string,
    _scope?: ServiceScope
  ): Promise<StatusHistoryItem[]> {
    const res = await apiClient<StatusHistoryItem[]>(
      `/api/v1/requests/${encodeURIComponent(requestId)}/history`
    );
    return res.data;
  },

  async confirmEstimate(
    id: string,
    payload: ConfirmEstimatePayload
  ): Promise<RequestItem> {
    const res = await apiClient<RequestItem>(
      `/api/v1/staff/requests/${encodeURIComponent(id)}/confirm-estimate`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async updateRoadmap(
    id: string,
    roadmapItems: RoadmapItem[],
    scope?: ServiceScope
  ): Promise<RequestItem> {
    const isStaff = scope && 'staff' in scope && scope.staff;
    const url = isStaff
      ? `/api/v1/staff/requests/${encodeURIComponent(id)}/roadmap`
      : `/api/v1/requests/${encodeURIComponent(id)}/roadmap`;

    const res = await apiClient<RequestItem>(url, {
      method: 'PATCH',
      body: JSON.stringify({ roadmap_items: roadmapItems }),
    });
    return res.data;
  },

  async reorderRequests(
    orderedIds: string[],
    scope?: ServiceScope
  ): Promise<RequestItem[]> {
    const isStaff = scope && 'staff' in scope && scope.staff;
    const url =
      isStaff && scope.orgId
        ? `/api/v1/staff/orgs/${encodeURIComponent(scope.orgId)}/requests/reorder`
        : '/api/v1/requests/reorder';

    const res = await apiClient<RequestItem[]>(url, {
      method: 'PATCH',
      body: JSON.stringify({ ordered_ids: orderedIds }),
    });
    return res.data;
  },

  async addRoadmapItem(
    id: string,
    payload:
      | string
      | {
          title: string;
          description?: string;
          kind?: string;
          start_date?: string;
          end_date?: string;
        },
    scope?: ServiceScope
  ): Promise<RequestItem> {
    const isStaff = scope && 'staff' in scope && scope.staff;
    const url = isStaff
      ? `/api/v1/staff/requests/${encodeURIComponent(id)}/roadmap`
      : `/api/v1/requests/${encodeURIComponent(id)}/roadmap`;

    const bodyPayload =
      typeof payload === 'string'
        ? { title: payload }
        : {
            title: payload.title,
            description: payload.description || '',
            kind: payload.kind || 'feature',
            start_date: payload.start_date || '',
            end_date: payload.end_date || '',
          };

    const res = await apiClient<RequestItem>(url, {
      method: 'POST',
      body: JSON.stringify(bodyPayload),
    });
    return res.data;
  },

  async markRoadmapRead(
    id: string,
    itemIds?: string[]
  ): Promise<RequestItem> {
    const res = await apiClient<RequestItem>(
      `/api/v1/requests/${encodeURIComponent(id)}/roadmap/read`,
      {
        method: 'POST',
        body: JSON.stringify({ item_ids: itemIds ?? [] }),
      }
    );
    return res.data;
  },
};
