export type FeedbackCategory = "saran" | "bug" | "pengalaman" | "lainnya";
export type FeedbackStatus = "unread" | "read";

export interface FeedbackItem {
  id: string;
  org_id: string;
  org_name_snapshot: string;
  user_id: string;
  user_name_snapshot: string;
  user_email_snapshot: string;
  user_role_snapshot: string;
  category: FeedbackCategory | string;
  message: string;
  status: FeedbackStatus | string;
  read_at?: string | null;
  created_at: string;
}

export interface FeedbackSummary {
  unread_count: number;
  total_count: number;
}

export interface CreateFeedbackPayload {
  category: FeedbackCategory;
  message: string;
}

export interface FeedbackFilterParams {
  status?: FeedbackStatus | "all";
  category?: FeedbackCategory | "all";
  q?: string;
  page?: number;
  per_page?: number;
}
