export type ActivityPeriodMode = "this_month" | "last_month" | "this_year" | "custom";

export type ActivityCategoryFilter =
  | "all"
  | "shipped"
  | "accept_review"
  | "consultation_scope"
  | "maintenance";

export interface StaffActivityPeriodInfo {
  mode: string;
  from_date: string;
  to_date: string;
  label: string;
}

export interface StaffActivitySummary {
  total_actions: number;
  features_shipped: number;
  estimates_and_reviews: number;
  consultations_and_changes: number;
  maintenance_actions: number;
}

export interface StaffActivityDeveloperSummary {
  actor_id: string;
  actor_name: string;
  actor_email: string;
  actor_role: string;
  total_actions: number;
  features_shipped: number;
  estimates_confirmed: number;
  reviews_submitted: number;
  consultations_handled: number;
  maintenance_actions: number;
}

export interface StaffActorOption {
  id: string;
  name: string;
  email: string;
  staff_role: string;
}

export interface StaffActivityItem {
  id: string;
  actor_id: string;
  actor_name: string;
  actor_email: string;
  actor_role: string;
  org_id: string;
  org_name: string;
  module: string;
  action: string;
  action_label: string;
  project_ref: string;
  project_number: string;
  project_title: string;
  item_ref: string;
  item_title: string;
  item_kind: string;
  priority: string;
  context_preview: string;
  outcome_preview: string;
  created_at: string;
}

export interface StaffActivityListResponse {
  period: StaffActivityPeriodInfo;
  summary: StaffActivitySummary;
  developers: StaffActivityDeveloperSummary[];
  staff_options: StaffActorOption[];
  items: StaffActivityItem[];
}

export interface StaffActivityListParams {
  period?: ActivityPeriodMode;
  from?: string;
  to?: string;
  actor_id?: string;
  module?: string;
  category?: ActivityCategoryFilter;
  q?: string;
  page?: number;
  per_page?: number;
}
