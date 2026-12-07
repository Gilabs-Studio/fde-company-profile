import { useMutation, useQueryClient } from '@tanstack/react-query';
import { requestService } from '../services/request.service';
import type { RoadmapItem, ServiceScope } from '../types/request.types';
import { ApiClientError } from '@/shared/lib/apiClient';

export function useUpdateRoadmap(scope?: ServiceScope) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ id, roadmapItems }: { id: string; roadmapItems: RoadmapItem[] }) =>
      requestService.updateRoadmap(id, roadmapItems, scope),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['request', updated.id] });
    },
    onError: (err, vars) => {
      if (err instanceof ApiClientError && err.status === 409) {
        queryClient.invalidateQueries({ queryKey: ['requests'] });
        queryClient.invalidateQueries({ queryKey: ['request', vars.id] });
      }
    },
  });

  const errorMessage =
    mutation.error instanceof ApiClientError
      ? mutation.error.message
      : mutation.error
        ? 'Gagal memperbarui prioritas fitur.'
        : null;

  return {
    updateRoadmap: mutation.mutateAsync,
    isUpdatingRoadmap: mutation.isPending,
    errorMessage,
    reset: mutation.reset,
  };
}
