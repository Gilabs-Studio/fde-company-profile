import { useQuery } from '@tanstack/react-query';
import { teamService } from '../services/team.service';
import { useSession } from '@/app/session';
import { ApiClientError } from '@/shared/lib/apiClient';

export function useTeam() {
  const session = useSession();

  const canInvite =
    session.permissions.includes('*') || session.permissions.includes('team:invite');
  const canManage =
    session.permissions.includes('*') || session.permissions.includes('team:manage');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['team', 'members'],
    queryFn: () => teamService.getTeam(),
  });

  const errorMessage =
    error instanceof ApiClientError
      ? error.message || 'Gagal memuat daftar tim.'
      : error
        ? 'Terjadi kesalahan saat memuat tim.'
        : null;

  return {
    members: data?.members ?? [],
    invites: data?.invites ?? [],
    isLoading,
    isError,
    errorMessage,
    refetch,
    canInvite,
    canManage,
    currentUser: session.user,
  };
}
