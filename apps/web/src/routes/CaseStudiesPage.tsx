"use client";

import * as React from "react";
import { CaseStudiesView, useCaseStudiesPage } from "@/features/landing";
import { useSession } from "@/app/session";

export function CaseStudiesPage() {
  const state = useCaseStudiesPage();
  const { status, user, logoutStub } = useSession();

  return (
    <CaseStudiesView
      state={state}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
