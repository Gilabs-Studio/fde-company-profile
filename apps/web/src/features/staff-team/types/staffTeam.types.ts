export type StaffRole = "staff_engineer" | "staff_admin";

export type StaffAccountStatus = "active" | "suspended";

export interface StaffMember {
  id: string;
  email: string;
  name: string;
  whatsapp: string;
  staff_role: StaffRole;
  status: StaffAccountStatus;
  active_session_count: number;
  last_seen_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface StaffTeamSummary {
  total_staff: number;
  total_engineers: number;
  total_admins: number;
  active_count: number;
  suspended_count: number;
}

export interface StaffTeamListResponse {
  items: StaffMember[];
  summary: StaffTeamSummary;
}

export interface StaffTeamListParams {
  role?: StaffRole | "all";
  status?: StaffAccountStatus | "all";
  q?: string;
  page?: number;
  per_page?: number;
}

export interface CreateStaffMemberPayload {
  name: string;
  email: string;
  whatsapp?: string;
  staff_role: StaffRole;
  password: string;
  send_welcome_email: boolean;
}

export interface UpdateStaffMemberPayload {
  name?: string;
  whatsapp?: string;
  staff_role?: StaffRole;
  status?: StaffAccountStatus;
}

export interface ResetStaffPasswordPayload {
  mode: "set" | "email";
  new_password?: string;
}
