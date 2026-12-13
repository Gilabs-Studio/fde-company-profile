"use client";

import {
  LEAN_SEO_PAGES,
  LeanServicePageView,
  useLeanSeoPage,
} from "@/features/landing";
import { useSession } from "@/app/session";

export function FdeIndonesiaPage() {
  const { headerSurface } = useLeanSeoPage();
  const { status, user, logoutStub } = useSession();

  return (
    <LeanServicePageView
      content={LEAN_SEO_PAGES["fde-indonesia"]}
      headerSurface={headerSurface}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
