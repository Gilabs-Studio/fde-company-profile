import * as React from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/auth.service';
import type { AcceptInviteRequest } from '../types/auth.types';
import { useSession } from '@/app/session';
import { ApiClientError } from '@/shared/lib/apiClient';

export function useAcceptInvite(token: string) {
  const navigate = useNavigate();
  const session = useSession();
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  // Query pratinjau undangan
  const previewQuery = useQuery({
    queryKey: ['auth', 'invite-preview', token],
    queryFn: () => authService.previewInvite(token),
    enabled: !!token,
    retry: false,
  });

  // Mutation penerimaan undangan
  const acceptMutation = useMutation({
    mutationFn: (req: AcceptInviteRequest) => authService.acceptInvite(req),
    onSuccess: (data) => {
      setSubmitError(null);
      session.loginStub(
        data.user,
        data.org ?? {
          id: '',
          name: 'Organisasi Klien',
          slug: 'client',
          status: 'active',
          active_slot_limit: 1,
        },
        data.permissions
      );
      navigate('/', { replace: true });
    },
    onError: (err: unknown) => {
      if (err instanceof ApiClientError) {
        if (err.code === 'NOT_FOUND' || err.status === 404) {
          setSubmitError('Undangan tidak ditemukan atau telah kedaluwarsa.');
          return;
        }
        if (err.code === 'VALIDATION_FAILED' || err.status === 400) {
          setSubmitError(err.message || 'Kata sandi minimal 10 karakter.');
          return;
        }
        setSubmitError(err.message || 'Gagal menerima undangan.');
      } else {
        setSubmitError('Terjadi kesalahan koneksi. Silakan coba kembali.');
      }
    },
  });

  return {
    preview: previewQuery.data ?? null,
    isLoadingPreview: previewQuery.isLoading,
    previewError:
      previewQuery.error instanceof ApiClientError
        ? previewQuery.error.message || 'Undangan tidak ditemukan atau telah kedaluwarsa.'
        : previewQuery.error
          ? 'Gagal memuat detail undangan.'
          : null,
    acceptInvite: acceptMutation.mutate,
    isSubmitting: acceptMutation.isPending,
    submitError,
    refetchPreview: previewQuery.refetch,
  };
}
