import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { teamService } from '../services/team.service';
import type { UpdateRoleRequest } from '../types/team.types';
import { ApiClientError } from '@/shared/lib/apiClient';
import { useToast } from '@/shared/ui/toast';

export function useUpdateMemberRole() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (req: UpdateRoleRequest) => teamService.updateMemberRole(req),
    onSuccess: () => {
      setErrorMessage(null);
      toast({
        title: 'Peran Diperbarui',
        description: 'Peran anggota berhasil diubah.',
        type: 'success',
      });
      queryClient.invalidateQueries({ queryKey: ['team', 'members'] });
    },
    onError: (err: unknown) => {
      let msg = 'Gagal mengubah peran anggota.';
      if (err instanceof ApiClientError) {
        if (err.status === 409 || err.message.includes('minimal satu pemilik')) {
          msg = 'Organisasi wajib memiliki minimal satu pemilik.';
        } else {
          msg = err.message || msg;
        }
      }
      setErrorMessage(msg);
      toast({
        title: 'Perubahan Ditolak',
        description: msg,
        type: 'error',
      });
    },
  });

  const clearError = React.useCallback(() => {
    setErrorMessage(null);
  }, []);

  return {
    updateRole: mutation.mutate,
    isUpdating: mutation.isPending,
    isSuccess: mutation.isSuccess,
    errorMessage,
    clearError,
  };
}
