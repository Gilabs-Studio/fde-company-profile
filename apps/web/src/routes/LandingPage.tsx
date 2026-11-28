"use client";

import * as React from "react";
import { LandingView, useLandingHeroSequence, useLandingPlans } from "@/features/landing";
import { useSession } from "@/app/session";

export function LandingPage() {
  const { plans } = useLandingPlans();
  const heroSequence = useLandingHeroSequence();
  const { status, user, logoutStub } = useSession();

  return (
    <LandingView
      plans={plans}
      heroSequence={heroSequence}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
