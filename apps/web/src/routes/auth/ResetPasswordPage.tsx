"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { ResetPasswordForm, useAuth } from "@/features/auth";

export function ResetPasswordPage() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const { resetPassword, isSubmittingReset, resetError, resetSuccessMessage } = useAuth();

  return (
    <ResetPasswordForm
      token={token}
      onSubmit={resetPassword}
      isLoading={isSubmittingReset}
      error={resetError}
      successMessage={resetSuccessMessage}
    />
  );
}
