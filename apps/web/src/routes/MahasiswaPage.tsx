"use client";

import { MahasiswaView, useMahasiswaPage } from "@/features/landing";
import { useSession } from "@/app/session";

export function MahasiswaPage() {
  const state = useMahasiswaPage();
  const { status, user, logoutStub } = useSession();

  return (
    <MahasiswaView
      state={state}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
