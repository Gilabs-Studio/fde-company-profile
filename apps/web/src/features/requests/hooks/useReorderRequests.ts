'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { requestService } from '../services/request.service';
import type { ServiceScope } from '../types/request.types';

export function useReorderRequests(scope?: ServiceScope) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (orderedIds: string[]) => requestService.reorderRequests(orderedIds, scope),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
    },
  });

  const errorMessage = mutation.error
    ? ((mutation.error as { messageId?: string; message?: string }).messageId ||
      (mutation.error as { message?: string }).message ||
      'Gagal mengubah urutan prioritas project.')
    : null;

  return {
    reorderRequests: mutation.mutateAsync,
    isReorderingRequests: mutation.isPending,
    errorMessage,
  };
}
