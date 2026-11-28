import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requestService } from '../services/request.service';
import type {
  CreateChangeRequestPayload,
  ServiceScope,
  UpdateRoadmapItemPayload,
} from '../types/request.types';

export const CHANGE_REQUESTS_QUERY_KEY = ['change-requests'] as const;

export function useChangeRequests(
  params: {
    staff?: boolean;
    requestId?: string;
    status?: string;
    org_id?: string;
    q?: string;
    real_orgs?: boolean;
    page?: number;
    per_page?: number;
  } = {},
  options: { enabled?: boolean } = {}
) {
  const queryClient = useQueryClient();
  const isStaff = Boolean(params.staff);

  const query = useQuery({
    queryKey: [...CHANGE_REQUESTS_QUERY_KEY, isStaff ? 'staff' : 'client', params],
    queryFn: () =>
      isStaff
        ? requestService.staffGetChangeRequests({
            status: params.status,
            org_id: params.org_id,
            request_id: params.requestId,
            q: params.q,
            real_orgs: params.real_orgs,
            page: params.page,
            per_page: params.per_page,
          })
        : requestService.getChangeRequests(params.requestId || '', {
            status: params.status,
            page: params.page,
            per_page: params.per_page,
          }),
    enabled: (options.enabled ?? true) && (isStaff || Boolean(params.requestId)),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: CHANGE_REQUESTS_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: ['requests'] });
  };

  const createMutation = useMutation({
    mutationFn: ({
      requestId,
      payload,
    }: {
      requestId: string;
      payload: CreateChangeRequestPayload;
    }) => requestService.createChangeRequest(requestId, payload),
    onSuccess: invalidateAll,
  });

  const withdrawMutation = useMutation({
    mutationFn: ({ requestId, crId }: { requestId: string; crId: string }) =>
      requestService.withdrawChangeRequest(requestId, crId),
    onSuccess: invalidateAll,
  });

  const reviewMutation = useMutation({
    mutationFn: ({
      crId,
      decision,
      reviewNote,
    }: {
      crId: string;
      decision: 'approved' | 'rejected';
      reviewNote?: string;
    }) => requestService.staffReviewChangeRequest(crId, decision, reviewNote),
    onSuccess: invalidateAll,
  });

  return {
    changeRequests: query.data?.data ?? [],
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    createChangeRequest: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    createError: createMutation.error instanceof Error ? createMutation.error.message : null,
    withdrawChangeRequest: withdrawMutation.mutateAsync,
    isWithdrawing: withdrawMutation.isPending,
    reviewChangeRequest: reviewMutation.mutateAsync,
    isReviewing: reviewMutation.isPending,
    reviewError: reviewMutation.error instanceof Error ? reviewMutation.error.message : null,
  };
}

export function useRoadmapItemMutations(scope?: ServiceScope) {
  const queryClient = useQueryClient();
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['requests'] });
  };

  const updateItemMutation = useMutation({
    mutationFn: ({
      requestId,
      itemId,
      payload,
    }: {
      requestId: string;
      itemId: string;
      payload: UpdateRoadmapItemPayload;
    }) => requestService.updateRoadmapItem(requestId, itemId, payload, scope),
    onSuccess: invalidate,
  });

  const deleteItemMutation = useMutation({
    mutationFn: ({ requestId, itemId }: { requestId: string; itemId: string }) =>
      requestService.deleteRoadmapItem(requestId, itemId),
    onSuccess: invalidate,
  });

  return {
    updateRoadmapItem: updateItemMutation.mutateAsync,
    isUpdatingItem: updateItemMutation.isPending,
    deleteRoadmapItem: deleteItemMutation.mutateAsync,
    isDeletingItem: deleteItemMutation.isPending,
  };
}
