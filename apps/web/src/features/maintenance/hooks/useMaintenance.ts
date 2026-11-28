import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { maintenanceService } from '../services/maintenance.service';
import type {
  ActivateDeployPayload,
  CreateAppTicketPayload,
  CreateDeployRequestPayload,
  CreateStaffAppPayload,
  CreateUpdateLogPayload,
  ResolveAppTicketPayload,
  SaveServerPayload,
  SubmitDeployQuotePayload,
  UpdateStaffAppPayload,
} from '../types/maintenance.types';

export const MAINTENANCE_SUMMARY_KEY = ['maintenance', 'summary'] as const;
export const MAINTENANCE_CLIENT_APPS_KEY = ['maintenance', 'client', 'apps'] as const;
export const MAINTENANCE_CLIENT_DEPLOYS_KEY = ['maintenance', 'client', 'deploys'] as const;
export const MAINTENANCE_STAFF_APPS_KEY = ['maintenance', 'staff', 'apps'] as const;
export const MAINTENANCE_STAFF_DEPLOYS_KEY = ['maintenance', 'staff', 'deploys'] as const;
export const MAINTENANCE_STAFF_SERVERS_KEY = ['maintenance', 'staff', 'servers'] as const;
export const MAINTENANCE_UPDATES_KEY = ['maintenance', 'updates'] as const;
export const MAINTENANCE_TICKETS_KEY = ['maintenance', 'tickets'] as const;

export function useMaintenanceSummary(isStaff: boolean, options?: { enabled?: boolean }) {
  const clientQuery = useQuery({
    queryKey: [...MAINTENANCE_SUMMARY_KEY, 'client'],
    queryFn: () => maintenanceService.getClientSummary(),
    enabled: !isStaff && (options?.enabled ?? true),
    staleTime: 60_000,
  });

  const staffQuery = useQuery({
    queryKey: [...MAINTENANCE_SUMMARY_KEY, 'staff'],
    queryFn: () => maintenanceService.getStaffSummary(),
    enabled: isStaff && (options?.enabled ?? true),
    staleTime: 60_000,
  });

  const badgeCount = isStaff
    ? staffQuery.data?.pending_deploy_count ?? 0
    : clientQuery.data?.quoted_requests_count ?? 0;

  return {
    clientSummary: clientQuery.data,
    staffSummary: staffQuery.data,
    badgeCount,
    isLoading: isStaff ? staffQuery.isLoading : clientQuery.isLoading,
  };
}

export function useAppDetail(id: string, isStaff: boolean, options?: { enabled?: boolean }) {
  const clientQuery = useQuery({
    queryKey: [...MAINTENANCE_CLIENT_APPS_KEY, 'detail', id],
    queryFn: () => maintenanceService.getClientApp(id),
    enabled: !isStaff && Boolean(id) && (options?.enabled ?? true),
    staleTime: 20_000,
  });

  const staffQuery = useQuery({
    queryKey: [...MAINTENANCE_STAFF_APPS_KEY, 'detail', id],
    queryFn: () => maintenanceService.getStaffApp(id),
    enabled: isStaff && Boolean(id) && (options?.enabled ?? true),
    staleTime: 20_000,
  });

  return {
    app: isStaff ? staffQuery.data ?? null : clientQuery.data ?? null,
    isLoading: isStaff ? staffQuery.isLoading : clientQuery.isLoading,
    isError: isStaff ? staffQuery.isError : clientQuery.isError,
    refetch: isStaff ? staffQuery.refetch : clientQuery.refetch,
  };
}

export function useClientApps(options?: { enabled?: boolean }) {
  const query = useQuery({
    queryKey: MAINTENANCE_CLIENT_APPS_KEY,
    queryFn: () => maintenanceService.listClientApps(1, 50),
    enabled: options?.enabled ?? true,
    staleTime: 30_000,
  });

  return {
    apps: query.data?.apps ?? [],
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useClientDeployRequests(options?: { enabled?: boolean }) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: MAINTENANCE_CLIENT_DEPLOYS_KEY,
    queryFn: () => maintenanceService.listClientDeployRequests(1, 50),
    enabled: options?.enabled ?? true,
    staleTime: 30_000,
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['maintenance'] });
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreateDeployRequestPayload) =>
      maintenanceService.createDeployRequest(payload),
    onSuccess: invalidateAll,
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => maintenanceService.approveDeployQuote(id),
    onSuccess: () => {
      invalidateAll();
      void queryClient.invalidateQueries({ queryKey: ['billing'] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => maintenanceService.cancelDeployRequest(id),
    onSuccess: invalidateAll,
  });

  return {
    requests: query.data?.requests ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    createDeployRequest: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    createError: createMutation.error instanceof Error ? createMutation.error.message : null,
    approveQuote: approveMutation.mutateAsync,
    isApproving: approveMutation.isPending,
    approveError: approveMutation.error instanceof Error ? approveMutation.error.message : null,
    cancelRequest: cancelMutation.mutateAsync,
    isCancelling: cancelMutation.isPending,
    cancelError: cancelMutation.error instanceof Error ? cancelMutation.error.message : null,
  };
}

