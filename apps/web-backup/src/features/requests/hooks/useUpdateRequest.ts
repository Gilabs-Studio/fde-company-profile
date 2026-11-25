import { useMutation, useQueryClient } from '@tanstack/react-query';
import { requestService } from '../services/request.service';
import type { ServiceScope } from '../types/request.types';
import type { UpdateRequestFormValues } from '../schemas/request.schema';
import { ApiClientError } from '@/shared/lib/apiClient';

export function useUpdateRequest(scope?: ServiceScope) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateRequestFormValues }) =>
      requestService.updateRequest(id, data, scope),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['request', updated.id] });
    },
  });

  const errorMessage =
    mutation.error instanceof ApiClientError
      ? mutation.error.message
      : mutation.error
        ? 'Gagal memperbarui request.'
        : null;

  return {
    updateRequest: mutation.mutateAsync,
    isUpdating: mutation.isPending,
    isSuccess: mutation.isSuccess,
    errorMessage,
    error: mutation.error,
    reset: mutation.reset,
  };
}
