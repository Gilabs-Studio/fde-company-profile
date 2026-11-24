import { apiClient } from '@/shared/lib/apiClient';
import type {
  TeamData,
  TeamInvite,
  InviteMemberRequest,
  UpdateRoleRequest,
} from '../types/team.types';

export const teamService = {
  getTeam: async (): Promise<TeamData> => {
    const res = await apiClient<TeamData>('/api/v1/team/members', {
      method: 'GET',
    });
    return res.data;
  },

  inviteMember: async (req: InviteMemberRequest): Promise<TeamInvite> => {
    const res = await apiClient<TeamInvite>('/api/v1/team/invites', {
      method: 'POST',
      body: JSON.stringify(req),
    });
    return res.data;
  },

  deleteInvite: async (inviteId: string): Promise<void> => {
    await apiClient<{ message: string }>(`/api/v1/team/invites/${encodeURIComponent(inviteId)}`, {
      method: 'DELETE',
    });
  },

  updateMemberRole: async (req: UpdateRoleRequest): Promise<void> => {
    await apiClient<{ message: string }>(`/api/v1/team/members/${encodeURIComponent(req.memberId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ role: req.role }),
    });
  },

  deleteMember: async (memberId: string): Promise<void> => {
    await apiClient<{ message: string }>(`/api/v1/team/members/${encodeURIComponent(memberId)}`, {
      method: 'DELETE',
    });
  },
};
