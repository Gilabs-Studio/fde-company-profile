import { useMutation, useQueryClient } from "@tanstack/react-query";
import { feedbackService } from "../services/feedback.service";
import type { FeedbackStatus } from "../types/feedback.types";

export function useUpdateFeedbackStatus() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: FeedbackStatus }) =>
      feedbackService.updateStaffFeedbackStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["feedback"] });
    },
  });

  return {
    updateStatus: mutation.mutateAsync,
    isUpdating: mutation.isPending,
    updatingId: mutation.variables?.id ?? null,
    errorMessage: mutation.error instanceof Error ? mutation.error.message : null,
  };
}
