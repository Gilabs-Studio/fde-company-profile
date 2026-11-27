import { useMutation, useQueryClient } from "@tanstack/react-query";
import { feedbackService } from "../services/feedback.service";
import type { CreateFeedbackPayload } from "../types/feedback.types";

export function useCreateFeedback() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (payload: CreateFeedbackPayload) =>
      feedbackService.createFeedback(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["feedback"] });
    },
  });

  return {
    submitFeedback: mutation.mutateAsync,
    isSubmitting: mutation.isPending,
    errorMessage: mutation.error instanceof Error ? mutation.error.message : null,
  };
}
