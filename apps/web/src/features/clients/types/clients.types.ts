export interface StaffOrg {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'suspended';
  active_slot_limit: number;
  created_at: string;
  updated_at: string;
}

export interface StaffOrgMemberUser {
  id: string;
  name: string;
  email: string;
  whatsapp?: string;
}

export interface StaffOrgMember {
  id: string;
  user_id: string;
  org_id: string;
  role: 'client_owner' | 'client_member' | string;
  created_at: string;
  user?: StaffOrgMemberUser;
}

export interface StaffOrgInvite {
  id: string;
  org_id: string;
  email: string;
  role: string;
  expires_at: string;
  accepted_at?: string | null;
}

export interface StaffOrgTeamResponse {
  members: StaffOrgMember[];
  invites: StaffOrgInvite[];
}

export type ClientActivityFilter = 'all' | 'active' | 'inactive';

export interface StaffClientDirectoryItem {
  org_id: string;
  name: string;
  slug: string;
  org_status: 'active' | 'suspended';
  active_slot_limit: number;
  subscription_status: string;
  plan_name?: string;
  price_idr?: number;
  days_remaining?: number;
  period_start?: string | null;
  period_end?: string | null;
  created_at: string;
}

export interface StaffClientProjectItem {
  id: string;
  request_number: number;
  title: string;
  status: string;
  kind?: string;
  priority?: string;
  ui_style?: string;
  ui_style_note?: string;
  color_theme?: string;
  secondary_color?: string;
  accent_color?: string;
  estimated_duration?: string;
  roadmap_done: number;
  roadmap_total: number;
}
