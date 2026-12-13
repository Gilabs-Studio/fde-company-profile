"use client";

import {
  LEAN_SEO_PAGES,
  LeanServicePageView,
  useLeanSeoPage,
} from "@/features/landing";
import { useSession } from "@/app/session";

export function DaasIndonesiaPage() {
  const { headerSurface } = useLeanSeoPage();
  const { status, user, logoutStub } = useSession();

  return (
    <LeanServicePageView
      content={LEAN_SEO_PAGES["daas-indonesia"]}
      headerSurface={headerSurface}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