export function useStaffMaintenance(
  filters: { q?: string; health?: string; page?: number; per_page?: number },
  options?: { enabled?: boolean }
) {
  const queryClient = useQueryClient();
  const enabled = options?.enabled ?? true;

  const summaryQuery = useQuery({
    queryKey: [...MAINTENANCE_SUMMARY_KEY, 'staff'],
    queryFn: () => maintenanceService.getStaffSummary(),
    enabled,
    staleTime: 30_000,
  });

  const appsQuery = useQuery({
    queryKey: [...MAINTENANCE_STAFF_APPS_KEY, filters],
    queryFn: () => maintenanceService.listStaffApps(filters),
    enabled,
    staleTime: 20_000,
  });

  const deploysQuery = useQuery({
    queryKey: MAINTENANCE_STAFF_DEPLOYS_KEY,
    queryFn: () => maintenanceService.listStaffDeployRequests({ page: 1, per_page: 50 }),
    enabled,
    staleTime: 20_000,
  });

  const serversQuery = useQuery({
    queryKey: MAINTENANCE_STAFF_SERVERS_KEY,
    queryFn: () => maintenanceService.listServers(),
    enabled,
    staleTime: 30_000,
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['maintenance'] });
  };

  const createAppMutation = useMutation({
    mutationFn: (payload: CreateStaffAppPayload) => maintenanceService.createStaffApp(payload),
    onSuccess: invalidateAll,
  });

  const updateAppMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateStaffAppPayload }) =>
      maintenanceService.updateStaffApp(id, payload),
    onSuccess: invalidateAll,
  });

  const logUpdateMutation = useMutation({
    mutationFn: ({ appId, payload }: { appId: string; payload: CreateUpdateLogPayload }) =>
      maintenanceService.logAppUpdate(appId, payload),
    onSuccess: invalidateAll,
  });

  const readinessMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        ready_backup?: boolean;
        ready_monitoring?: boolean;
        ready_security?: boolean;
        ready_docs?: boolean;
      };
    }) => maintenanceService.updateDeployReadiness(id, payload),
    onSuccess: invalidateAll,
  });

  const quoteMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SubmitDeployQuotePayload }) =>
      maintenanceService.submitDeployQuote(id, payload),
    onSuccess: invalidateAll,
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) =>
      maintenanceService.rejectDeployRequest(id, note),
    onSuccess: invalidateAll,
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ActivateDeployPayload }) =>
      maintenanceService.activateDeployRequest(id, payload),
    onSuccess: invalidateAll,
  });

  const createServerMutation = useMutation({
    mutationFn: (payload: SaveServerPayload) => maintenanceService.createServer(payload),
    onSuccess: invalidateAll,
  });

  const updateServerMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<SaveServerPayload> }) =>
      maintenanceService.updateServer(id, payload),
    onSuccess: invalidateAll,
  });

  const deleteServerMutation = useMutation({
    mutationFn: (id: string) => maintenanceService.deleteServer(id),
    onSuccess: invalidateAll,
  });

  return {
    summary: summaryQuery.data,
    apps: appsQuery.data?.apps ?? [],
    appsMeta: appsQuery.data?.meta,
    isAppsLoading: appsQuery.isLoading,
    isAppsError: appsQuery.isError,
    refetchApps: appsQuery.refetch,
    deploys: deploysQuery.data?.requests ?? [],
    isDeploysLoading: deploysQuery.isLoading,
    isDeploysError: deploysQuery.isError,
    refetchDeploys: deploysQuery.refetch,
    servers: serversQuery.data ?? [],
    isServersLoading: serversQuery.isLoading,
    isServersError: serversQuery.isError,
    refetchServers: serversQuery.refetch,

    createApp: createAppMutation.mutateAsync,
    isSavingApp: createAppMutation.isPending || updateAppMutation.isPending,
    saveAppError:
      (createAppMutation.error instanceof Error ? createAppMutation.error.message : null) ||
      (updateAppMutation.error instanceof Error ? updateAppMutation.error.message : null),
    updateApp: updateAppMutation.mutateAsync,

    logUpdate: logUpdateMutation.mutateAsync,
    isLoggingUpdate: logUpdateMutation.isPending,
    logUpdateError:
      logUpdateMutation.error instanceof Error ? logUpdateMutation.error.message : null,

    updateReadiness: readinessMutation.mutateAsync,
    submitQuote: quoteMutation.mutateAsync,
    rejectDeploy: rejectMutation.mutateAsync,
    activateDeploy: activateMutation.mutateAsync,
    isMutatingDeploy:
      readinessMutation.isPending ||
      quoteMutation.isPending ||
      rejectMutation.isPending ||
      activateMutation.isPending,
    deployMutationError:
      (readinessMutation.error instanceof Error ? readinessMutation.error.message : null) ||
      (quoteMutation.error instanceof Error ? quoteMutation.error.message : null) ||
      (rejectMutation.error instanceof Error ? rejectMutation.error.message : null) ||
      (activateMutation.error instanceof Error ? activateMutation.error.message : null),

    createServer: createServerMutation.mutateAsync,
    updateServer: updateServerMutation.mutateAsync,
    deleteServer: deleteServerMutation.mutateAsync,
    isMutatingServer:
      createServerMutation.isPending ||
      updateServerMutation.isPending ||
      deleteServerMutation.isPending,
    serverError:
      (createServerMutation.error instanceof Error ? createServerMutation.error.message : null) ||
      (updateServerMutation.error instanceof Error ? updateServerMutation.error.message : null) ||
      (deleteServerMutation.error instanceof Error ? deleteServerMutation.error.message : null),
  };
}

