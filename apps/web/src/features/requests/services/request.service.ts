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
  ConsultationItem,
  ConsultationQuota,
  CreateConsultationPayload,
  SaveConsultationDraftPayload,
  RequestClarificationPayload,
  AnswerClarificationPayload,
  SubmitBriefPayload,
  ApproveBriefResult,
  ChangeRequestItem,
  CreateChangeRequestPayload,
  UpdateRoadmapItemPayload,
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

  async updateRoadmapItem(
    requestId: string,
    itemId: string,
    payload: UpdateRoadmapItemPayload,
    scope?: ServiceScope
  ): Promise<RequestItem> {
    const isStaff = scope && 'staff' in scope && scope.staff;
    const url = isStaff
      ? `/api/v1/staff/requests/${encodeURIComponent(requestId)}/roadmap/${encodeURIComponent(itemId)}`
      : `/api/v1/requests/${encodeURIComponent(requestId)}/roadmap/${encodeURIComponent(itemId)}`;
    const res = await apiClient<RequestItem>(url, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async deleteRoadmapItem(requestId: string, itemId: string): Promise<RequestItem> {
    const res = await apiClient<RequestItem>(
      `/api/v1/requests/${encodeURIComponent(requestId)}/roadmap/${encodeURIComponent(itemId)}`,
      { method: 'DELETE' }
    );
    return res.data;
  },

  async getChangeRequests(
    requestId: string,
    params: { status?: string; page?: number; per_page?: number } = {}
  ): Promise<{ data: ChangeRequestItem[]; meta?: ApiMeta }> {
    return apiClient<ChangeRequestItem[]>(
      `/api/v1/requests/${encodeURIComponent(requestId)}/change-requests`,
      { params }
    );
  },

  async createChangeRequest(
    requestId: string,
    payload: CreateChangeRequestPayload
  ): Promise<ChangeRequestItem> {
    const res = await apiClient<ChangeRequestItem>(
      `/api/v1/requests/${encodeURIComponent(requestId)}/change-requests`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async withdrawChangeRequest(requestId: string, crId: string): Promise<void> {
    await apiClient(
      `/api/v1/requests/${encodeURIComponent(requestId)}/change-requests/${encodeURIComponent(crId)}`,
      { method: 'DELETE' }
    );
  },

  async staffGetChangeRequests(params: {
    status?: string;
    org_id?: string;
    request_id?: string;
    q?: string;
    real_orgs?: boolean;
    page?: number;
    per_page?: number;
  } = {}): Promise<{ data: ChangeRequestItem[]; meta?: ApiMeta }> {
    return apiClient<ChangeRequestItem[]>('/api/v1/staff/change-requests', {
      params: {
        ...params,
        real_orgs: params.real_orgs ? 'true' : undefined,
      },
    });
  },

  async staffReviewChangeRequest(
    crId: string,
    decision: 'approved' | 'rejected',
    reviewNote = ''
  ): Promise<ChangeRequestItem> {
    const res = await apiClient<ChangeRequestItem>(
      `/api/v1/staff/change-requests/${encodeURIComponent(crId)}/review`,
      {
        method: 'POST',
        body: JSON.stringify({ decision, review_note: reviewNote }),
      }
    );
    return res.data;
  },

  async getConsultationQuota(): Promise<ConsultationQuota> {
    const res = await apiClient<ConsultationQuota>('/api/v1/consultations/quota');
    return res.data;
  },

  async getConsultations(params: {
    status?: string;
    actionable?: boolean;
    include_drafts?: boolean;
    page?: number;
    per_page?: number;
  } = {}): Promise<{ data: ConsultationItem[]; meta?: ApiMeta }> {
    return apiClient<ConsultationItem[]>('/api/v1/consultations', {
      params: {
        ...params,
        actionable: params.actionable ? 'true' : undefined,
        include_drafts: params.include_drafts ? 'true' : undefined,
      },
    });
  },

  async getConsultation(id: string): Promise<ConsultationItem> {
    const res = await apiClient<ConsultationItem>(
      `/api/v1/consultations/${encodeURIComponent(id)}`
    );
    return res.data;
  },

  async createConsultation(payload: CreateConsultationPayload): Promise<ConsultationItem> {
    const res = await apiClient<ConsultationItem>('/api/v1/consultations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async createConsultationDraft(payload: SaveConsultationDraftPayload): Promise<ConsultationItem> {
    const res = await apiClient<ConsultationItem>('/api/v1/consultations/draft', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async updateConsultationDraft(
    id: string,
    payload: SaveConsultationDraftPayload
  ): Promise<ConsultationItem> {
    const res = await apiClient<ConsultationItem>(
      `/api/v1/consultations/${encodeURIComponent(id)}/draft`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async submitConsultation(
    id: string,
    payload: SaveConsultationDraftPayload
  ): Promise<ConsultationItem> {
    const res = await apiClient<ConsultationItem>(
      `/api/v1/consultations/${encodeURIComponent(id)}/submit`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async answerConsultationClarification(
    id: string,
    payload: AnswerClarificationPayload
  ): Promise<ConsultationItem> {
    const res = await apiClient<ConsultationItem>(
      `/api/v1/consultations/${encodeURIComponent(id)}/clarify`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async approveConsultationBrief(id: string): Promise<ApproveBriefResult> {
    const res = await apiClient<ApproveBriefResult>(
      `/api/v1/consultations/${encodeURIComponent(id)}/approve`,
      { method: 'POST' }
    );
    return res.data;
  },

  async reviseConsultationBrief(id: string, note: string): Promise<ConsultationItem> {
    const res = await apiClient<ConsultationItem>(
      `/api/v1/consultations/${encodeURIComponent(id)}/revise`,
      {
        method: 'POST',
        body: JSON.stringify({ note }),
      }
    );
    return res.data;
  },

  async cancelConsultation(id: string): Promise<ConsultationItem> {
    const res = await apiClient<ConsultationItem>(
      `/api/v1/consultations/${encodeURIComponent(id)}/cancel`,
      { method: 'POST' }
    );
    return res.data;
  },

  async staffGetConsultations(params: {
    status?: string;
    actionable?: boolean;
    org_id?: string;
    q?: string;
    real_orgs?: boolean;
    page?: number;
    per_page?: number;
  } = {}): Promise<{ data: ConsultationItem[]; meta?: ApiMeta }> {
    return apiClient<ConsultationItem[]>('/api/v1/staff/consultations', {
      params: {
        ...params,
        actionable: params.actionable ? 'true' : undefined,
        real_orgs: params.real_orgs ? 'true' : undefined,
      },
    });
  },

  async staffGetConsultation(id: string): Promise<ConsultationItem> {
    const res = await apiClient<ConsultationItem>(
      `/api/v1/staff/consultations/${encodeURIComponent(id)}`
    );
    return res.data;
  },

  async staffRequestClarification(
    id: string,
    payload: RequestClarificationPayload
  ): Promise<ConsultationItem> {
    const res = await apiClient<ConsultationItem>(
      `/api/v1/staff/consultations/${encodeURIComponent(id)}/clarify`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async staffScheduleConsultation(id: string, scheduledNote = ''): Promise<ConsultationItem> {
    const res = await apiClient<ConsultationItem>(
      `/api/v1/staff/consultations/${encodeURIComponent(id)}/schedule`,
      {
        method: 'POST',
        body: JSON.stringify({ scheduled_note: scheduledNote }),
      }
    );
    return res.data;
  },

  async staffSubmitBrief(id: string, payload: SubmitBriefPayload): Promise<ConsultationItem> {
    const res = await apiClient<ConsultationItem>(
      `/api/v1/staff/consultations/${encodeURIComponent(id)}/brief`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async getAdminSupportContact(): Promise<{
    admin_name: string;
    whatsapp: string;
    wa_url: string;
  }> {
    const res = await apiClient<{
      admin_name: string;
      whatsapp: string;
      wa_url: string;
    }>('/api/v1/support/contact');
    return res.data;
  },
};
