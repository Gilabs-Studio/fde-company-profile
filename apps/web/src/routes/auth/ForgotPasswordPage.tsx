"use client";

import * as React from "react";
import { ForgotPasswordForm, useAuth } from "@/features/auth";

export function ForgotPasswordPage() {
  const { forgotPassword, isSubmittingForgot, forgotError, forgotSuccessMessage } = useAuth();

  return (
    <ForgotPasswordForm
      onSubmit={forgotPassword}
      isLoading={isSubmittingForgot}
      error={forgotError}
      successMessage={forgotSuccessMessage}
    />
  );
}
