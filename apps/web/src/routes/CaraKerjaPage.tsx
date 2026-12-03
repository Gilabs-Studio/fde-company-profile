"use client";

import {
  CaraKerjaView,
  useCaraKerjaSimulation,
} from "@/features/landing";
import { useSession } from "@/app/session";

export function CaraKerjaPage() {
  const simulation = useCaraKerjaSimulation();
  const { status, user, logoutStub } = useSession();

  return (
    <CaraKerjaView
      simulation={simulation}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
