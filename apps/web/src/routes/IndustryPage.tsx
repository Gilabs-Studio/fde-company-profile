"use client";

import * as React from "react";
import {
  IndustryView,
  type IndustrySlug,
  getIndustryDetail,
  useIndustryDetail,
} from "@/features/landing";
import { useSession } from "@/app/session";

export interface IndustryPageProps {
  initialSlug?: IndustrySlug;
}

export function IndustryPage({ initialSlug = "fnb" }: IndustryPageProps) {
  const industry = getIndustryDetail(initialSlug);
  const state = useIndustryDetail(industry.id);
  const { status, user, logoutStub } = useSession();

  return (
    <IndustryView
      industry={industry}
      state={state}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
