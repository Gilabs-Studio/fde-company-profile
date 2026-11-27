import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { billingService } from '../services/billing.service';
import type { StaffClientOverview, StaffClientOverviewParams } from '../types/billing.types';

export const STAFF_CLIENT_OVERVIEWS_KEY = ['staff', 'billing', 'clients'] as const;

export function useStaffClientOverviews(
  params?: StaffClientOverviewParams | { enabled?: boolean },
  maybeOptions?: { enabled?: boolean }
) {
  const isFilterObj =
    params && ('page' in params || 'per_page' in params || 'status' in params || 'q' in params);
  const filterParams = (isFilterObj ? params : {}) as StaffClientOverviewParams;
  const options = isFilterObj ? maybeOptions : (params as { enabled?: boolean } | undefined);

  const query = useQuery({
    queryKey: [...STAFF_CLIENT_OVERVIEWS_KEY, filterParams],
    queryFn: () => billingService.getStaffClientOverviews(filterParams),
    enabled: options?.enabled ?? true,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });

  const clients = (query.data?.data ?? []) as StaffClientOverview[];
  const activeClients = clients.filter((c) => c.subscription_status === 'active');
  const inactiveClients = clients.filter((c) => c.subscription_status !== 'active');

  return {
    clients,
    activeClients,
    inactiveClients,
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
