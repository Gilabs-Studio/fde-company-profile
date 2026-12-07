"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useRouter } from "@/i18n/routing";
import { AppShell } from "@/components/layout/AppShell";
import { SchedulePageSkeleton } from "@/components/layout/PageSkeletons";
import { useSession } from "@/app/session";
import { useStaffClientOverviews, useSubscription } from "@/features/billing";
import {
  GanttTimeline,
  NewProjectChoiceModal,
  useRequests,
  useUpdateRoadmap,
  type BillingRequirementReason,
  type GanttClientOption,
  type RequestItem,
  type RequestStatus,
  type RoadmapItem,
} from "@/features/requests";

const BillingRequiredModal = dynamic(
  () => import("@/features/requests").then((m) => m.BillingRequiredModal),
  { ssr: false }
);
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
  const [isChoiceModalOpen, setIsChoiceModalOpen] = React.useState(false);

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
        active_slot_limit: c.active_slot_limit,
        plan_name: c.plan_name,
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

  const slotScope = React.useMemo(
    () =>
      isStaff
        ? selectedClientId
          ? ({ staff: true, orgId: selectedClientId } as const)
          : undefined
        : organization?.id
        ? ({ client: true } as const)
        : undefined,
    [isStaff, organization?.id, selectedClientId]
  );

  const { requests: slotCalculationRequests } = useRequests(
    {
      sort: "schedule_asc",
      exclude_cancelled: true,
      per_page: 100,
    },
    slotScope,
    { enabled: Boolean(slotScope) }
  );

  const selectedClientOption = clientOptions.find((c) => c.org_id === selectedClientId);
  const activeSlotLimit = isStaff
    ? selectedClientOption?.active_slot_limit ?? 0
    : subscription?.plan?.active_slots ?? organization?.active_slot_limit ?? 0;
  const activePlanName = isStaff
    ? selectedClientOption?.plan_name
    : subscription?.plan?.name;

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

  const roadmapMutation = useUpdateRoadmap(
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
    setIsChoiceModalOpen(true);
  };

  const handleToggleMilestoneDone = async (req: RequestItem, items: RoadmapItem[]) => {
    await roadmapMutation.updateRoadmap({
      id: req.id,
      roadmapItems: items,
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
        activeSlotLimit={activeSlotLimit}
        planName={activePlanName}
        slotCalculationRequests={slotCalculationRequests}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        onCreateProject={isStaff ? undefined : () => void handleCreateProject()}
        onToggleMilestoneDone={isStaff ? handleToggleMilestoneDone : undefined}
        isMutating={roadmapMutation.isUpdatingRoadmap}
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

      <NewProjectChoiceModal
        isOpen={isChoiceModalOpen}
        onClose={() => setIsChoiceModalOpen(false)}
        isFirstProject={requests.length === 0}
        onChooseConsult={() => {
          setIsChoiceModalOpen(false);
          router.push("/requests/new?mode=consult");
        }}
        onChooseSelfService={() => {
          setIsChoiceModalOpen(false);
          router.push("/requests/new?mode=self");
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
          <SchedulePageSkeleton />
        </AppShell>
      }
    >
      <SchedulePageContent />
    </React.Suspense>
  );
}
