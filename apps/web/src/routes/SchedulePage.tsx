"use client";

import * as React from "react";
import { useRouter } from "@/i18n/routing";
import { AppShell } from "@/components/layout/AppShell";
import { useSession } from "@/app/session";
import { useStaffClientOverviews, useSubscription } from "@/features/billing";
import {
  BillingRequiredModal,
  GanttTimeline,
  useConfirmEstimate,
  useRequests,
  useTransitionRequest,
  useUpdateRequest,
  useUpdateRoadmap,
  type BillingRequirementReason,
  type GanttClientOption,
  type RequestItem,
  type RequestStatus,
  type RoadmapItem,
} from "@/features/requests";
import { useWorkspaceUIStore } from "@/features/workspace";

function SchedulePageContent() {
  const router = useRouter();
  const { user, organization } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const { selectedStaffOrgId, setSelectedStaffOrgId } = useWorkspaceUIStore();

  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(10);
  const [statusFilter, setStatusFilter] = React.useState<RequestStatus | "all">("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedClientId, setSelectedClientId] = React.useState("");
  const [isBillingModalOpen, setIsBillingModalOpen] = React.useState(false);

  const { subscription, refetch: refetchSub } = useSubscription({ enabled: !isStaff });
  const staffClients = useStaffClientOverviews(
    { status: "active", page: 1, per_page: 100 },
    { enabled: isStaff }
  );

  const clientOptions: GanttClientOption[] = React.useMemo(
    () =>
      staffClients.clients.map((c) => ({
        org_id: c.org_id,
        org_name: c.org_name,
        subscription_end: c.current_period_end,
      })),
    [staffClients.clients]
  );

  const effectiveOrgId = isStaff ? selectedClientId : organization?.id || "";
  const requestScope = React.useMemo(
    () =>
      isStaff
        ? ({ staff: true, orgId: selectedClientId } as const)
        : organization?.id
        ? ({ client: true } as const)
        : undefined,
    [isStaff, organization?.id, selectedClientId]
  );

  const {
    requests,
    meta,
    isLoading,
    isError,
    refetch,
  } = useRequests(
    {
      status: statusFilter,
      q: searchQuery,
      sort: "schedule_asc",
      exclude_cancelled: true,
      real_orgs: isStaff ? true : undefined,
      page,
      per_page: perPage,
    },
    requestScope,
    { enabled: Boolean(requestScope) }
  );

  const updateMutation = useUpdateRequest(
    isStaff
      ? ({ staff: true, orgId: effectiveOrgId || selectedStaffOrgId || "" } as const)
      : ({ client: true } as const)
  );
  const confirmMutation = useConfirmEstimate();
  const roadmapMutation = useUpdateRoadmap(
    isStaff
      ? ({ staff: true, orgId: effectiveOrgId || selectedStaffOrgId || "" } as const)
      : ({ client: true } as const)
  );
  const transitionMutation = useTransitionRequest(
    isStaff
      ? ({ staff: true, orgId: effectiveOrgId || selectedStaffOrgId || "" } as const)
      : ({ client: true } as const)
  );

  const billingReason: BillingRequirementReason = !subscription
    ? "none"
    : subscription.status === "pending"
    ? "pending"
    : subscription.status === "paused"
    ? "paused"
    : "cancelled";

  const handleCreateProject = async () => {
    let active = isStaff || subscription?.status === "active";
    if (!active) {
      const fresh = await refetchSub();
      active = (fresh.data ?? subscription)?.status === "active";
    }
    if (!active) {
      setIsBillingModalOpen(true);
      return;
    }
    router.push("/requests/new");
  };

  const handleSaveSchedule = async (
    requestId: string,
    payload: { target_start_date: string; target_end_date: string; developer_note?: string }
  ) => {
    const targetReq = requests.find((r) => r.id === requestId);
    if (targetReq && !targetReq.confirmed_at) {
      await confirmMutation.confirmEstimate({
        id: requestId,
        payload: {
          target_start_date: payload.target_start_date,
          target_end_date: payload.target_end_date,
          developer_note: payload.developer_note,
          roadmap_items: targetReq.roadmap_items || [],
          auto_plan: targetReq.status === "inbox",
        },
      });
      return;
    }
    await updateMutation.updateRequest({
      id: requestId,
      data: {
        target_start_date: payload.target_start_date,
        target_end_date: payload.target_end_date,
        developer_note: payload.developer_note,
        clear_client_reordered: true,
      },
    });
  };

  const handleToggleMilestoneDone = async (req: RequestItem, items: RoadmapItem[]) => {
    await roadmapMutation.updateRoadmap({
      id: req.id,
      roadmapItems: items,
    });
  };

  const handleTransitionStatus = async (requestId: string, toStatus: string) => {
    await transitionMutation.transitionStatus({
      id: requestId,
      toStatus,
    });
  };

  const selectedClientName = clientOptions.find((c) => c.org_id === selectedClientId)?.org_name;

  return (
    <AppShell
      isStaff={isStaff}
      staffOverviewMode={isStaff && !selectedClientId}
      selectedOrgId={isStaff ? selectedClientId : organization?.id}
      activeClientName={selectedClientName}
      onCreateProject={handleCreateProject}
    >
      <GanttTimeline
        isStaff={isStaff}
        requests={requests}
        total={meta?.total ?? requests.length}
        page={page}
        perPage={perPage}
        onPageChange={(nextPage) => setPage(nextPage)}
        onPerPageChange={(nextPerPage) => {
          setPerPage(nextPerPage);
          setPage(1);
        }}
        statusFilter={statusFilter}
        onStatusFilterChange={(nextStatus) => {
          setStatusFilter(nextStatus as RequestStatus | "all");
          setPage(1);
        }}
        searchQuery={searchQuery}
        onSearchQueryChange={(nextQ) => {
          setSearchQuery(nextQ);
          setPage(1);
        }}
        selectedClientId={selectedClientId}
        clientOptions={clientOptions}
        onClientFilterChange={(orgId) => {
          setSelectedClientId(orgId);
          if (orgId) setSelectedStaffOrgId(orgId);
          setPage(1);
        }}
        subscriptionEndDate={!isStaff ? subscription?.current_period_end : undefined}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        onCreateProject={isStaff ? undefined : () => void handleCreateProject()}
        onSaveSchedule={isStaff ? handleSaveSchedule : undefined}
        onToggleMilestoneDone={isStaff ? handleToggleMilestoneDone : undefined}
        onTransitionStatus={isStaff ? handleTransitionStatus : undefined}
        isMutating={
          updateMutation.isUpdating ||
          confirmMutation.isConfirming ||
          roadmapMutation.isUpdatingRoadmap ||
          transitionMutation.isTransitioning
        }
      />

      <BillingRequiredModal
        isOpen={isBillingModalOpen}
        onClose={() => setIsBillingModalOpen(false)}
        reason={billingReason}
        onGoToBilling={() => {
          setIsBillingModalOpen(false);
          router.push(billingReason === "pending" ? "/billing?view=history" : "/billing");
        }}
      />
    </AppShell>
  );
}

export function SchedulePage() {
  return (
    <React.Suspense
      fallback={
        <AppShell staffOverviewMode>
          <div className="p-6 text-xs text-muted-foreground">Memuat timeline...</div>
        </AppShell>
      }
    >
      <SchedulePageContent />
    </React.Suspense>
  );
}
