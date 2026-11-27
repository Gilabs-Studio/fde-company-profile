import { apiClient, type ApiMeta } from "@/shared/lib/apiClient";
import type {
  CreateFeedbackPayload,
  FeedbackFilterParams,
  FeedbackItem,
  FeedbackStatus,
  FeedbackSummary,
} from "../types/feedback.types";

export const feedbackService = {
  async createFeedback(payload: CreateFeedbackPayload): Promise<FeedbackItem> {
    const res = await apiClient<FeedbackItem>("/api/v1/feedback", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async getMyFeedbacks(
    page = 1,
    perPage = 10
  ): Promise<{ data: FeedbackItem[]; meta?: ApiMeta }> {
    return apiClient<FeedbackItem[]>("/api/v1/feedback/mine", {
      params: { page, per_page: perPage },
    });
  },

  async getStaffSummary(): Promise<FeedbackSummary> {
    const res = await apiClient<FeedbackSummary>("/api/v1/staff/feedbacks/summary");
    return res.data;
  },

  async getStaffFeedbacks(
    params: FeedbackFilterParams = {}
  ): Promise<{ data: FeedbackItem[]; meta?: ApiMeta }> {
    return apiClient<FeedbackItem[]>("/api/v1/staff/feedbacks", {
      params: {
        status: params.status || "all",
        category: params.category || "all",
        q: params.q || undefined,
        page: params.page ?? 1,
        per_page: params.per_page ?? 20,
      },
    });
  },

  async updateStaffFeedbackStatus(
    id: string,
    status: FeedbackStatus
  ): Promise<FeedbackItem> {
    const res = await apiClient<FeedbackItem>(`/api/v1/staff/feedbacks/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    return res.data;
  },
};
