import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { accountService } from '../services/account.service';
import type { UpdateOrgRequest } from '../types/account.types';
import { useSession } from '@/app/session';
import { useToast } from '@/shared/ui/toast';

export function useUpdateOrg() {
  const queryClient = useQueryClient();
  const session = useSession();
  const { toast } = useToast();
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const canUpdateOrg =
    session.permissions.includes('*') ||
    session.permissions.includes('org:update') ||
    session.permissions.includes('team:manage');

  const { data: orgData, isLoading: isLoadingOrg } = useQuery({
    queryKey: ['orgs', 'current'],
    queryFn: () => accountService.getCurrentOrg(),
    initialData: session.organization ?? undefined,
    enabled: !!session.organization,
  });

  const mutation = useMutation({
    mutationFn: (req: UpdateOrgRequest) => accountService.updateOrgName(req),
    onSuccess: (updatedOrg) => {
      setErrorMessage(null);
      setSuccessMessage('Nama usaha berhasil diperbarui.');
      toast({
        title: 'Organisasi Diperbarui',
        description: 'Nama usaha berhasil disimpan.',
        type: 'success',
      });
      // Sinkronkan ke session context dan cache
      session.switchOrgStub(updatedOrg);
      queryClient.setQueryData(['orgs', 'current'], updatedOrg);
    },
    onError: (err: unknown) => {
      setSuccessMessage(null);
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui nama organisasi.';
      setErrorMessage(msg);
      toast({
        title: 'Gagal',
        description: msg,
        type: 'error',
      });
    },
  });

  return {
    org: orgData ?? session.organization,
    isLoadingOrg,
    canUpdateOrg,
    updateOrgName: mutation.mutate,
    isUpdating: mutation.isPending,
    successMessage,
    errorMessage,
  };
}
