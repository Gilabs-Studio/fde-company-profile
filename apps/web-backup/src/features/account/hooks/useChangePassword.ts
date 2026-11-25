import * as React from 'react';
import { useMutation } from '@tanstack/react-query';
import { accountService } from '../services/account.service';
import type { ChangePasswordRequest } from '../types/account.types';
import { ApiClientError } from '@/shared/lib/apiClient';
import { useToast } from '@/shared/ui/toast';

export function useChangePassword() {
  const { toast } = useToast();
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (req: ChangePasswordRequest) => accountService.changePassword(req),
    onSuccess: (data) => {
      setErrorMessage(null);
      const msg = data.message || 'Kata sandi berhasil diperbarui.';
      setSuccessMessage(msg);
      toast({
        title: 'Kata Sandi Diperbarui',
        description: msg,
        type: 'success',
      });
    },
    onError: (err: unknown) => {
      setSuccessMessage(null);
      if (err instanceof ApiClientError) {
        if (err.message.includes('tidak sesuai') || err.status === 400) {
          setErrorMessage('Kata sandi saat ini tidak sesuai.');
          toast({
            title: 'Gagal Mengubah Kata Sandi',
            description: 'Kata sandi saat ini tidak sesuai.',
            type: 'error',
          });
          return;
        }
        setErrorMessage(err.message || 'Gagal mengubah kata sandi.');
      } else {
        setErrorMessage('Terjadi kesalahan koneksi.');
      }
      toast({
        title: 'Gagal',
        description: 'Tidak dapat mengubah kata sandi.',
        type: 'error',
      });
    },
  });

  return {
    changePassword: mutation.mutate,
    isLoading: mutation.isPending,
    isSuccess: mutation.isSuccess,
    successMessage,
    errorMessage,
  };
}
