import { useQuery } from '@tanstack/react-query';
import { billingService } from '../services/billing.service';
import type { Subscription } from '../types/billing.types';

export const BILLING_SUBSCRIPTION_KEY = ['billing', 'subscription'] as const;

export function useSubscription(options?: { enabled?: boolean }) {
  const query = useQuery({
    queryKey: BILLING_SUBSCRIPTION_KEY,
    queryFn: async () => {
      const res = await billingService.getSubscription();
      return res.data ?? null;
    },
    enabled: options?.enabled ?? true,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  return {
    subscription: query.data as Subscription | null | undefined,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
