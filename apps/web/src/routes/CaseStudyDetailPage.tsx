"use client";

import * as React from "react";
import {
  CaseStudyDetailView,
  type CaseStudySlug,
  type CaseStudyStory,
  getCaseStudyBySlug,
  getRelatedCaseStudies,
  useCaseStudyDetailPage,
} from "@/features/landing";
import { useSession } from "@/app/session";

export interface CaseStudyDetailPageProps {
  slug: CaseStudySlug;
  story: CaseStudyStory;
}

export function CaseStudyDetailPage({ slug, story }: CaseStudyDetailPageProps) {
  const study = getCaseStudyBySlug(slug);
  const relatedStudies = getRelatedCaseStudies(slug, 3);
  const state = useCaseStudyDetailPage(slug);
  const { status, user, logoutStub } = useSession();

  return (
    <CaseStudyDetailView
      study={study}
      story={story}
      relatedStudies={relatedStudies}
      state={state}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
