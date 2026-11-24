import * as React from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authService } from '../services/auth.service';
import type { LoginCredentials } from '../types/auth.types';
import { useSession, sanitizeReturnUrl } from '@/app/session';
import { ApiClientError } from '@/shared/lib/apiClient';

export function useLogin() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const session = useSession();
  const [authError, setAuthError] = React.useState<string | null>(null);

  const rawReturnUrl = searchParams.get('return_url') || searchParams.get('redirect');
  const returnUrl = sanitizeReturnUrl(rawReturnUrl, '/');

  const mutation = useMutation({
    mutationFn: (credentials: LoginCredentials) => authService.login(credentials),
    onSuccess: (data) => {
      setAuthError(null);
      // Sinkronkan status sesi aktif
      session.loginStub(
        data.user,
        data.org ?? {
          id: '',
          name: 'Organisasi Internal',
          slug: 'internal',
          status: 'active',
          active_slot_limit: 1,
        },
        data.permissions
      );
      // Navigasi ke jalur internal yang aman
      navigate(returnUrl, { replace: true });
    },
    onError: (err: unknown) => {
      if (err instanceof ApiClientError) {
        if (err.code === 'AUTH_INVALID_CREDENTIALS' || err.status === 401) {
          setAuthError('Email atau kata sandi tidak valid.');
          // Fokus otomatis ke input password sesuai UX standard
          const passInput = document.getElementById('password') as HTMLInputElement | null;
          passInput?.focus();
          return;
        }
        if (err.code === 'RATE_LIMITED' || err.status === 429) {
          setAuthError(
            'Terlalu banyak percobaan masuk yang gagal. Silakan coba lagi dalam 15 menit.'
          );
          return;
        }
        if (err.code === 'AUTH_ORG_SUSPENDED' || err.status === 403) {
          setAuthError(
            'Organisasi Anda sedang ditangguhkan. Silakan hubungi dukungan GiLabs.'
          );
          return;
        }
        setAuthError(err.message || 'Gagal melakukan proses masuk.');
      } else {
        setAuthError('Terjadi kesalahan koneksi. Silakan periksa jaringan Anda.');
      }
    },
  });

  const clearError = React.useCallback(() => {
    setAuthError(null);
  }, []);

  return {
    login: mutation.mutate,
    isLoading: mutation.isPending,
    authError,
    clearError,
    returnUrl,
  };
}
