import * as React from 'react';
import { useMutation } from '@tanstack/react-query';
import { authService } from '../services/auth.service';
import type { ForgotPasswordRequest } from '../types/auth.types';
import { ApiClientError } from '@/shared/lib/apiClient';

export function useForgotPassword() {
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (req: ForgotPasswordRequest) => authService.forgotPassword(req),
    onSuccess: (data) => {
      setErrorMessage(null);
      setSuccessMessage(
        data.message || 'Jika email terdaftar, instruksi reset kata sandi telah dikirimkan.'
      );
    },
    onError: (err: unknown) => {
      setSuccessMessage(null);
      if (err instanceof ApiClientError) {
        if (err.code === 'RATE_LIMITED' || err.status === 429) {
          setErrorMessage(
            'Terlalu banyak permintaan reset kata sandi. Silakan coba lagi nanti.'
          );
          return;
        }
        setErrorMessage(err.message || 'Gagal mengirim instruksi pemulihan kata sandi.');
      } else {
        setErrorMessage('Terjadi kesalahan koneksi. Silakan periksa jaringan Anda.');
      }
    },
  });

  const resetState = React.useCallback(() => {
    setSuccessMessage(null);
    setErrorMessage(null);
  }, []);

  return {
    sendResetLink: mutation.mutate,
    isLoading: mutation.isPending,
    isSuccess: !!successMessage,
    successMessage,
    errorMessage,
    resetState,
  };
}
