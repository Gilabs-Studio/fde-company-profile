export type RequestStatus =
  | 'inbox'
  | 'planned'
  | 'active'
  | 'in_review'
  | 'done'
  | 'parked'
  | 'cancelled';

export type RequestKind =
  | 'feature'
  | 'bug'
  | 'improvement'
  | 'integration'
  | 'question';

export type RequestPriority = 'low' | 'normal' | 'high' | 'urgent';

export type UIStyle =
  | 'clean'
  | 'modern'
  | 'maximal'
  | 'normal'
  | 'glassmorphic'
  | 'clay'
  | 'custom';

export type ColorThemePreset =
  | 'obsidian'
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet';

export type ColorTheme = ColorThemePreset | (string & {});

export type RoadmapItemStatus =
  | 'queued'
  | 'scheduled'
  | 'in_progress'
  | 'done'
  | 'cancelled';

export type RequestOrigin = 'self_service' | 'consultation';

export interface RoadmapItem {
  id: string;
  title: string;
  description?: string;
  kind?: RequestKind;
  status?: RoadmapItemStatus;
  priority_order: number;
  done: boolean;
  start_date?: string;
  end_date?: string;
  completion_note?: string;
  completed_at?: string;
  client_read_at?: string;
  proof_asset_id?: string;
  proof_asset_name?: string;
  proof_expires_at?: string;
}

export interface ReferenceMediaItem {
  asset_id: string;
  external_url?: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  group_label?: string;
  status?: 'active' | 'expired' | 'deleted';
  purged_at?: string;
  expires_at: string;
  db_purge_at: string;
  created_at?: string;
}

export interface RequestItem {
  id: string;
  org_id: string;
  org_name?: string;
  request_number: number;
  formatted_number?: string;
  title: string;
  description: string;
  acceptance_criteria: string;
  kind: RequestKind;
  priority: RequestPriority;
  ui_style?: UIStyle;
  ui_style_note?: string;
  color_theme?: ColorTheme;
  secondary_color?: ColorTheme;
  accent_color?: ColorTheme;
  estimated_duration?: string;
  developer_note?: string;
  target_start_date?: string;
  target_end_date?: string;
  client_reordered?: boolean;
  confirmed_at?: string | null;
  confirmed_by_name?: string;
  roadmap_items?: RoadmapItem[];
  reference_media?: ReferenceMediaItem[];
  status: RequestStatus;
  position: number;
  origin?: RequestOrigin;
  consultation_id?: string;
  original_problem_text?: string;
  version?: number;
  requested_by: string;
  requested_by_name: string;
  started_at?: string | null;
  done_at?: string | null;
  created_at: string;
  updated_at: string;
}

export type RequestItemAlias = RequestItem;
export type RequestDetail = RequestItem;

export interface ConfirmEstimatePayload {
  estimated_duration?: string;
  developer_note?: string;
  target_start_date?: string;
  target_end_date?: string;
  roadmap_items: RoadmapItem[];
  auto_plan?: boolean;
}

export interface CommentItem {
  id: string;
  org_id: string;
  request_id: string;
  body: string;
  author_id: string;
  author_name: string;
  is_internal: boolean;
  created_at: string;
}

export type RequestComment = CommentItem;

export interface StatusHistoryItem {
  id: string;
  org_id: string;
  request_id: string;
  from_status: RequestStatus;
  to_status: RequestStatus;
  actor_id: string;
  actor_name: string;
  changed_by_name?: string;
  actor_type: 'client' | 'staff';
  notes: string;
  created_at: string;
}

export type RequestStatusHistory = StatusHistoryItem;

export interface CapacityData {
  active_slots_used: number;
  active_slot_limit: number;
  available_slots?: number;
  status_counts: Record<RequestStatus, number>;
}

export type ServiceScope =
  | { client: true; staff?: false; orgId?: string }
  | { staff: true; client?: false; orgId: string };

export interface RequestFilterParams {
  status?: RequestStatus | 'all';
  kind?: RequestKind | 'all';
  priority?: RequestPriority | 'all';
  q?: string;
  search?: string;
  sort?: string;
  real_orgs?: boolean;
  unconfirmed?: boolean;
  exclude_cancelled?: boolean;
  scheduled?: boolean;
  from?: string;
  to?: string;
  page?: number;
  per_page?: number;
  view?: 'table' | 'board';
}

