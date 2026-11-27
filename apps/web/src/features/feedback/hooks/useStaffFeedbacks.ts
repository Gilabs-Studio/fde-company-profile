import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { feedbackService } from "../services/feedback.service";
import type { FeedbackFilterParams } from "../types/feedback.types";

export function useStaffFeedbackSummary(options?: { enabled?: boolean }) {
  const query = useQuery({
    queryKey: ["feedback", "staff", "summary"],
    queryFn: () => feedbackService.getStaffSummary(),
    enabled: options?.enabled ?? true,
  });

  return {
    summary: query.data ?? { unread_count: 0, total_count: 0 },
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useStaffFeedbacks(
  filters: FeedbackFilterParams,
  options?: { enabled?: boolean }
) {
  const query = useQuery({
    queryKey: ["feedback", "staff", "list", filters],
    queryFn: () => feedbackService.getStaffFeedbacks(filters),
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
