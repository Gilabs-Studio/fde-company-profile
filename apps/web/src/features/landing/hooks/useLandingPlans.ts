"use client";

import { useQuery } from "@tanstack/react-query";
import { DEFAULT_LANDING_PLANS, landingService } from "../services/landing.service";
import type { LandingPlan } from "../types/landing.types";

export function useLandingPlans(): {
  plans: LandingPlan[];
  isLoading: boolean;
} {
  const { data, isLoading } = useQuery({
    queryKey: ["public", "billing", "plans"],
    queryFn: () => landingService.getPublicPlans(),
    initialData: DEFAULT_LANDING_PLANS,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  return {
    plans: data ?? DEFAULT_LANDING_PLANS,
    isLoading,
  };
}
