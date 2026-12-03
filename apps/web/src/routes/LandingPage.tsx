"use client";

import * as React from "react";
import {
  LandingView,
  VIBE_STATEMENT_REVEAL_WORDS,
  WORK_SHOWCASE_ITEMS,
  useLandingHeroSequence,
  useLandingHumanAiParallax,
  useLandingIndustries,
  useLandingPlans,
  useLandingPricingParallax,
  useLandingStatementReveal,
  useLandingWorkShowcase,
} from "@/features/landing";
import { useSession } from "@/app/session";

export function LandingPage() {
  const { plans } = useLandingPlans();
  const heroSequence = useLandingHeroSequence();
  const statementReveal = useLandingStatementReveal(VIBE_STATEMENT_REVEAL_WORDS.length);
  const humanAiParallax = useLandingHumanAiParallax();
  const workShowcase = useLandingWorkShowcase(WORK_SHOWCASE_ITEMS.length);
  const industriesState = useLandingIndustries(0);
  const pricingParallax = useLandingPricingParallax();
  const { status, user, logoutStub } = useSession();

  return (
    <LandingView
      plans={plans}
      heroSequence={heroSequence}
      statementReveal={statementReveal}
      humanAiParallax={humanAiParallax}
      workShowcase={workShowcase}
      industriesState={industriesState}
      pricingParallax={pricingParallax}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
