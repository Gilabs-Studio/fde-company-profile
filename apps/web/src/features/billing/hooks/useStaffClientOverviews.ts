import { useQuery } from '@tanstack/react-query';
import { billingService } from '../services/billing.service';
import type { StaffClientOverview } from '../types/billing.types';

export const STAFF_CLIENT_OVERVIEWS_KEY = ['staff', 'billing', 'clients'] as const;

export function useStaffClientOverviews(options?: { enabled?: boolean }) {
  const query = useQuery({
    queryKey: STAFF_CLIENT_OVERVIEWS_KEY,
    queryFn: async () => {
      const res = await billingService.getStaffClientOverviews();
      return res.data ?? [];
    },
    enabled: options?.enabled ?? true,
    staleTime: 15_000,
  });

  const clients = (query.data ?? []) as StaffClientOverview[];
  const activeClients = clients.filter((c) => c.subscription_status === 'active');
  const inactiveClients = clients.filter((c) => c.subscription_status !== 'active');

  return {
    clients,
    activeClients,
    inactiveClients,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
