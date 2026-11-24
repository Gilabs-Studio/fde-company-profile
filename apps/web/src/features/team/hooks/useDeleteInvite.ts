import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { teamService } from '../services/team.service';
import { ApiClientError } from '@/shared/lib/apiClient';
import { useToast } from '@/shared/ui/toast';

export function useDeleteInvite() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (inviteId: string) => teamService.deleteInvite(inviteId),
    onSuccess: () => {
      setErrorMessage(null);
      toast({
        title: 'Undangan Dibatalkan',
        description: 'Tautan undangan telah dibatalkan.',
        type: 'success',
      });
      queryClient.invalidateQueries({ queryKey: ['team', 'members'] });
    },
    onError: (err: unknown) => {
      let msg = 'Gagal membatalkan undangan.';
      if (err instanceof ApiClientError) {
        msg = err.message || msg;
      }
      setErrorMessage(msg);
      toast({
        title: 'Gagal',
        description: msg,
        type: 'error',
      });
    },
  });

  const clearError = React.useCallback(() => {
    setErrorMessage(null);
  }, []);

  return {
    deleteInvite: mutation.mutate,
    isDeleting: mutation.isPending,
    isSuccess: mutation.isSuccess,
    errorMessage,
    clearError,
  };
}
