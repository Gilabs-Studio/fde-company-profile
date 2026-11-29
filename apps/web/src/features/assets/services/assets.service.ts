import { apiClient, type ApiMeta } from '@/shared/lib/apiClient';
import {
  compressImageToHDWebP,
  prepareClientReferenceFile,
  validateArchiveFile,
} from '@/shared/lib/mediaCompression';
import type {
  AssetFilterParams,
  AssetItem,
  AssetStorageSummary,
  UploadAssetPayload,
} from '../types/assets.types';

export const assetsService = {
  async listAssets(
    params: AssetFilterParams,
    isStaff: boolean
  ): Promise<{ data: AssetItem[]; meta?: ApiMeta }> {
    const endpoint = isStaff ? '/api/v1/staff/assets' : '/api/v1/assets';
    return apiClient<AssetItem[]>(endpoint, {
      params: {
        org_id: isStaff && params.org_id ? params.org_id : undefined,
        category: params.category && params.category !== 'all' ? params.category : undefined,
        status: params.status && params.status !== 'all' ? params.status : undefined,
        request_ref: params.request_ref || undefined,
        q: params.q?.trim() || undefined,
        page: params.page,
        per_page: params.per_page,
      },
    });
  },

  async getSummary(isStaff: boolean, orgId?: string): Promise<AssetStorageSummary> {
    const endpoint = isStaff ? '/api/v1/staff/assets/summary' : '/api/v1/assets/summary';
    const res = await apiClient<AssetStorageSummary>(endpoint, {
      params: isStaff && orgId ? { org_id: orgId } : undefined,
    });
    return res.data;
  },

  async uploadAsset(payload: UploadAssetPayload, isStaff: boolean): Promise<AssetItem> {
    let preparedFile = payload.file;
    if (payload.category === 'source_code') {
      await validateArchiveFile(payload.file);
    } else if (payload.category === 'client_reference') {
      const prepared = await prepareClientReferenceFile(payload.file);
      preparedFile = prepared.file;
    } else {
      const prepared = await compressImageToHDWebP(payload.file);
      preparedFile = prepared.file;
    }

    const formData = new FormData();
    formData.append('file', preparedFile);
    formData.append('category', payload.category);
    if (isStaff && payload.org_id) {
      formData.append('org_id', payload.org_id);
    }
    if (payload.request_ref) formData.append('request_ref', payload.request_ref);
    if (payload.request_title_snapshot) {
      formData.append('request_title_snapshot', payload.request_title_snapshot);
    }
    if (payload.roadmap_item_ref) formData.append('roadmap_item_ref', payload.roadmap_item_ref);
    if (payload.roadmap_item_title_snapshot) {
      formData.append('roadmap_item_title_snapshot', payload.roadmap_item_title_snapshot);
    }
    if (payload.version_label) formData.append('version_label', payload.version_label.trim());
    if (payload.note) formData.append('note', payload.note.trim());

    const endpoint = isStaff ? '/api/v1/staff/assets' : '/api/v1/assets';
    const res = await apiClient<AssetItem>(endpoint, {
      method: 'POST',
      body: formData,
    });
    return res.data;
  },

  async expireAssetNow(assetId: string): Promise<AssetItem> {
    const res = await apiClient<AssetItem>(`/api/v1/staff/assets/${assetId}`, {
      method: 'DELETE',
    });
    return res.data;
  },

  getContentUrl(assetId: string, isStaff: boolean): string {
    return isStaff
      ? `/api/v1/staff/assets/${assetId}/content`
      : `/api/v1/assets/${assetId}/content`;
  },
};
