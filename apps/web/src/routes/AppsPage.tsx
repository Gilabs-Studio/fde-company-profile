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

  const { user, permissions } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const canApproveQuotes = permissions.includes('billing:manage') || permissions.includes('*');

  // --- Client State ---
  const clientAppsQuery = useClientApps({ enabled: !isStaff });
  const clientDeploysQuery = useClientDeployRequests({ enabled: !isStaff });
  const clientRequestsQuery = useRequests(
    { sort: 'position_asc', per_page: 50 },
    { client: true },
    { enabled: !isStaff }
  );

  const [isDeployModalOpen, setIsDeployModalOpen] = React.useState(false);
  const [prefillProjectId, setPrefillProjectId] = React.useState('');
  const [prefillProjectTitle, setPrefillProjectTitle] = React.useState('');

  React.useEffect(() => {
    if (!isStaff && deployProjectParam) {
      setPrefillProjectId(deployProjectParam);
      setPrefillProjectTitle(deployTitleParam);
      setIsDeployModalOpen(true);
    }
  }, [deployProjectParam, deployTitleParam, isStaff]);

  const doneProjects = React.useMemo(
    () =>
      (clientRequestsQuery.requests || [])
        .filter((r) => r.status === 'done')
        .map((r) => ({ id: r.id, title: r.title })),
    [clientRequestsQuery.requests]
  );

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

  const handleReportIssue = (app: ClientApp) => {
    const draft = `Laporan masalah aplikasi ${app.name} (${app.current_version}): `;
    router.push(`/requests/new?mode=self&draft=${encodeURIComponent(draft)}`);
  };

  const handleRequestChange = (app: ClientApp) => {
    const draft = `Permintaan perubahan aplikasi ${app.name}: `;
    router.push(`/requests/new?mode=self&draft=${encodeURIComponent(draft)}`);
  };

  return (
    <AppShell>
      <ClientMaintenanceView
        apps={clientAppsQuery.apps}
        deployRequests={clientDeploysQuery.requests}
        canApproveQuotes={canApproveQuotes}
        isLoading={clientAppsQuery.isLoading || clientDeploysQuery.isLoading}
        isError={clientAppsQuery.isError || clientDeploysQuery.isError}
        isMutating={clientDeploysQuery.isApproving || clientDeploysQuery.isCancelling}
        actionError={clientDeploysQuery.approveError || clientDeploysQuery.cancelError}
        onRetry={() => {
          void clientAppsQuery.refetch();
          void clientDeploysQuery.refetch();
        }}
        onOpenRequestDeploy={() => {
          setPrefillProjectId('');
          setPrefillProjectTitle('');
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
        onReportIssue={handleReportIssue}
        onRequestChange={handleRequestChange}
      />

      <RequestDeployModal
        isOpen={isDeployModalOpen}
        onClose={() => setIsDeployModalOpen(false)}
        doneProjects={doneProjects}
        initialProjectId={prefillProjectId}
        initialProjectTitle={prefillProjectTitle}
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
