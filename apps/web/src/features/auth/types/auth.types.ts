export type StaffRole = "staff_admin" | "staff_engineer";
export type ClientRole = "client_owner" | "client_member";
export type UserRole = StaffRole | ClientRole;

export interface User {
  id: string;
  email: string;
  name: string;
  whatsapp?: string;
  staff_role?: StaffRole | null;
  avatar_url?: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  status: "active" | "suspended";
  active_slot_limit: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
  whatsapp?: string;
}

export interface RegisterRequest {
  email: string;
  whatsapp: string;
  password: string;
}

export interface LoginResponseData {
  user: User;
  org: Organization | null;
  role: string;
  permissions: string[];
  token: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  new_password: string;
}

export interface InvitePreview {
  email: string;
  role: string;
  org_name: string;
  expires_at: string;
}

export interface AcceptInviteRequest {
  token: string;
  name: string;
  whatsapp: string;
  password: string;
}
