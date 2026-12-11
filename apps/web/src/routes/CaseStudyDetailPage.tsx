"use client";

import * as React from "react";
import {
  CaseStudyDetailView,
  type CaseStudySlug,
  getCaseStudyBySlug,
  getRelatedCaseStudies,
  useCaseStudyDetailPage,
} from "@/features/landing";
import { useSession } from "@/app/session";

export interface CaseStudyDetailPageProps {
  slug: CaseStudySlug;
}

export function CaseStudyDetailPage({ slug }: CaseStudyDetailPageProps) {
  const study = getCaseStudyBySlug(slug);
  const relatedStudies = getRelatedCaseStudies(slug, 3);
  const state = useCaseStudyDetailPage(slug);
  const { status, user, logoutStub } = useSession();

  return (
    <CaseStudyDetailView
      study={study}
      relatedStudies={relatedStudies}
      state={state}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
