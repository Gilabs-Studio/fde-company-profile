"use client";

import { AboutUsView, useAboutUsPage } from "@/features/landing";
import { useSession } from "@/app/session";

export function AboutUsPage() {
  const state = useAboutUsPage();
  const { status, user, logoutStub } = useSession();

  return (
    <AboutUsView
      state={state}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
