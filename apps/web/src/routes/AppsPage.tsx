"use client";

import * as React from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/routing';
import { AppShell } from '@/components/layout/AppShell';
import { AppsPageSkeleton } from '@/components/layout/PageSkeletons';
import { useSession } from '@/app/session';
import { useStaffOrgs } from '@/features/clients';
import { useRequests } from '@/features/requests';
import {
  ClientMaintenanceView,
  StaffMaintenanceView,
  useClientApps,
  useClientDeployRequests,
  useMaintenanceUIStore,
  useStaffMaintenance,
  type ClientApp,
  type MaintenanceTier,
  type ServerItem,
  type StaffApp,
  type StaffDeployRequest,
} from '@/features/maintenance';

const RequestDeployModal = dynamic(
  () => import('@/features/maintenance').then((m) => m.RequestDeployModal),
  { ssr: false }
);
const StaffAppFormModal = dynamic(
  () => import('@/features/maintenance').then((m) => m.StaffAppFormModal),
  { ssr: false }
);
const StaffLogUpdateModal = dynamic(
  () => import('@/features/maintenance').then((m) => m.StaffLogUpdateModal),
  { ssr: false }
);
const StaffQuoteDeployModal = dynamic(
  () => import('@/features/maintenance').then((m) => m.StaffQuoteDeployModal),
  { ssr: false }
);
const StaffVpsModal = dynamic(
  () => import('@/features/maintenance').then((m) => m.StaffVpsModal),
  { ssr: false }
);

function AppsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const deployProjectParam = searchParams.get('deploy_project') || '';
  const deployTitleParam = searchParams.get('title') || '';
  const newDeployParam = searchParams.get('new_deploy') || '';

  const { user, permissions } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const isClientReady = Boolean(user && !isStaff);
  const canApproveQuotes = permissions.includes('billing:manage') || permissions.includes('*');

  // --- Client State ---
  const clientAppsQuery = useClientApps({ enabled: isClientReady });
  const clientDeploysQuery = useClientDeployRequests({ enabled: isClientReady });
  const clientRequestsQuery = useRequests(
    { sort: 'position_asc', per_page: 100 },
    { client: true },
    { enabled: isClientReady }
  );

  const [isDeployModalOpen, setIsDeployModalOpen] = React.useState(false);
  const [prefillProjectId, setPrefillProjectId] = React.useState('');
  const [prefillProjectTitle, setPrefillProjectTitle] = React.useState('');
  const [prefillTier, setPrefillTier] = React.useState<MaintenanceTier>('basic');

  React.useEffect(() => {
    if (!isStaff && (deployProjectParam || newDeployParam === '1')) {
      setPrefillProjectId(deployProjectParam);
      setPrefillProjectTitle(deployTitleParam);
      setIsDeployModalOpen(true);
    }
  }, [deployProjectParam, deployTitleParam, newDeployParam, isStaff]);

  const doneProjects = React.useMemo(
    () =>
      (clientRequestsQuery.requests || [])
        .filter((r) => r.status === 'done')
        .map((r) => ({ id: r.id, title: r.title, status: r.status })),
    [clientRequestsQuery.requests]
  );

  const activeProjects = React.useMemo(
    () =>
      (clientRequestsQuery.requests || [])
        .filter((r) => r.status !== 'done' && r.status !== 'cancelled')
        .map((r) => ({ id: r.id, title: r.title, status: r.status })),
    [clientRequestsQuery.requests]
  );

  const existingClientApps = React.useMemo(
    () =>
      (clientAppsQuery.apps || []).map((a) => ({
        id: a.id,
        name: a.name,
        app_url: a.app_url,
      })),
    [clientAppsQuery.apps]
  );

  const readyToDeployProjects = React.useMemo(() => {
    const activeDeployRefs = new Set(
      (clientDeploysQuery.requests || [])
        .filter((d) => d.status !== 'cancelled' && d.status !== 'rejected')
        .map((d) => d.request_ref)
        .filter(Boolean)
    );
    return (clientRequestsQuery.requests || [])
      .filter((r) => {
        if (r.status === 'cancelled' || activeDeployRefs.has(r.id)) return false;
        const roadmap = r.roadmap_items || [];
        const allFeaturesDone = roadmap.length > 0 && roadmap.every((item) => item.done);
        return r.status === 'done' || allFeaturesDone;
      })
      .map((r) => ({ id: r.id, title: r.title }));
  }, [clientDeploysQuery.requests, clientRequestsQuery.requests]);

  // --- Staff & Engineer State ---
  const {
    activeStaffTab,
    appSearch,
    healthFilter,
    serverSearch,
    setActiveStaffTab,
    setAppSearch,
    setHealthFilter,
    setServerSearch,
  } = useMaintenanceUIStore();

  const staffMaint = useStaffMaintenance(
    { q: appSearch, health: healthFilter, page: 1, per_page: 50 },
    { enabled: isStaff }
  );
  const staffOrgsQuery = useStaffOrgs({ real_orgs: true, page: 1, per_page: 100 }, { enabled: isStaff });
  const staffRequestsQuery = useRequests(
    { per_page: 100 },
    { staff: true, orgId: '' },
    { enabled: isStaff }
  );
  const staffProjectOptions = React.useMemo(
    () =>
      (staffRequestsQuery.requests || [])
        .filter((r) => r.status !== 'cancelled')
        .map((r) => ({ id: r.id, org_id: r.org_id, title: r.title, status: r.status })),
    [staffRequestsQuery.requests]
  );

  const [isAppFormOpen, setIsAppFormOpen] = React.useState(false);
  const [editingApp, setEditingApp] = React.useState<StaffApp | null>(null);
  const [loggingApp, setLoggingApp] = React.useState<StaffApp | null>(null);
  const [reviewingDeploy, setReviewingDeploy] = React.useState<StaffDeployRequest | null>(null);
  const [isVpsModalOpen, setIsVpsModalOpen] = React.useState(false);
  const [editingServer, setEditingServer] = React.useState<ServerItem | null>(null);

  if (isStaff) {
    const orgOptions = staffOrgsQuery.orgs.map((o) => ({ id: o.id, name: o.name }));

    return (
      <AppShell isStaff staffOverviewMode>
        <StaffMaintenanceView
          activeTab={activeStaffTab}
          onTabChange={setActiveStaffTab}
          summary={staffMaint.summary}
          apps={staffMaint.apps}
          deploys={staffMaint.deploys}
          servers={staffMaint.servers}
          appSearch={appSearch}
          onAppSearchChange={setAppSearch}
          healthFilter={healthFilter}
          onHealthFilterChange={setHealthFilter}
          serverSearch={serverSearch}
          onServerSearchChange={setServerSearch}
          isLoadingApps={staffMaint.isAppsLoading}
          isErrorApps={staffMaint.isAppsError}
          onRetryApps={() => void staffMaint.refetchApps()}
          isLoadingDeploys={staffMaint.isDeploysLoading}
          isErrorDeploys={staffMaint.isDeploysError}
          onRetryDeploys={() => void staffMaint.refetchDeploys()}
          isLoadingServers={staffMaint.isServersLoading}
          isErrorServers={staffMaint.isServersError}
          onRetryServers={() => void staffMaint.refetchServers()}
          serverError={staffMaint.serverError}
          onOpenAddApp={() => {
            setEditingApp(null);
            setIsAppFormOpen(true);
          }}
          onEditApp={(app) => {
            setEditingApp(app);
            setIsAppFormOpen(true);
          }}
          onOpenLogUpdate={(app) => setLoggingApp(app)}
          onOpenReviewDeploy={(req) => setReviewingDeploy(req)}
          onOpenAddServer={() => {
            setEditingServer(null);
            setIsVpsModalOpen(true);
          }}
          onEditServer={(srv) => {
            setEditingServer(srv);
            setIsVpsModalOpen(true);
          }}
          onDeleteServer={(srv) => {
            void staffMaint.deleteServer(srv.id);
          }}
        />

        <StaffAppFormModal
          isOpen={isAppFormOpen}
          onClose={() => {
            setIsAppFormOpen(false);
            setEditingApp(null);
          }}
          app={editingApp}
          orgs={orgOptions}
          servers={staffMaint.servers}
          existingApps={staffMaint.apps}
          existingProjects={staffProjectOptions}
          onCreate={(payload) => staffMaint.createApp(payload)}
          onUpdate={(id, payload) => staffMaint.updateApp({ id, payload })}
          isSubmitting={staffMaint.isSavingApp}
          errorMessage={staffMaint.saveAppError}
        />

        <StaffLogUpdateModal
          isOpen={Boolean(loggingApp)}
          onClose={() => setLoggingApp(null)}
          app={loggingApp}
          onSubmit={(appId, payload) => staffMaint.logUpdate({ appId, payload })}
          isSubmitting={staffMaint.isLoggingUpdate}
          errorMessage={staffMaint.logUpdateError}
        />

        <StaffQuoteDeployModal
          isOpen={Boolean(reviewingDeploy)}
          onClose={() => setReviewingDeploy(null)}
          deployRequest={reviewingDeploy}
          servers={staffMaint.servers}
          onSaveReadiness={(id, payload) => staffMaint.updateReadiness({ id, payload })}
          onSubmitQuote={(id, payload) => staffMaint.submitQuote({ id, payload })}
          onReject={(id, note) => staffMaint.rejectDeploy({ id, note })}
          onActivate={(id, payload) => staffMaint.activateDeploy({ id, payload })}
          isMutating={staffMaint.isMutatingDeploy}
          errorMessage={staffMaint.deployMutationError}
        />

        <StaffVpsModal
          isOpen={isVpsModalOpen}
          onClose={() => {
            setIsVpsModalOpen(false);
            setEditingServer(null);
          }}
          server={editingServer}
          onSubmit={(payload) =>
            editingServer
              ? staffMaint.updateServer({ id: editingServer.id, payload })
              : staffMaint.createServer(payload)
          }
          isSubmitting={staffMaint.isMutatingServer}
          errorMessage={staffMaint.serverError}
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <ClientMaintenanceView
        apps={clientAppsQuery.apps}
        deployRequests={clientDeploysQuery.requests}
        readyProjects={readyToDeployProjects}
        canApproveQuotes={canApproveQuotes}
        isLoading={clientAppsQuery.isLoading || clientDeploysQuery.isLoading}
        isError={clientAppsQuery.isError || clientDeploysQuery.isError}
        isMutating={clientDeploysQuery.isApproving || clientDeploysQuery.isCancelling}
        actionError={clientDeploysQuery.approveError || clientDeploysQuery.cancelError}
        onRetry={() => {
          void clientAppsQuery.refetch();
          void clientDeploysQuery.refetch();
        }}
        onOpenRequestDeploy={(tier, project) => {
          setPrefillProjectId(project?.id ?? '');
          setPrefillProjectTitle(project?.title ?? '');
          setPrefillTier(tier ?? 'basic');
          setIsDeployModalOpen(true);
        }}
        onApproveQuote={(id) => {
          void clientDeploysQuery.approveQuote(id).then((res) => {
            if (res?.payment_url) {
              window.open(res.payment_url, '_blank', 'noopener,noreferrer');
            }
          });
        }}
        onCancelDeploy={(id) => {
          void clientDeploysQuery.cancelRequest(id);
        }}
        onPayInvoice={() => router.push('/billing?view=history')}
      />

      <RequestDeployModal
        isOpen={isDeployModalOpen}
        onClose={() => setIsDeployModalOpen(false)}
        doneProjects={doneProjects}
        activeProjects={activeProjects}
        existingApps={existingClientApps}
        initialProjectId={prefillProjectId}
        initialProjectTitle={prefillProjectTitle}
        initialTier={prefillTier}
        onSubmit={(payload) => clientDeploysQuery.createDeployRequest(payload)}
        isSubmitting={clientDeploysQuery.isCreating}
        errorMessage={clientDeploysQuery.createError}
      />
    </AppShell>
  );
}

export function AppsPage() {
  return (
    <React.Suspense
      fallback={
        <AppShell>
          <AppsPageSkeleton />
        </AppShell>
      }
    >
      <AppsPageContent />
    </React.Suspense>
  );
}
