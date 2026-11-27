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

export interface RoadmapItem {
  id: string;
  title: string;
  description?: string;
  kind?: RequestKind;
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
  original_name: string;
  mime_type: string;
  size_bytes: number;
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
