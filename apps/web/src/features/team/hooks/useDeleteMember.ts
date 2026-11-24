import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { teamService } from '../services/team.service';
import { ApiClientError } from '@/shared/lib/apiClient';
import { useToast } from '@/shared/ui/toast';

export function useDeleteMember() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (memberId: string) => teamService.deleteMember(memberId),
    onSuccess: () => {
      setErrorMessage(null);
      toast({
        title: 'Anggota Dihapus',
        description: 'Anggota telah dikeluarkan dari tim organisasi.',
        type: 'success',
      });
      queryClient.invalidateQueries({ queryKey: ['team', 'members'] });
    },
    onError: (err: unknown) => {
      let msg = 'Gagal menghapus anggota tim.';
      if (err instanceof ApiClientError) {
        if (err.status === 409 || err.message.includes('Pemilik terakhir')) {
          msg = 'Pemilik terakhir tidak dapat dihapus dari organisasi.';
        } else {
          msg = err.message || msg;
        }
      }
      setErrorMessage(msg);
      toast({
        title: 'Gagal Menghapus Anggota',
        description: msg,
        type: 'error',
      });
    },
  });

  const clearError = React.useCallback(() => {
    setErrorMessage(null);
  }, []);

  return {
    deleteMember: mutation.mutate,
    isDeleting: mutation.isPending,
    isSuccess: mutation.isSuccess,
    errorMessage,
    clearError,
  };
}
