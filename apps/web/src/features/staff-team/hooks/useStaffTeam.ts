import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { staffTeamService } from "../services/staffTeam.service";
import type {
  CreateStaffMemberPayload,
  ResetStaffPasswordPayload,
  StaffTeamListParams,
  StaffTeamSummary,
  UpdateStaffMemberPayload,
} from "../types/staffTeam.types";

export const STAFF_TEAM_KEY = ["staff-team"] as const;

const EMPTY_SUMMARY: StaffTeamSummary = {
  total_staff: 0,
  total_engineers: 0,
  total_admins: 0,
  active_count: 0,
  suspended_count: 0,
};

export function useStaffTeam(
  params: StaffTeamListParams = {},
  options?: { enabled?: boolean }
) {
  const query = useQuery({
    queryKey: [...STAFF_TEAM_KEY, params],
    queryFn: () => staffTeamService.list(params),
    enabled: options?.enabled ?? true,
    placeholderData: keepPreviousData,
  });

  return {
    items: query.data?.data?.items ?? [],
    summary: query.data?.data?.summary ?? EMPTY_SUMMARY,
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useCreateStaffMember() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (payload: CreateStaffMemberPayload) => staffTeamService.create(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STAFF_TEAM_KEY });
    },
  });

  return {
    createMember: mutation.mutateAsync,
    isCreating: mutation.isPending,
    errorMessage: mutation.error instanceof Error ? mutation.error.message : null,
    resetError: mutation.reset,
  };
}

export function useUpdateStaffMember() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateStaffMemberPayload }) =>
      staffTeamService.update(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STAFF_TEAM_KEY });
    },
  });

  return {
    updateMember: mutation.mutateAsync,
    isUpdating: mutation.isPending,
    updatingId: mutation.variables?.id ?? null,
    errorMessage: mutation.error instanceof Error ? mutation.error.message : null,
    resetError: mutation.reset,
  };
}

export function useResetStaffPassword() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ResetStaffPasswordPayload }) =>
      staffTeamService.resetPassword(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STAFF_TEAM_KEY });
    },
  });

  return {
    resetPassword: mutation.mutateAsync,
    isResetting: mutation.isPending,
    errorMessage: mutation.error instanceof Error ? mutation.error.message : null,
    resetError: mutation.reset,
  };
}

export function useRevokeStaffSessions() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (id: string) => staffTeamService.revokeSessions(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STAFF_TEAM_KEY });
    },
  });

  return {
    revokeSessions: mutation.mutateAsync,
    isRevoking: mutation.isPending,
    errorMessage: mutation.error instanceof Error ? mutation.error.message : null,
    resetError: mutation.reset,
  };
}

export function useDeleteStaffMember() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (id: string) => staffTeamService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STAFF_TEAM_KEY });
    },
  });

  return {
    deleteMember: mutation.mutateAsync,
    isDeleting: mutation.isPending,
    errorMessage: mutation.error instanceof Error ? mutation.error.message : null,
    resetError: mutation.reset,
  };
}
