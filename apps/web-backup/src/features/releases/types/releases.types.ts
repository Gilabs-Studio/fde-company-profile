export type ReleaseKind = 'feature' | 'improvement' | 'bugfix';
export type ReleaseStatus = 'draft' | 'published';

export interface ReleaseItem {
  id: string;
  release_id: string;
  org_id: string;
  request_ref?: string;
  title_snapshot: string;
  kind: ReleaseKind;
  note?: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Release {
  id: string;
  org_id: string;
  title: string;
  summary: string;
  period_start: string;
  period_end: string;
  status: ReleaseStatus;
  published_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  items?: ReleaseItem[];
}

export type ReleaseScope =
  | { scope: 'client' }
  | { scope: 'staff'; orgId: string };

export interface CreateReleaseItemDTO {
  request_ref?: string;
  title_snapshot: string;
  kind: ReleaseKind;
  note?: string;
  sort_order?: number;
}

export interface CreateReleaseDTO {
  title: string;
  summary: string;
  period_start: string;
  period_end: string;
  items: CreateReleaseItemDTO[];
}

export interface UpdateReleaseItemDTO {
  id?: string;
  request_ref?: string;
  title_snapshot?: string;
  kind?: ReleaseKind;
  note?: string;
  sort_order?: number;
}

export interface UpdateReleaseDTO {
  title?: string;
  summary?: string;
  period_start?: string;
  period_end?: string;
  items?: UpdateReleaseItemDTO[];
}
