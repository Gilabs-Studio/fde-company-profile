import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { requestService } from '../services/request.service';
import type { RequestFilterParams, ServiceScope } from '../types/request.types';

export function useRequests(
  arg1?: RequestFilterParams | ServiceScope,
  arg2?: RequestFilterParams | ServiceScope,
  options?: { enabled?: boolean }
) {
  const isArg1Scope = arg1 && ('client' in arg1 || 'staff' in arg1);
  const scope = (isArg1Scope ? arg1 : arg2 && ('client' in arg2 || 'staff' in arg2) ? arg2 : undefined) as ServiceScope | undefined;
  const filters = (!isArg1Scope && arg1 ? arg1 : arg2 && !('client' in arg2 || 'staff' in arg2) ? arg2 : {}) as RequestFilterParams;

  const query = useQuery({
    queryKey: ['requests', filters, scope],
    queryFn: () => requestService.getRequests(filters, scope),
    enabled: options?.enabled ?? true,
    placeholderData: keepPreviousData,
  });

  return {
    requests: query.data?.data ?? [],
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
