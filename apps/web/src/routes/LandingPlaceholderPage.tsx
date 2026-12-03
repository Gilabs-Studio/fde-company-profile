"use client";

import { LandingPlaceholderPageView } from "@/features/landing";
import { useSession } from "@/app/session";

export interface LandingPlaceholderPageProps {
  activePath: "/cara-kerja" | "/industry" | "/about-us";
  title: string;
}

export function LandingPlaceholderPage({
  activePath,
  title,
}: LandingPlaceholderPageProps) {
  const { status } = useSession();

  return (
    <LandingPlaceholderPageView
      activePath={activePath}
      title={title}
      isAuthenticated={status === "authenticated"}
    />
  );
}
