import { useQuery } from '@tanstack/react-query';
import { workspaceService } from '../services/workspace.service';

export function useWorkspaceOrgs(isStaff: boolean) {
  const query = useQuery({
    queryKey: ['workspace-orgs'],
    queryFn: () => workspaceService.listOrgs(),
    enabled: isStaff,
  });

  return {
    orgs: query.data || [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
