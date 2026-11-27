import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { clientsService, type StaffOrgsParams } from '../services/clients.service';

export const STAFF_ORGS_KEY = ['staff', 'orgs'] as const;

export function useStaffOrgs(
  params: StaffOrgsParams = {},
  options?: { enabled?: boolean }
) {
  const query = useQuery({
    queryKey: [...STAFF_ORGS_KEY, params],
    queryFn: () => clientsService.listOrgs(params),
    enabled: options?.enabled ?? true,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });

  return {
    orgs: query.data?.orgs ?? [],
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useStaffOrgDetail(orgId: string, options?: { enabled?: boolean }) {
  const query = useQuery({
    queryKey: [...STAFF_ORGS_KEY, 'detail', orgId],
    queryFn: () => clientsService.getOrg(orgId),
    enabled: Boolean(orgId) && (options?.enabled ?? true),
    staleTime: 20_000,
  });

  return {
    org: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useStaffOrgMembers(orgId: string, options?: { enabled?: boolean }) {
  const query = useQuery({
    queryKey: [...STAFF_ORGS_KEY, 'members', orgId],
    queryFn: () => clientsService.getOrgMembers(orgId),
    enabled: Boolean(orgId) && (options?.enabled ?? true),
    staleTime: 20_000,
  });

  return {
    members: query.data?.members ?? [],
    invites: query.data?.invites ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
