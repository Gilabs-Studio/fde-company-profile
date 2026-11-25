"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "@/i18n/routing";
import { authService } from "../services/auth.service";
import { useAuthStore } from "../stores/useAuthStore";
import type {
  LoginCredentials,
  RegisterRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  AcceptInviteRequest,
} from "../types/auth.types";

export function useAuth() {
  const router = useRouter();
  const { user, organization, role, isAuthenticated, setAuth, clearAuth } = useAuthStore();

  const registerMutation = useMutation({
    mutationFn: (req: RegisterRequest) => authService.register(req),
    onSuccess: (data) => {
      setAuth(data.user, data.org, data.role, data.permissions);
      const urlParams = new URLSearchParams(window.location.search);
      const plan = urlParams.get("plan");
      if (plan === "starter" || plan === "growth" || plan === "scale") {
        window.location.href = `/checkout?plan=${encodeURIComponent(plan)}`;
        return;
      }
      window.location.href = "/dashboard";
    },
  });

  const loginMutation = useMutation({
    mutationFn: (credentials: LoginCredentials) => authService.login(credentials),
    onSuccess: (data) => {
      setAuth(data.user, data.org, data.role, data.permissions);
      const urlParams = new URLSearchParams(window.location.search);
      const rawReturn = urlParams.get("redirect") || urlParams.get("return_url") || "/dashboard";
      const safeReturn =
        rawReturn.startsWith("/") && !rawReturn.startsWith("//") ? rawReturn : "/dashboard";
      window.location.href = safeReturn;
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      clearAuth();
      window.location.href = "/login";
    },
  });

  const forgotPasswordMutation = useMutation({
    mutationFn: (req: ForgotPasswordRequest) => authService.forgotPassword(req),
  });

  const resetPasswordMutation = useMutation({
    mutationFn: (req: ResetPasswordRequest) => authService.resetPassword(req),
  });

  const acceptInviteMutation = useMutation({
    mutationFn: (req: AcceptInviteRequest) => authService.acceptInvite(req),
    onSuccess: (data) => {
      setAuth(data.user, data.org, data.role, data.permissions);
      router.push("/dashboard");
    },
  });

  return {
    user,
    organization,
    role,
    isAuthenticated,
    register: registerMutation.mutateAsync,
    isRegistering: registerMutation.isPending,
    registerError: registerMutation.error ? (registerMutation.error as Error).message : null,
    login: loginMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    loginError: loginMutation.error ? (loginMutation.error as Error).message : null,
    logout: logoutMutation.mutateAsync,
    isLoggingOut: logoutMutation.isPending,
    forgotPassword: forgotPasswordMutation.mutateAsync,
    isSubmittingForgot: forgotPasswordMutation.isPending,
    forgotError: forgotPasswordMutation.error ? (forgotPasswordMutation.error as Error).message : null,
    forgotSuccessMessage: forgotPasswordMutation.data?.message || null,
    resetPassword: resetPasswordMutation.mutateAsync,
    isSubmittingReset: resetPasswordMutation.isPending,
    resetError: resetPasswordMutation.error ? (resetPasswordMutation.error as Error).message : null,
    resetSuccessMessage: resetPasswordMutation.data?.message || null,
    acceptInvite: acceptInviteMutation.mutateAsync,
    isAcceptingInvite: acceptInviteMutation.isPending,
    acceptInviteError: acceptInviteMutation.error
      ? (acceptInviteMutation.error as Error).message
      : null,
  };
}

export function useInvitePreview(token: string) {
  return useQuery({
    queryKey: ["auth", "invite", token],
    queryFn: () => authService.previewInvite(token),
    enabled: Boolean(token),
    retry: false,
  });
}
