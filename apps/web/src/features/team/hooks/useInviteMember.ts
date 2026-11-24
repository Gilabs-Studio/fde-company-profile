import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { teamService } from '../services/team.service';
import type { InviteMemberRequest } from '../types/team.types';
import { ApiClientError } from '@/shared/lib/apiClient';
import { useToast } from '@/shared/ui/toast';

export function useInviteMember() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (req: InviteMemberRequest) => teamService.inviteMember(req),
    onSuccess: (data) => {
      setErrorMessage(null);
      toast({
        title: 'Undangan Terkirim',
        description: `Undangan berhasil dikirimkan ke ${data.email}.`,
        type: 'success',
      });
      queryClient.invalidateQueries({ queryKey: ['team', 'members'] });
    },
    onError: (err: unknown) => {
      let msg = 'Gagal mengirimkan undangan tim.';
      if (err instanceof ApiClientError) {
        msg = err.message || msg;
      }
      setErrorMessage(msg);
      toast({
        title: 'Gagal Mengundang',
        description: msg,
        type: 'error',
      });
    },
  });

  const clearError = React.useCallback(() => {
    setErrorMessage(null);
  }, []);

  return {
    inviteMember: mutation.mutate,
    isInviting: mutation.isPending,
    isSuccess: mutation.isSuccess,
    errorMessage,
    clearError,
  };
}
