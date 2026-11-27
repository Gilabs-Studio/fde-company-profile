import { useMutation, useQueryClient } from '@tanstack/react-query';
import { requestService } from '../services/request.service';

export function useMarkRoadmapRead() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ id, itemIds }: { id: string; itemIds?: string[] }) =>
      requestService.markRoadmapRead(id, itemIds),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['requests'] });
    },
  });

  return {
    markRoadmapRead: mutation.mutateAsync,
    isMarkingRead: mutation.isPending,
  };
}
