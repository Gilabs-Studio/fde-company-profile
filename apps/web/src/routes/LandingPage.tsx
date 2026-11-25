"use client";

import * as React from "react";
import { LandingView, useLandingPlans } from "@/features/landing";
import { useSession } from "@/app/session";

export function LandingPage() {
  const { plans } = useLandingPlans();
  const { status } = useSession();

  return (
    <LandingView
      plans={plans}
      isAuthenticated={status === "authenticated"}
    />
  );
}
