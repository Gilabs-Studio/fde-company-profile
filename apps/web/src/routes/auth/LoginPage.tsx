"use client";

import * as React from "react";
import { LoginForm, useAuth } from "@/features/auth";

export function LoginPage() {
  const { login, isLoggingIn, loginError } = useAuth();

  return (
    <LoginForm
      onSubmit={login}
      isLoading={isLoggingIn}
      error={loginError}
    />
  );
}
