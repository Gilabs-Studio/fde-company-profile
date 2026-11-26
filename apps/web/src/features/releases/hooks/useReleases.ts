import { useQuery } from "@tanstack/react-query";
import { releasesService } from "../services/releases.service";
import type { ReleaseScope, Release } from "../types/releases.types";

export function useReleases(
  scope: ReleaseScope = { scope: "client" },
  page = 1,
  perPage = 10,
  options?: { enabled?: boolean }
) {
  const query = useQuery({
    queryKey: ["releases", scope, page, perPage],
    queryFn: () => releasesService.list(scope, page, perPage),
    enabled: options?.enabled ?? true,
  });

  return {
    releases: (query.data?.data ?? []) as Release[],
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export function useReleaseDetail(scope: ReleaseScope = { scope: "client" }, id: string) {
  const query = useQuery({
    queryKey: ["release", scope, id],
    queryFn: () => releasesService.get(scope, id),
    enabled: Boolean(id),
  });

  return {
    release: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
