"use client";

import { PricingView, useLandingPlans } from "@/features/landing";
import { useSession } from "@/app/session";

export function PricingPage() {
  const { plans } = useLandingPlans();
  const { status, user, logoutStub } = useSession();

  return (
    <PricingView
      plans={plans}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
