import { useMutation, useQueryClient } from '@tanstack/react-query';
import { requestService } from '../services/request.service';
import type { ServiceScope } from '../types/request.types';
import { ApiClientError } from '@/shared/lib/apiClient';

export function useTransitionRequest(scope?: ServiceScope) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({
      id,
      toStatus,
      notes,
    }: {
      id: string;
      toStatus: string;
      notes?: string;
    }) => requestService.transitionRequest(id, toStatus, notes, scope),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['request', updated.id] });
      queryClient.invalidateQueries({ queryKey: ['request-history', updated.id] });
      queryClient.invalidateQueries({ queryKey: ['capacity'] });
    },
  });

  const isSlotFull =
    mutation.error instanceof ApiClientError &&
    mutation.error.code === 'BACKLOG_SLOT_FULL';

  let errorMessage: string | null = null;
  if (mutation.error) {
    if (isSlotFull) {
      errorMessage =
        'Kapasitas task aktif organisasi Anda sedang penuh. Tunggu hingga task aktif selesai atau hubungi kami untuk menambah kuota.';
    } else if (mutation.error instanceof ApiClientError) {
      errorMessage = mutation.error.message;
    } else {
      errorMessage = 'Gagal memperbarui status request. Silakan coba kembali.';
    }
  }

  return {
    transitionStatus: mutation.mutateAsync,
    transitionRequest: mutation.mutateAsync,
    isTransitioning: mutation.isPending,
    isSuccess: mutation.isSuccess,
    isSlotFull,
    errorMessage,
    error: mutation.error,
    reset: mutation.reset,
  };
}
