import { useQuery } from '@tanstack/react-query';
import { requestService } from '../services/request.service';
import type { ServiceScope } from '../types/request.types';

export function useCapacity(scope?: ServiceScope) {
  const query = useQuery({
    queryKey: ['capacity', scope],
    queryFn: () => requestService.getCapacity(scope),
  });

  const used = query.data?.active_slots_used ?? 0;
  const limit = query.data?.active_slot_limit ?? 0;
  const isSlotFull = limit > 0 && used >= limit;

  return {
    capacity: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    isSlotFull,
    refetch: query.refetch,
  };
}