export interface PaginationMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  total_items: number;
}

export type ConsultationStatus =
  | 'draft'
  | 'requested'
  | 'submitted'
  | 'needs_clarification'
  | 'scheduled'
  | 'brief_ready'
  | 'converted'
  | 'cancelled';

export type ConsultationMode = 'call' | 'written';

export interface DiscoveryAttachment {
  asset_id: string;
  original_name: string;
  mime_type?: string;
  size_bytes?: number;
  expires_at?: string;
  db_purge_at?: string;
  uploaded_at?: string;
}

export interface DiscoveryProcessBlock {
  steps_story?: string;
  actors_roles?: string;
  tools_used?: string[];
  tools_used_other?: string;
  frequency?: string;
  duration_per_run?: string;
  people_involved?: string;
  bottleneck?: string;
  edge_cases?: string;
  sample_files?: DiscoveryAttachment[];
  sample_links?: string;
}

export interface DiscoveryAnswers {
  // Langkah A: Mengenal bisnis
  business_name?: string;
  brand_name?: string;
  business_entity?: string;
  industry?: string;
  what_you_sell?: string;
  branch_count?: string;
  main_location?: string;
  year_started?: string;
  employee_count?: string;
  monthly_transactions?: string;
  customer_type?: string;
  online_presence?: string;

  // Langkah B: Kontak dan pengambil keputusan
  contact_name_role?: string;
  decision_role?: string;
  preferred_channel?: string;
  preferred_contact_hours?: string;
  other_stakeholders?: string;
  budget_approver?: string;

  // Langkah C: Masalah dan tujuan
  main_problem?: string;
  problem_duration?: string;
  felt_impacts?: string[];
  estimated_monthly_loss?: string;
  expected_outcomes?: string[];
  success_metric?: string;
  previous_attempts?: string;
  trigger_now?: string;

  // Langkah D: Proses yang berjalan sekarang + modul industri
  selected_processes?: string[];
  process_details?: Record<string, DiscoveryProcessBlock>;
  industry_module?: Record<string, string>;
  other_details?: Record<string, string>;

  // Langkah E: Alat dan data yang sudah ada
  current_software?: string[];
  software_versions?: string;
  data_storage_locations?: string[];
  data_volume?: string;
  data_cleanliness?: string;
  exportable_csv?: string;
  has_api?: string;
  legacy_must_keep?: string;
  system_access_holder?: string;
  sample_data_files?: DiscoveryAttachment[];
  sample_data_links?: string;

  // Langkah F: Pengguna dan lingkungan kerja
  user_roles?: string[];
  user_count_per_role?: string;
  tech_comfort?: string;
  devices_used?: string[];
  work_locations?: string[];
  internet_condition?: string;
  offline_need?: string;
  interface_languages?: string[];

  // Langkah G: Kebutuhan fitur dan otomasi
  must_have_features?: string;
  nice_to_have_features?: string;
  expected_automations?: string[];
  special_business_rules?: string;
  required_reports?: string;
  required_integrations?: string;
  liked_reference_links?: string;

  // Langkah H: Batas penggunaan AI
  ai_experience?: string;
  ai_concerns?: string[];
  ai_allowed_actions?: string[];
  ai_forbidden_data?: string;

  // Langkah I: Data, keamanan, dan regulasi
  sensitive_data_types?: string[];
  regulatory_obligations?: string;
  access_boundaries?: string;
  audit_log_need?: string;
  data_residency?: string;
  data_retention_policy?: string;

  // Langkah J: Waktu, anggaran, dan kesiapan
  target_timeline?: string;
  timeline_reason?: string;
  fixed_date_event?: string;
  monthly_budget_range?: string;
  budget_approval_process?: string;
  daily_pic?: string;
  pic_weekly_hours?: string;
  tech_access_readiness?: string;
  training_need?: string;

