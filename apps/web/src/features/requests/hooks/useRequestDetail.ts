import { useQuery } from '@tanstack/react-query';
import { requestService } from '../services/request.service';
import type { ServiceScope } from '../types/request.types';

export function useRequestDetail(
  arg1?: string | null | ServiceScope,
  arg2?: string | null | ServiceScope
) {
  const isArg1Scope = arg1 && typeof arg1 === 'object' && ('client' in arg1 || 'staff' in arg1);
  const scope = (isArg1Scope ? arg1 : arg2 && typeof arg2 === 'object' && ('client' in arg2 || 'staff' in arg2) ? arg2 : undefined) as ServiceScope | undefined;
  const id = (isArg1Scope ? (typeof arg2 === 'string' ? arg2 : null) : (typeof arg1 === 'string' ? arg1 : null));

  const query = useQuery({
    queryKey: ['request', id, scope],
    queryFn: () => (id ? requestService.getRequestDetail(id, scope) : null),
    enabled: Boolean(id),
  });

  const historyQuery = useQuery({
    queryKey: ['request-history', id],
    queryFn: () => (id ? requestService.getStatusHistory(id, scope) : []),
    enabled: Boolean(id),
  });

  return {
    request: query.data ?? null,
    history: historyQuery.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: () => {
      query.refetch();
      historyQuery.refetch();
    },
  };
}
