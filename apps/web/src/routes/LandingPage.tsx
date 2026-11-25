"use client";

import * as React from "react";
import { LandingView, useLandingPlans } from "@/features/landing";
import { useSession } from "@/app/session";

export function LandingPage() {
  const { plans } = useLandingPlans();
  const { status, user, logoutStub } = useSession();

  return (
    <LandingView
      plans={plans}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
