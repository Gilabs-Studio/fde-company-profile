export type NotificationCategory =
  | "chat"
  | "request"
  | "asset"
  | "release"
  | "billing"
  | "feedback"
  | "maintenance"
  | "system";

export interface InAppNotification {
  id: string;
  recipient_user_id: string;
  org_id: string;
  org_name_snapshot: string;
  category: NotificationCategory;
  group_key: string;
  unread_count: number;
  title: string;
  body_preview: string;
  target_url: string;
  actor_name: string;
  read_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationSummary {
  unread_count: number;
  unread_messages_count: number;
  by_category: Record<string, number>;
  unread_by_group: Record<string, number>;
}

export interface NotificationListParams {
  status?: "unread" | "all";
  category?: NotificationCategory | "all";
  org_id?: string;
  q?: string;
  page?: number;
  per_page?: number;
}

export interface NotificationOrgOption {
  org_id: string;
  name: string;
}
