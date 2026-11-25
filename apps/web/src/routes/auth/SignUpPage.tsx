"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { SignUpForm, useAuth } from "@/features/auth";

type SignUpPlan = "starter" | "growth" | "scale";

function parsePlan(raw: string | null): SignUpPlan | undefined {
  if (raw === "starter" || raw === "growth" || raw === "scale") {
    return raw;
  }
  return undefined;
}

export function SignUpPage() {
  const searchParams = useSearchParams();
  const selectedPlan = parsePlan(searchParams.get("plan"));
  const { register, isRegistering, registerError } = useAuth();

  return (
    <SignUpForm
      selectedPlan={selectedPlan}
      onSubmit={register}
      isLoading={isRegistering}
      error={registerError}
    />
  );
}
