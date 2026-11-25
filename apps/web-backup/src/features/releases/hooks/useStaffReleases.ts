import { useMutation, useQueryClient } from '@tanstack/react-query';
import { releasesService } from '../services/releases.service';
import type { CreateReleaseDTO, UpdateReleaseDTO } from '../types/releases.types';

export function useCreateRelease() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orgId, payload }: { orgId: string; payload: CreateReleaseDTO }) =>
      releasesService.create(orgId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['releases'] });
    },
  });
}

export function useUpdateRelease() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateReleaseDTO }) =>
      releasesService.update(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['releases'] });
      queryClient.invalidateQueries({ queryKey: ['release', variables.id] });
    },
  });
}

export function usePublishRelease() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => releasesService.publish(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['releases'] });
      queryClient.invalidateQueries({ queryKey: ['release', id] });
    },
  });
}
