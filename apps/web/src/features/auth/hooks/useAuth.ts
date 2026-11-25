"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "@/i18n/routing";
import { authService } from "../services/auth.service";
import { useAuthStore } from "../stores/useAuthStore";
import type { LoginCredentials, ForgotPasswordRequest, ResetPasswordRequest, AcceptInviteRequest } from "../types/auth.types";

export function useAuth() {
  const router = useRouter();
  const { user, organization, role, isAuthenticated, setAuth, clearAuth } = useAuthStore();

  const loginMutation = useMutation({
    mutationFn: (credentials: LoginCredentials) => authService.login(credentials),
    onSuccess: (data) => {
      setAuth(data.user, data.org, data.role, data.permissions);
      const urlParams = new URLSearchParams(window.location.search);
      const returnUrl = urlParams.get("redirect") || urlParams.get("return_url") || "/";
      window.location.href = returnUrl;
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
    onSuccess: () => {
      router.push("/login");
    },
  });

  const acceptInviteMutation = useMutation({
    mutationFn: (req: AcceptInviteRequest) => authService.acceptInvite(req),
    onSuccess: (data) => {
      setAuth(data.user, data.org, data.role, data.permissions);
      router.push("/");
    },
  });

  return {
    user,
    organization,
    role,
    isAuthenticated,
    login: loginMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    loginError: loginMutation.error ? (loginMutation.error as Error).message : null,
    logout: logoutMutation.mutateAsync,
    isLoggingOut: logoutMutation.isPending,
    forgotPassword: forgotPasswordMutation.mutateAsync,
    isSubmittingForgot: forgotPasswordMutation.isPending,
    resetPassword: resetPasswordMutation.mutateAsync,
    isSubmittingReset: resetPasswordMutation.isPending,
    acceptInvite: acceptInviteMutation.mutateAsync,
    isAcceptingInvite: acceptInviteMutation.isPending,
  };
}
