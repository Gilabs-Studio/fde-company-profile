import { z } from "zod";

export const staffActivityPeriodSchema = z.object({
  mode: z.string(),
  from_date: z.string(),
  to_date: z.string(),
  label: z.string(),
});

export const staffActivitySummarySchema = z.object({
  total_actions: z.number(),
  features_shipped: z.number(),
  estimates_and_reviews: z.number(),
  consultations_and_changes: z.number(),
  maintenance_actions: z.number(),
});

export const staffActivityDeveloperSummarySchema = z.object({
  actor_id: z.string(),
  actor_name: z.string(),
  actor_email: z.string(),
  actor_role: z.string(),
  total_actions: z.number(),
  features_shipped: z.number(),
  estimates_confirmed: z.number(),
  reviews_submitted: z.number(),
  consultations_handled: z.number(),
  maintenance_actions: z.number(),
});

export const staffActorOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  staff_role: z.string(),
});

export const staffActivityItemSchema = z.object({
  id: z.string(),
  actor_id: z.string(),
  actor_name: z.string(),
  actor_email: z.string(),
  actor_role: z.string(),
  org_id: z.string(),
  org_name: z.string(),
  module: z.string(),
  action: z.string(),
  action_label: z.string(),
  project_ref: z.string(),
  project_number: z.string(),
  project_title: z.string(),
  item_ref: z.string(),
  item_title: z.string(),
  item_kind: z.string(),
  priority: z.string(),
  context_preview: z.string(),
  outcome_preview: z.string(),
  created_at: z.string(),
});

export const staffActivityListResponseSchema = z.object({
  period: staffActivityPeriodSchema,
  summary: staffActivitySummarySchema,
  developers: z.array(staffActivityDeveloperSummarySchema),
  staff_options: z.array(staffActorOptionSchema),
  items: z.array(staffActivityItemSchema),
});
