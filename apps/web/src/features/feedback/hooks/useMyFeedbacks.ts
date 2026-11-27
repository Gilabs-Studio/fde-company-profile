import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { feedbackService } from "../services/feedback.service";

export function useMyFeedbacks(page = 1, options?: { enabled?: boolean }) {
  const query = useQuery({
    queryKey: ["feedback", "mine", page],
    queryFn: () => feedbackService.getMyFeedbacks(page, 10),
    enabled: options?.enabled ?? true,
    placeholderData: keepPreviousData,
  });

  return {
    feedbacks: query.data?.data ?? [],
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
