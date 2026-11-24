import { useQuery } from '@tanstack/react-query';
import { releasesService } from '../services/releases.service';
import type { ReleaseScope } from '../types/releases.types';

export function useReleases(scope: ReleaseScope, page = 1, perPage = 10) {
  return useQuery({
    queryKey: ['releases', scope, page, perPage],
    queryFn: () => releasesService.list(scope, page, perPage),
  });
}

export function useReleaseDetail(scope: ReleaseScope, id: string) {
  return useQuery({
    queryKey: ['release', scope, id],
    queryFn: () => releasesService.get(scope, id),
    enabled: Boolean(id),
  });
}
