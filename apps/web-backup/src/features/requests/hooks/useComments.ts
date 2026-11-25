import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { requestService } from '../services/request.service';
import type { ServiceScope } from '../types/request.types';
import { ApiClientError } from '@/shared/lib/apiClient';

export function useComments(
  arg1?: string | null | ServiceScope,
  arg2?: string | null | ServiceScope
) {
  const queryClient = useQueryClient();

  const isArg1Scope = arg1 && typeof arg1 === 'object' && ('client' in arg1 || 'staff' in arg1);
  const scope = (isArg1Scope ? arg1 : arg2 && typeof arg2 === 'object' && ('client' in arg2 || 'staff' in arg2) ? arg2 : undefined) as ServiceScope | undefined;
  const requestId = (isArg1Scope ? (typeof arg2 === 'string' ? arg2 : null) : (typeof arg1 === 'string' ? arg1 : null));

  const query = useQuery({
    queryKey: ['request-comments', requestId, scope],
    queryFn: () => (requestId ? requestService.getComments(requestId, scope) : []),
    enabled: Boolean(requestId),
  });

  const createMutation = useMutation({
    mutationFn: ({ body, isInternal }: { body: string; isInternal?: boolean }) => {
      if (!requestId) throw new Error('ID request tidak valid');
      return requestService.createComment(requestId, body, isInternal, scope);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['request-comments', requestId] });
    },
  });

  const errorMessage =
    createMutation.error instanceof ApiClientError
      ? createMutation.error.message
      : createMutation.error
        ? 'Gagal mengirim komentar.'
        : null;

  return {
    comments: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    addComment: createMutation.mutateAsync,
    isAdding: createMutation.isPending,
    addError: errorMessage,
  };
}
