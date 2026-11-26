'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { requestService } from '../services/request.service';
import type { ServiceScope } from '../types/request.types';

export function useAddRoadmapItem(scope?: ServiceScope) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({
      id,
      title,
      description,
      kind,
      start_date,
      end_date,
    }: {
      id: string;
      title: string;
      description?: string;
      kind?: string;
      start_date?: string;
      end_date?: string;
    }) =>
      requestService.addRoadmapItem(
        id,
        { title, description, kind, start_date, end_date },
        scope
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
    },
  });

  const errorMessage = mutation.error
    ? ((mutation.error as { messageId?: string; message?: string }).messageId ||
      (mutation.error as { message?: string }).message ||
      'Gagal menambahkan fitur ke project.')
    : null;

  return {
    addRoadmapItem: mutation.mutateAsync,
    isAddingRoadmapItem: mutation.isPending,
    errorMessage,
  };
}
