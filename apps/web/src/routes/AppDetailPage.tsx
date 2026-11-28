"use client";

import * as React from 'react';
import dynamic from 'next/dynamic';
import { AppShell } from '@/components/layout/AppShell';
import { AppsPageSkeleton } from '@/components/layout/PageSkeletons';
import { useSession } from '@/app/session';
import { useStaffOrgs } from '@/features/clients';
import {
  AppDetailView,
  useAppDetail,
  useAppUpdatesInfinite,
  useClientAppTickets,
  useStaffAppTickets,
  useStaffMaintenance,
  type AppTicket,
  type StaffApp,
} from '@/features/maintenance';

const StaffAppFormModal = dynamic(
  () => import('@/features/maintenance').then((m) => m.StaffAppFormModal),
  { ssr: false }
);
const StaffLogUpdateModal = dynamic(
  () => import('@/features/maintenance').then((m) => m.StaffLogUpdateModal),
  { ssr: false }
);
const StaffResolveTicketModal = dynamic(
  () => import('@/features/maintenance').then((m) => m.StaffResolveTicketModal),
  { ssr: false }
);

export interface AppDetailPageProps {
  id: string;
}

function AppDetailPageContent({ id }: AppDetailPageProps) {
  const { user } = useSession();
  const isStaff = Boolean(user?.staff_role);

  const detailQuery = useAppDetail(id, isStaff);
  const updatesQuery = useAppUpdatesInfinite(id, isStaff, { perPage: 10 });
  const staffMaint = useStaffMaintenance({ page: 1, per_page: 20 }, { enabled: isStaff });
  const staffTickets = useStaffAppTickets(
    { status: 'open', app_id: id, page: 1, per_page: 20 },
    { enabled: isStaff }
  );
  const clientTickets = useClientAppTickets(id, { enabled: !isStaff });
  const staffOrgsQuery = useStaffOrgs(
    { real_orgs: true, page: 1, per_page: 100 },
    { enabled: isStaff }
  );

  const [editingApp, setEditingApp] = React.useState<StaffApp | null>(null);
  const [loggingApp, setLoggingApp] = React.useState<StaffApp | null>(null);
  const [resolvingTicket, setResolvingTicket] = React.useState<AppTicket | null>(null);

  const orgOptions = staffOrgsQuery.orgs.map((o) => ({ id: o.id, name: o.name }));

  const openTickets = isStaff
    ? staffTickets.tickets
    : clientTickets.tickets.filter((t) => t.status === 'open');

  return (
    <AppShell isStaff={isStaff} staffOverviewMode={isStaff}>
      <AppDetailView
        app={detailQuery.app}
        isStaff={isStaff}
        isLoading={detailQuery.isLoading}
        isError={detailQuery.isError}
        onRetry={() => void detailQuery.refetch()}
        onEditApp={(app) => setEditingApp(app)}
        onOpenLogUpdate={(app) => setLoggingApp(app)}
        updates={updatesQuery.updates.length > 0 || !updatesQuery.isLoading ? updatesQuery.updates : undefined}
        totalUpdates={updatesQuery.total}
        hasMoreUpdates={updatesQuery.hasNextPage}
        isLoadingMoreUpdates={updatesQuery.isFetchingNextPage}
        onLoadMoreUpdates={() => void updatesQuery.fetchNextPage()}
        openTickets={openTickets}
        onResolveTicket={isStaff ? (ticket) => setResolvingTicket(ticket) : undefined}
      />

      {isStaff && (
        <>
          <StaffAppFormModal
            isOpen={Boolean(editingApp)}
            onClose={() => setEditingApp(null)}
            app={editingApp}
            orgs={orgOptions}
            servers={staffMaint.servers}
            onCreate={(payload) => staffMaint.createApp(payload)}
            onUpdate={(appId, payload) => staffMaint.updateApp({ id: appId, payload })}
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

          <StaffResolveTicketModal
            isOpen={Boolean(resolvingTicket)}
            onClose={() => setResolvingTicket(null)}
            ticket={resolvingTicket}
            defaultVersion={detailQuery.app?.current_version ?? ''}
            onSubmit={(ticketId, payload) => staffTickets.resolveTicket({ ticketId, payload })}
            isSubmitting={staffTickets.isResolving}
            errorMessage={staffTickets.resolveError}
          />
        </>
      )}
    </AppShell>
  );
}

export function AppDetailPage({ id }: AppDetailPageProps) {
  return (
    <React.Suspense
      fallback={
        <AppShell>
          <AppsPageSkeleton />
        </AppShell>
      }
    >
      <AppDetailPageContent id={id} />
    </React.Suspense>
  );
}
