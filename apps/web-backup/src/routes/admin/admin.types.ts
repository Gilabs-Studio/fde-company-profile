/**
 * Types for Staff Console (Admin)
 * GiLabs Portal - Konsol Staf (Prompt P5)
 */

export interface StaffOrg {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'suspended';
  active_slot_limit: number;
  created_at: string;
  updated_at: string;
}

export interface StaffAuditLog {
  id: string;
  org_id: string | null;
  user_id: string | null;
  action: string;
  target_type: string;
  target_id: string;
  details: string; // JSON string
  ip_address: string;
  user_agent: string;
  created_at: string;
}

export interface StaffTeamMember {
  id: string;
  user_id: string;
  org_id: string;
  role: 'client_owner' | 'client_member';
  created_at: string;
  user?: {
    id: string;
    email: string;
    name: string;
    avatar_url?: string;
  };
}

export interface StaffInvite {
  id: string;
  org_id: string;
  email: string;
  role: 'client_owner' | 'client_member';
  invited_by: string;
  expires_at: string;
  created_at: string;
}

export interface CreateOrgDTO {
  name: string;
  slug: string;
  active_slot_limit?: number;
}

export interface UpdateOrgDTO {
  name?: string;
  status?: 'active' | 'suspended';
  active_slot_limit?: number;
}

export interface ListOrgsParams {
  q?: string;
  status?: string;
  page?: number;
  per_page?: number;
}

export interface ListAuditLogsParams {
  org_id?: string;
  action?: string;
  from?: string;
  to?: string;
  page?: number;
  per_page?: number;
}
