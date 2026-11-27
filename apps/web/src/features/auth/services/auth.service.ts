import { apiClient } from "@/shared/lib/apiClient";
import type {
  LoginCredentials,
  RegisterRequest,
  LoginResponseData,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  InvitePreview,
  AcceptInviteRequest,
} from "../types/auth.types";

export const authService = {
  register: async (req: RegisterRequest): Promise<LoginResponseData> => {
    const res = await apiClient<LoginResponseData>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(req),
    });
    return res.data;
  },

  login: async (credentials: LoginCredentials): Promise<LoginResponseData> => {
    const res = await apiClient<LoginResponseData>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    return res.data;
  },

  logout: async (): Promise<void> => {
    await apiClient<{ message: string }>("/api/v1/auth/logout", {
      method: "POST",
    });
  },

  forgotPassword: async (req: ForgotPasswordRequest): Promise<{ message: string }> => {
    const res = await apiClient<{ message: string }>("/api/v1/auth/password/forgot", {
      method: "POST",
      body: JSON.stringify(req),
    });
    return res.data;
  },

  resetPassword: async (req: ResetPasswordRequest): Promise<{ message: string }> => {
    const res = await apiClient<{ message: string }>("/api/v1/auth/password/reset", {
      method: "POST",
      body: JSON.stringify(req),
    });
    return res.data;
  },

  previewInvite: async (token: string): Promise<InvitePreview> => {
    const res = await apiClient<InvitePreview>(`/api/v1/auth/invites/${encodeURIComponent(token)}`, {
      method: "GET",
    });
    return res.data;
  },

  acceptInvite: async (req: AcceptInviteRequest): Promise<LoginResponseData> => {
    const res = await apiClient<LoginResponseData>(
      `/api/v1/auth/invites/${encodeURIComponent(req.token)}/accept`,
      {
        method: "POST",
        body: JSON.stringify({
          name: req.name,
          whatsapp: req.whatsapp,
          password: req.password,
        }),
      }
    );
    return res.data;
  },
};
