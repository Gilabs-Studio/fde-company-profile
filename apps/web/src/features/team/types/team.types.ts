import type { User, Organization } from '@/app/session/types';

export interface TeamMember {
  id: string; // membership id
  user_id: string;
  org_id: string;
  role: 'client_owner' | 'client_member' | string;
  created_at: string;
  updated_at: string;
  user?: User;
  org?: Organization;
}

export interface TeamInvite {
  id: string;
  org_id: string;
  email: string;
  role: 'client_owner' | 'client_member' | string;
  invited_by: string;
  expires_at: string;
  created_at: string;
}

export interface TeamData {
  members: TeamMember[];
  invites: TeamInvite[];
}

export interface InviteMemberRequest {
  email: string;
  role: 'client_owner' | 'client_member';
}

export interface UpdateRoleRequest {
  memberId: string;
  role: 'client_owner' | 'client_member';
}
