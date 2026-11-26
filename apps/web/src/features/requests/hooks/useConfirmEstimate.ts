import { useMutation, useQueryClient } from '@tanstack/react-query';
import { requestService } from '../services/request.service';
import type { ConfirmEstimatePayload } from '../types/request.types';
import { ApiClientError } from '@/shared/lib/apiClient';

export function useConfirmEstimate() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ConfirmEstimatePayload }) =>
      requestService.confirmEstimate(id, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['request', updated.id] });
      queryClient.invalidateQueries({ queryKey: ['capacity'] });
    },
  });

  const errorMessage =
    mutation.error instanceof ApiClientError
      ? mutation.error.message
      : mutation.error
        ? 'Gagal mengonfirmasi estimasi developer.'
        : null;

  return {
    confirmEstimate: mutation.mutateAsync,
    isConfirming: mutation.isPending,
    errorMessage,
    reset: mutation.reset,
  };
}
