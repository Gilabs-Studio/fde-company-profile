export type SenderRole = 'client' | 'staff';

export interface WorkspaceMessageAttachment {
  asset_id: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  category: string;
  version_label?: string;
  expires_at: string;
  db_purge_at: string;
}

export interface WorkspaceMessage {
  id: string;
  org_id: string;
  channel: string;
  request_ref: string;
  request_title_snapshot: string;
  sender_id: string;
  sender_name: string;
  sender_role: SenderRole;
  body: string;
  attachments?: WorkspaceMessageAttachment[];
  created_at: string;
}

export interface WorkspaceThreadSummary {
  channel: string;
  request_ref: string;
  request_title_snapshot: string;
  last_message: string;
  last_sender_name: string;
  last_message_at: string;
  message_count: number;
}

export interface WorkspaceOrgSummary {
  org_id: string;
  name: string;
  slug: string;
  active_slot_limit: number;
  message_count: number;
  last_message_at?: string | null;
}

export type WorkspaceRoadmapKind =
  | 'feature'
  | 'bug'
  | 'improvement'
  | 'integration'
  | 'question';

export interface WorkspaceRoadmapItem {
  id: string;
  title: string;
  description?: string;
  kind?: WorkspaceRoadmapKind;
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

export interface WorkspaceReferenceMediaItem {
  asset_id: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  expires_at: string;
  db_purge_at: string;
  created_at?: string;
}

export interface WorkspaceRequestSummary {
  id: string;
  org_id?: string;
  org_name?: string;
  request_number: number;
  formatted_number?: string;
  title: string;
  description: string;
  kind: string;
  priority: string;
  ui_style?: string;
  ui_style_note?: string;
  color_theme?: string;
  secondary_color?: string;
  accent_color?: string;
  estimated_duration?: string;
  developer_note?: string;
  target_start_date?: string;
  target_end_date?: string;
  client_reordered?: boolean;
  confirmed_at?: string | null;
  confirmed_by_name?: string;
  roadmap_items?: WorkspaceRoadmapItem[];
  reference_media?: WorkspaceReferenceMediaItem[];
  status: string;
  requested_by_name: string;
  created_at: string;
  updated_at?: string;
}

export interface WorkspaceConfirmEstimateInput {
  estimated_duration?: string;
  developer_note?: string;
  target_start_date?: string;
  target_end_date?: string;
  roadmap_items: WorkspaceRoadmapItem[];
  auto_plan?: boolean;
}

export type StreamConnectionStatus = 'connecting' | 'connected' | 'reconnecting';
