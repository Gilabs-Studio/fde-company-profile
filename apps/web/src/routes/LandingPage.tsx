"use client";

import * as React from "react";
import {
  LandingView,
  VIBE_STATEMENT_REVEAL_WORDS,
  useLandingHeroSequence,
  useLandingHumanAiParallax,
  useLandingParallaxWall,
  useLandingPlans,
  useLandingStatementReveal,
} from "@/features/landing";
import { useSession } from "@/app/session";

export function LandingPage() {
  const { plans } = useLandingPlans();
  const heroSequence = useLandingHeroSequence();
  const statementReveal = useLandingStatementReveal(VIBE_STATEMENT_REVEAL_WORDS.length);
  const humanAiParallax = useLandingHumanAiParallax();
  const parallaxWall = useLandingParallaxWall();
  const { status, user, logoutStub } = useSession();

  return (
    <LandingView
      plans={plans}
      heroSequence={heroSequence}
      statementReveal={statementReveal}
      humanAiParallax={humanAiParallax}
      parallaxWall={parallaxWall}
      isAuthenticated={status === "authenticated"}
      user={user}
      onLogout={logoutStub}
    />
  );
}
