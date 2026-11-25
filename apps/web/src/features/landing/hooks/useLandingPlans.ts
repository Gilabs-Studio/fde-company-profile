"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { DEFAULT_LANDING_PLANS, landingService } from "../services/landing.service";
import type { LandingPlan } from "../types/landing.types";

export function useLandingPlans(): {
  plans: LandingPlan[];
  isLoading: boolean;
} {
  const [isMounted, setIsMounted] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ["public", "billing", "plans"],
    queryFn: () => landingService.getPublicPlans(),
    placeholderData: DEFAULT_LANDING_PLANS,
    enabled: isMounted,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  if (!isMounted) {
    return {
      plans: DEFAULT_LANDING_PLANS,
      isLoading: false,
    };
  }

  return {
    plans: data ?? DEFAULT_LANDING_PLANS,
    isLoading,
  };
}
