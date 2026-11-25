import * as React from 'react';
import { useMutation } from '@tanstack/react-query';
import { authService } from '../services/auth.service';
import type { ResetPasswordRequest } from '../types/auth.types';
import { ApiClientError } from '@/shared/lib/apiClient';

export function useResetPassword() {
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (req: ResetPasswordRequest) => authService.resetPassword(req),
    onSuccess: (data) => {
      setErrorMessage(null);
      setSuccessMessage(
        data.message ||
          'Kata sandi berhasil diatur ulang. Silakan masuk dengan kata sandi baru Anda.'
      );
    },
    onError: (err: unknown) => {
      setSuccessMessage(null);
      if (err instanceof ApiClientError) {
        if (err.code === 'BAD_REQUEST' || err.status === 400) {
          setErrorMessage(
            'Tautan reset kata sandi tidak valid atau telah kedaluwarsa.'
          );
          return;
        }
        setErrorMessage(err.message || 'Gagal mengatur ulang kata sandi.');
      } else {
        setErrorMessage('Terjadi kesalahan koneksi. Silakan periksa jaringan Anda.');
      }
    },
  });

  return {
    resetPassword: mutation.mutate,
    isLoading: mutation.isPending,
    isSuccess: !!successMessage,
    successMessage,
    errorMessage,
  };
}
