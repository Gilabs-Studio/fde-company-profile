import { useMutation, useQueryClient } from '@tanstack/react-query';
import { requestService } from '../services/request.service';
import type { ServiceScope } from '../types/request.types';
import type { CreateRequestFormValues } from '../schemas/request.schema';
import { ApiClientError } from '@/shared/lib/apiClient';

export function useCreateRequest(scope?: ServiceScope) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (data: CreateRequestFormValues) =>
      requestService.createRequest(data, scope),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['capacity'] });
    },
  });

  const errorMessage =
    mutation.error instanceof ApiClientError
      ? mutation.error.message
      : mutation.error
        ? 'Gagal membuat request. Silakan coba kembali.'
        : null;

  return {
    createRequest: mutation.mutateAsync,
    isCreating: mutation.isPending,
    isSuccess: mutation.isSuccess,
    errorMessage,
    error: mutation.error,
    reset: mutation.reset,
  };
}
