import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { assetsService } from '../services/assets.service';
import type { AssetFilterParams, UploadAssetPayload } from '../types/assets.types';

export function useAssets(
  params: AssetFilterParams,
  isStaff: boolean,
  options?: { enabled?: boolean }
) {
  const query = useQuery({
    queryKey: ['assets', 'list', isStaff ? 'staff' : 'client', params],
    queryFn: () => assetsService.listAssets(params, isStaff),
    enabled: options?.enabled ?? true,
    placeholderData: keepPreviousData,
  });

  return {
    assets: query.data?.data ?? [],
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export function useAssetsSummary(
  isStaff: boolean,
  orgId?: string,
  options?: { enabled?: boolean }
) {
  const query = useQuery({
    queryKey: ['assets', 'summary', isStaff ? 'staff' : 'client', orgId ?? ''],
    queryFn: () => assetsService.getSummary(isStaff, orgId),
    enabled: options?.enabled ?? true,
  });

  return {
    summary: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useUploadAsset(isStaff: boolean) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (payload: UploadAssetPayload) => assetsService.uploadAsset(payload, isStaff),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });

  return {
    uploadAsset: mutation.mutateAsync,
    isUploading: mutation.isPending,
    uploadError: mutation.error instanceof Error ? mutation.error.message : null,
  };
}

export function useExpireAsset() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (assetId: string) => assetsService.expireAssetNow(assetId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });

  return {
    expireAsset: mutation.mutateAsync,
    isExpiring: mutation.isPending,
  };
}
