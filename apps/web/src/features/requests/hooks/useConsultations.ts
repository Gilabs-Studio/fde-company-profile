import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requestService } from '../services/request.service';
import type {
  AnswerClarificationPayload,
  CreateConsultationPayload,
  RequestClarificationPayload,
  SaveConsultationDraftPayload,
  SubmitBriefPayload,
} from '../types/request.types';

export const CONSULTATIONS_QUERY_KEY = ['consultations'] as const;
export const CONSULTATION_QUOTA_KEY = ['consultations', 'quota'] as const;
export const ADMIN_SUPPORT_CONTACT_KEY = ['support', 'contact'] as const;

export function useAdminSupportContact(options: { enabled?: boolean } = {}) {
  const query = useQuery({
    queryKey: ADMIN_SUPPORT_CONTACT_KEY,
    queryFn: () => requestService.getAdminSupportContact(),
    enabled: options.enabled ?? true,
    staleTime: 1000 * 60 * 5,
  });
  return {
    contact: query.data,
    isLoading: query.isLoading,
  };
}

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

export function useConsultationDetail(
  id: string | undefined,
  options: { staff?: boolean; enabled?: boolean } = {}
) {
  const isStaff = Boolean(options.staff);
  const query = useQuery({
    queryKey: [...CONSULTATIONS_QUERY_KEY, 'detail', isStaff ? 'staff' : 'client', id],
    queryFn: () =>
      isStaff
        ? requestService.staffGetConsultation(id!)
        : requestService.getConsultation(id!),
    enabled: Boolean(id) && (options.enabled ?? true),
  });
  return {
    consultation: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useConsultations(
  params: {
    staff?: boolean;
    status?: string;
    actionable?: boolean;
    include_drafts?: boolean;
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
            include_drafts: params.include_drafts,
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

  const createDraftMutation = useMutation({
    mutationFn: (payload: SaveConsultationDraftPayload) =>
      requestService.createConsultationDraft(payload),
    onSuccess: invalidateAll,
  });

  const updateDraftMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SaveConsultationDraftPayload }) =>
      requestService.updateConsultationDraft(id, payload),
  });

  const submitMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SaveConsultationDraftPayload }) =>
      requestService.submitConsultation(id, payload),
    onSuccess: invalidateAll,
  });

  const requestClarificationMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: RequestClarificationPayload }) =>
      requestService.staffRequestClarification(id, payload),
    onSuccess: invalidateAll,
  });

  const answerClarificationMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AnswerClarificationPayload }) =>
      requestService.answerConsultationClarification(id, payload),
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
    createDraft: createDraftMutation.mutateAsync,
    isCreatingDraft: createDraftMutation.isPending,
    updateDraft: updateDraftMutation.mutateAsync,
    isUpdatingDraft: updateDraftMutation.isPending,
    submitConsultation: submitMutation.mutateAsync,
    isSubmittingConsultation: submitMutation.isPending,
    submitError: submitMutation.error instanceof Error ? submitMutation.error.message : null,
    requestClarification: requestClarificationMutation.mutateAsync,
    isRequestingClarification: requestClarificationMutation.isPending,
    requestClarificationError:
      requestClarificationMutation.error instanceof Error
        ? requestClarificationMutation.error.message
        : null,
    answerClarification: answerClarificationMutation.mutateAsync,
    isAnsweringClarification: answerClarificationMutation.isPending,
    answerClarificationError:
      answerClarificationMutation.error instanceof Error
        ? answerClarificationMutation.error.message
        : null,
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