  // Langkah K: Aset pendukung
  brand_assets_files?: DiscoveryAttachment[];
  brand_assets_links?: string;
  sop_documents?: DiscoveryAttachment[];
  voice_note_transcript?: string;
  process_screenshots_files?: DiscoveryAttachment[];
  process_screenshots_links?: string;
  competitor_references?: string;

  // Langkah L: Persetujuan
  consent_brief_usage?: boolean;
  consent_no_secrets?: boolean;
}

export interface ClarificationQuestion {
  id: string;
  step_key?: string;
  field_key?: string;
  question: string;
  reason: string;
  answer?: string;
  answered_at?: string;
}

export interface ClarificationRound {
  round: number;
  asked_by_name: string;
  asked_at: string;
  questions: ClarificationQuestion[];
  answered_at?: string;
}

export interface ConsultationItem {
  id: string;
  org_id: string;
  org_name?: string;
  consultation_number: number;
  formatted_number?: string;
  form_schema_version?: string;
  current_step?: string;
  discovery_answers?: DiscoveryAnswers;
  clarification_rounds?: ClarificationRound[];
  business_problem: string;
  desired_outcome: string;
  target_deadline?: string;
  preferred_mode: ConsultationMode;
  preferred_time_note?: string;
  scheduled_note?: string;
  brief_title?: string;
  brief_summary?: string;
  open_decisions?: string;
  acceptance_criteria?: string;
  preliminary_estimate?: string;
  proposed_roadmap?: RoadmapItem[];
  client_revision_note?: string;
  status: ConsultationStatus;
  converted_request_id?: string;
  requested_by: string;
  requested_by_name: string;
  handled_by_name?: string;
  submitted_at?: string;
  created_at: string;
  updated_at: string;
}

export interface SaveConsultationDraftPayload {
  form_schema_version?: string;
  current_step?: string;
  discovery_answers: DiscoveryAnswers;
}

export interface CreateConsultationPayload {
  business_problem?: string;
  desired_outcome?: string;
  target_deadline?: string;
  preferred_mode?: ConsultationMode;
  preferred_time_note?: string;
  form_schema_version?: string;
  current_step?: string;
  discovery_answers?: DiscoveryAnswers;
  save_as_draft?: boolean;
}

export interface ClarificationQuestionPayload {
  step_key?: string;
  field_key?: string;
  question: string;
  reason: string;
}

export interface RequestClarificationPayload {
  questions: ClarificationQuestionPayload[];
}

export interface AnswerClarificationPayload {
  answers: Record<string, string>;
}

export interface SubmitBriefPayload {
  scheduled_note?: string;
  brief_title: string;
  brief_summary: string;
  open_decisions?: string;
  acceptance_criteria?: string;
  preliminary_estimate: string;
  proposed_roadmap: RoadmapItem[];
}

export interface ApproveBriefResult {
  consultation: ConsultationItem;
  request: RequestItem;
}

export type ChangeRequestTargetType = 'project' | 'feature';
export type ChangeRequestAction = 'edit' | 'remove' | 'cancel';
export type ChangeRequestStatus = 'pending' | 'approved' | 'rejected';

export interface ChangeRequestItem {
  id: string;
  org_id: string;
  org_name?: string;
  request_id: string;
  request_title?: string;
  target_type: ChangeRequestTargetType;
  target_item_id?: string;
  target_title_snapshot: string;
  current_description_snapshot?: string;
  action: ChangeRequestAction;
  proposed_title?: string;
  proposed_description?: string;
  proposed_kind?: RequestKind | string;
  reason: string;
  status: ChangeRequestStatus;
  requested_by: string;
  requested_by_name: string;
  reviewed_by?: string;
  reviewed_by_name?: string;
  review_note?: string;
  created_at: string;
  reviewed_at?: string | null;
}

export interface CreateChangeRequestPayload {
  target_type: ChangeRequestTargetType;
  target_item_id?: string;
  action: ChangeRequestAction;
  proposed_title?: string;
  proposed_description?: string;
  proposed_kind?: string;
  reason: string;
}

export interface UpdateRoadmapItemPayload {
  title?: string;
  description?: string;
  kind?: string;
  status?: RoadmapItemStatus;
  expected_version?: number;
}
