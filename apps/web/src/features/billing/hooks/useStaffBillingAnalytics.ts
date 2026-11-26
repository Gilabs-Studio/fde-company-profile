import { useQuery } from "@tanstack/react-query";
import { billingService } from "../services/billing.service";

export const STAFF_BILLING_ANALYTICS_KEY = ["staff", "billing", "analytics"] as const;

export function useStaffBillingAnalytics(options?: { enabled?: boolean }) {
  const query = useQuery({
    queryKey: STAFF_BILLING_ANALYTICS_KEY,
    queryFn: () => billingService.getStaffBillingAnalytics(),
    enabled: options?.enabled ?? true,
    staleTime: 30_000,
  });

  return {
    analytics: query.data?.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
