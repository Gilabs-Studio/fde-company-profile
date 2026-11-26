export type AssetCategory = 'source_code' | 'feature_proof' | 'client_reference';
export type AssetStatus = 'active' | 'expired';
export type ClientFolderActivityFilter = 'all' | 'active' | 'has_files' | 'inactive';
export type ClientFolderSort = 'recent' | 'files' | 'name';

export interface AssetRetentionPolicy {
  media_retention_days: number;
  source_retention_days: number;
  db_retention_days: number;
}

export interface CloudBucketUsage {
  provider: string;
  object_count: number;
  total_bytes: number;
}

export interface AssetItem {
  id: string;
  org_id: string;
  org_name_snapshot?: string;
  request_ref?: string;
  request_title_snapshot?: string;
  roadmap_item_ref?: string;
  roadmap_item_title_snapshot?: string;
  category: AssetCategory;
  version_label?: string;
  note?: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  original_size_bytes: number;
  width?: number;
  height?: number;
  uploaded_by_id: string;
  uploaded_by_name: string;
  uploaded_by_role: 'client' | 'staff';
  status: AssetStatus;
  expires_at: string;
  purged_at?: string | null;
  db_purge_at: string;
  created_at: string;
}

export interface AssetFolderSummary {
  key: string;
  label: string;
  org_id?: string;
  org_name?: string;
  org_slug?: string;
  org_status?: string;
  request_ref?: string;
  item_count: number;
  active_count?: number;
  total_bytes: number;
  latest_at?: string | null;
}

export interface ClientFolderItem {
  org_id: string;
  label: string;
  slug?: string;
  is_active: boolean;
  item_count: number;
  total_bytes: number;
  latest_at?: string | null;
  plan_name?: string;
}

export interface AssetStorageSummary {
  policy: AssetRetentionPolicy;
  cloud_storage?: CloudBucketUsage | null;
  active_bytes: number;
  saved_bytes: number;
  total_count: number;
  active_count: number;
  expired_count: number;
  counts_by_category: Record<string, number>;
  bytes_by_category: Record<string, number>;
  org_folders: AssetFolderSummary[];
  project_folders: AssetFolderSummary[];
}

export interface AssetFilterParams {
  org_id?: string;
  category?: AssetCategory | 'all';
  status?: AssetStatus | 'all';
  request_ref?: string;
  q?: string;
  page?: number;
  per_page?: number;
}

export interface UploadAssetPayload {
  file: File;
  category: AssetCategory;
  org_id?: string;
  request_ref?: string;
  request_title_snapshot?: string;
  roadmap_item_ref?: string;
  roadmap_item_title_snapshot?: string;
  version_label?: string;
  note?: string;
}
