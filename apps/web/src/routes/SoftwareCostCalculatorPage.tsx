"use client";

import {
  SoftwareCostCalculatorView,
  useSoftwareCostCalculator,
} from "@/features/landing";
import { useSession } from "@/app/session";

export function SoftwareCostCalculatorPage() {
  const state = useSoftwareCostCalculator();
  const { status, user, logoutStub } = useSession();

  return (
    <SoftwareCostCalculatorView
      state={state}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
