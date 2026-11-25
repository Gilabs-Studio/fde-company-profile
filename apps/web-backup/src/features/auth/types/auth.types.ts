import type { User, Organization } from '@/app/session/types';

export interface LoginCredentials {
  email: string;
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
  password: string;
}