export function useAppUpdatesInfinite(
  appId: string,
  isStaff: boolean,
  options?: { enabled?: boolean; perPage?: number }
) {
  const perPage = options?.perPage ?? 10;
  const query = useInfiniteQuery({
    queryKey: [...MAINTENANCE_UPDATES_KEY, isStaff ? 'staff' : 'client', appId, perPage],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      maintenanceService.listAppUpdates(appId, isStaff, pageParam, perPage),
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, p) => sum + p.items.length, 0);
      const total = lastPage.meta?.total ?? loaded;
      return loaded < total ? allPages.length + 1 : undefined;
    },
    enabled: Boolean(appId) && (options?.enabled ?? true),
    staleTime: 20_000,
  });

  const updates = query.data ? query.data.pages.flatMap((p) => p.items) : [];
  const total = query.data?.pages[0]?.meta?.total ?? updates.length;

  return {
    updates,
    total,
    isLoading: query.isLoading,
    isError: query.isError,
    hasNextPage: Boolean(query.hasNextPage),
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: query.fetchNextPage,
    refetch: query.refetch,
  };
}

export function useClientAppTickets(appId: string, options?: { enabled?: boolean }) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [...MAINTENANCE_TICKETS_KEY, 'client', appId],
    queryFn: () => maintenanceService.listClientAppTickets(appId, 1, 20),
    enabled: Boolean(appId) && (options?.enabled ?? true),
    staleTime: 20_000,
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateAppTicketPayload) =>
      maintenanceService.createClientAppTicket(appId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['maintenance'] });
    },
  });

  return {
    tickets: query.data?.tickets ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    createTicket: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    createError: createMutation.error instanceof Error ? createMutation.error.message : null,
    uploadMedia: maintenanceService.uploadTicketMedia,
  };
}

export function useStaffAppTickets(
  params: { status?: string; app_id?: string; page?: number; per_page?: number } = { status: 'open' },
  options?: { enabled?: boolean }
) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [...MAINTENANCE_TICKETS_KEY, 'staff', params],
    queryFn: () => maintenanceService.listStaffAppTickets(params),
    enabled: options?.enabled ?? true,
    staleTime: 15_000,
  });

  const resolveMutation = useMutation({
    mutationFn: ({ ticketId, payload }: { ticketId: string; payload: ResolveAppTicketPayload }) =>
      maintenanceService.resolveStaffAppTicket(ticketId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  return {
    tickets: query.data?.tickets ?? [],
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    resolveTicket: resolveMutation.mutateAsync,
    isResolving: resolveMutation.isPending,
    resolveError: resolveMutation.error instanceof Error ? resolveMutation.error.message : null,
  };
}
