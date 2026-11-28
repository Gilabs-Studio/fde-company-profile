import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requestService } from '../services/request.service';
import type {
  CreateConsultationPayload,
  SubmitBriefPayload,
} from '../types/request.types';

export const CONSULTATIONS_QUERY_KEY = ['consultations'] as const;
export const CONSULTATION_QUOTA_KEY = ['consultations', 'quota'] as const;

export function useConsultationQuota(options: { enabled?: boolean } = {}) {
  const query = useQuery({
    queryKey: CONSULTATION_QUOTA_KEY,
    queryFn: () => requestService.getConsultationQuota(),
    enabled: options.enabled ?? true,
  });
  return {
    quota: query.data,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}

export function useConsultations(
  params: {
    staff?: boolean;
    status?: string;
    actionable?: boolean;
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

  const listQuery = useQuery({
    queryKey: [...CONSULTATIONS_QUERY_KEY, isStaff ? 'staff' : 'client', params],
    queryFn: () =>
      isStaff
        ? requestService.staffGetConsultations({
            status: params.status,
            actionable: params.actionable,
            org_id: params.org_id,
            q: params.q,
            real_orgs: params.real_orgs,
            page: params.page,
            per_page: params.per_page,
          })
        : requestService.getConsultations({
            status: params.status,
            actionable: params.actionable,
            page: params.page,
            per_page: params.per_page,
          }),
    enabled: options.enabled ?? true,
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: CONSULTATIONS_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: ['requests'] });
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreateConsultationPayload) =>
      requestService.createConsultation(payload),
    onSuccess: invalidateAll,
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => requestService.approveConsultationBrief(id),
    onSuccess: invalidateAll,
  });

  const reviseMutation = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) =>
      requestService.reviseConsultationBrief(id, note),
    onSuccess: invalidateAll,
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => requestService.cancelConsultation(id),
    onSuccess: invalidateAll,
  });

  const scheduleMutation = useMutation({
    mutationFn: ({ id, scheduledNote }: { id: string; scheduledNote?: string }) =>
      requestService.staffScheduleConsultation(id, scheduledNote),
    onSuccess: invalidateAll,
  });

  const submitBriefMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SubmitBriefPayload }) =>
      requestService.staffSubmitBrief(id, payload),
    onSuccess: invalidateAll,
  });

  return {
    consultations: listQuery.data?.data ?? [],
    meta: listQuery.data?.meta,
    isLoading: listQuery.isLoading,
    isError: listQuery.isError,
    refetch: listQuery.refetch,
    createConsultation: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    createError: createMutation.error instanceof Error ? createMutation.error.message : null,
    approveBrief: approveMutation.mutateAsync,
    isApproving: approveMutation.isPending,
    approveError: approveMutation.error instanceof Error ? approveMutation.error.message : null,
    reviseBrief: reviseMutation.mutateAsync,
    isRevising: reviseMutation.isPending,
    cancelConsultation: cancelMutation.mutateAsync,
    isCancelling: cancelMutation.isPending,
    scheduleConsultation: scheduleMutation.mutateAsync,
    isScheduling: scheduleMutation.isPending,
    submitBrief: submitBriefMutation.mutateAsync,
    isSubmittingBrief: submitBriefMutation.isPending,
    submitBriefError:
      submitBriefMutation.error instanceof Error ? submitBriefMutation.error.message : null,
  };
}
