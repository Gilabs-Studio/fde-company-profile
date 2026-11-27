"use client";

import * as React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ClientsPageSkeleton } from '@/components/layout/PageSkeletons';
import { useSession } from '@/app/session';
import { useStaffClientOverviews } from '@/features/billing';
import {
  StaffClientsListView,
  useClientsUIStore,
  useStaffOrgs,
  type StaffClientDirectoryItem,
} from '@/features/clients';
import { useWorkspaceUIStore } from '@/features/workspace';

function ClientsPageContent() {
  const { user } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const { setSelectedStaffOrgId, setActiveChannel } = useWorkspaceUIStore();

  const {
    activityFilter,
    searchQuery,
    page,
    setActivityFilter,
    setSearchQuery,
    setPage,
  } = useClientsUIStore();

  const orgsQuery = useStaffOrgs(
    { real_orgs: true, page: 1, per_page: 100 },
    { enabled: isStaff }
  );
  const billingOverviews = useStaffClientOverviews(
    { status: 'all', page: 1, per_page: 100 },
    { enabled: isStaff }
  );

  const directoryItems = React.useMemo<StaffClientDirectoryItem[]>(() => {
    const overviewByOrg = new Map(
      billingOverviews.clients.map((c) => [c.org_id, c] as const)
    );
    return orgsQuery.orgs.map((org) => {
      const ov = overviewByOrg.get(org.id);
      return {
        org_id: org.id,
        name: org.name,
        slug: org.slug,
        org_status: org.status,
        active_slot_limit: org.active_slot_limit,
        subscription_status: ov?.subscription_status || 'none',
        plan_name: ov?.plan_name,
        price_idr: ov?.price_idr,
        days_remaining: ov?.days_remaining,
        period_start: ov?.current_period_start,
        period_end: ov?.current_period_end,
        created_at: org.created_at,
      };
    });
  }, [billingOverviews.clients, orgsQuery.orgs]);

  const activeCount = React.useMemo(
    () =>
      directoryItems.filter(
        (c) => c.org_status === 'active' && c.subscription_status === 'active'
      ).length,
    [directoryItems]
  );
  const inactiveCount = directoryItems.length - activeCount;

  const filteredItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return directoryItems.filter((item) => {
      const isClientActive =
        item.org_status === 'active' && item.subscription_status === 'active';
      if (activityFilter === 'active' && !isClientActive) return false;
      if (activityFilter === 'inactive' && isClientActive) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        (item.plan_name || '').toLowerCase().includes(q)
      );
    });
  }, [activityFilter, directoryItems, searchQuery]);

  const perPage = 20;
  const pagedItems = React.useMemo(() => {
    const start = (page - 1) * perPage;
    return filteredItems.slice(start, start + perPage);
  }, [filteredItems, page]);

  const totalSlots = React.useMemo(
    () => directoryItems.reduce((acc, item) => acc + (item.active_slot_limit || 0), 0),
    [directoryItems]
  );

  return (
    <AppShell isStaff={isStaff} staffOverviewMode projects={[]}>
      <StaffClientsListView
        clients={pagedItems}
        totalCount={directoryItems.length}
        activeCount={activeCount}
        inactiveCount={inactiveCount}
        totalSlots={totalSlots}
        filteredTotal={filteredItems.length}
        page={page}
        perPage={perPage}
        activityFilter={activityFilter}
        searchQuery={searchQuery}
        isLoading={orgsQuery.isLoading}
        isError={orgsQuery.isError}
        onActivityFilterChange={setActivityFilter}
        onSearchQueryChange={setSearchQuery}
        onPageChange={setPage}
        onSelectClient={(orgId) => {
          setSelectedStaffOrgId(orgId);
          setActiveChannel('general');
        }}
        onRetry={() => {
          void orgsQuery.refetch();
          void billingOverviews.refetch();
        }}
      />
    </AppShell>
  );
}

export function ClientsPage() {
  return (
    <React.Suspense
      fallback={
        <AppShell isStaff staffOverviewMode>
          <ClientsPageSkeleton />
        </AppShell>
      }
    >
      <ClientsPageContent />
    </React.Suspense>
  );
}
