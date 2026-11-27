import * as React from 'react';
import { useMutation } from '@tanstack/react-query';
import { accountService } from '../services/account.service';
import type { UpdateProfileRequest } from '../types/account.types';
import { useSession } from '@/app/session';
import { useToast } from '@/shared/ui/toast';

export function useProfile() {
  const session = useSession();
  const { toast } = useToast();
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (req: UpdateProfileRequest) => accountService.updateProfile(req),
    onSuccess: (data) => {
      setErrorMessage(null);
      setSuccessMessage('Profil Anda berhasil diperbarui.');
      toast({
        title: 'Profil Diperbarui',
        description: 'Nama profil Anda berhasil disimpan.',
        type: 'success',
      });
      // Sinkronkan ke session context
      if (session.user) {
        session.loginStub(
          { ...session.user, name: data.name, whatsapp: data.whatsapp ?? session.user.whatsapp },
          session.organization!,
          session.permissions
        );
      }
    },
    onError: (err: unknown) => {
      setSuccessMessage(null);
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui profil.';
      setErrorMessage(msg);
      toast({
        title: 'Gagal Memperbarui',
        description: msg,
        type: 'error',
      });
    },
  });

  return {
    user: session.user,
    updateProfile: mutation.mutate,
    isLoading: mutation.isPending,
    successMessage,
    errorMessage,
  };
}
