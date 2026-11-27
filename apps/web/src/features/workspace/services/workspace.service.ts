import { apiClient } from '@/shared/lib/apiClient';
import type {
  WorkspaceMessage,
  WorkspaceOrgSummary,
  WorkspaceThreadSummary,
} from '../types/workspace.types';
import type { WorkspaceMessageFormValues } from '../schemas/workspace.schema';

export interface WorkspaceScope {
  isStaff: boolean;
  orgId?: string;
}

export const workspaceService = {
  async listOrgs(): Promise<WorkspaceOrgSummary[]> {
    const res = await apiClient<WorkspaceOrgSummary[]>('/api/v1/staff/workspace/orgs');
    return res.data || [];
  },

  async listThreads(scope: WorkspaceScope): Promise<WorkspaceThreadSummary[]> {
    if (scope.isStaff) {
      if (!scope.orgId) return [];
      const res = await apiClient<WorkspaceThreadSummary[]>('/api/v1/staff/workspace/threads', {
        params: { org_id: scope.orgId },
      });
      return res.data || [];
    }
    const res = await apiClient<WorkspaceThreadSummary[]>('/api/v1/workspace/threads');
    return res.data || [];
  },

  async listMessagesPage(
    channel: string,
    scope: WorkspaceScope,
    opts?: { limit?: number; beforeId?: string; afterId?: string }
  ): Promise<{ messages: WorkspaceMessage[]; hasMore: boolean }> {
    const limit = opts?.limit ?? 30;
    if (scope.isStaff) {
      if (!scope.orgId) return { messages: [], hasMore: false };
      const res = await apiClient<WorkspaceMessage[]>('/api/v1/staff/workspace/messages', {
        params: {
          org_id: scope.orgId,
          channel,
          limit,
          ...(opts?.beforeId ? { before_id: opts.beforeId } : {}),
          ...(opts?.afterId ? { after_id: opts.afterId } : {}),
        },
      });
      return {
        messages: res.data || [],
        hasMore: Boolean(res.meta?.has_more),
      };
    }
    const res = await apiClient<WorkspaceMessage[]>('/api/v1/workspace/messages', {
      params: {
        channel,
        limit,
        ...(opts?.beforeId ? { before_id: opts.beforeId } : {}),
        ...(opts?.afterId ? { after_id: opts.afterId } : {}),
      },
    });
    return {
      messages: res.data || [],
      hasMore: Boolean(res.meta?.has_more),
    };
  },

  async listMessages(
    channel: string,
    scope: WorkspaceScope,
    limit = 30,
    afterId?: string
  ): Promise<WorkspaceMessage[]> {
    const page = await workspaceService.listMessagesPage(channel, scope, { limit, afterId });
    return page.messages;
  },

  async sendMessage(
    payload: WorkspaceMessageFormValues,
    scope: WorkspaceScope
  ): Promise<WorkspaceMessage> {
    if (scope.isStaff) {
      const res = await apiClient<WorkspaceMessage>('/api/v1/staff/workspace/messages', {
        method: 'POST',
        params: { org_id: scope.orgId },
        body: JSON.stringify(payload),
      });
      return res.data;
    }
    const res = await apiClient<WorkspaceMessage>('/api/v1/workspace/messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  getStreamUrl(scope: WorkspaceScope): string | null {
    if (scope.isStaff) {
      if (!scope.orgId) return null;
      return `/api/v1/staff/workspace/stream?org_id=${encodeURIComponent(scope.orgId)}`;
    }
    return '/api/v1/workspace/stream';
  },
};
