"use client";

import * as React from "react";
import {
  LandingView,
  useLandingHeroSequence,
  useLandingParallaxWall,
  useLandingPlans,
} from "@/features/landing";
import { useSession } from "@/app/session";

export function LandingPage() {
  const { plans } = useLandingPlans();
  const heroSequence = useLandingHeroSequence();
  const parallaxWall = useLandingParallaxWall();
  const { status, user, logoutStub } = useSession();

  return (
    <LandingView
      plans={plans}
      heroSequence={heroSequence}
      parallaxWall={parallaxWall}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
