"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/routing";
import { AppShell } from "@/components/layout/AppShell";
import { useSession } from "@/app/session";
import { useSubscription } from "@/features/billing";
import {
  BillingRequiredModal,
  useConfirmEstimate,
  useRequests,
  useTransitionRequest,
  useUpdateRoadmap,
  type BillingRequirementReason,
  type RequestItem,
} from "@/features/requests";
import {
  WorkspaceView,
  useWorkspaceChat,
  useWorkspaceOrgs,
  useWorkspaceUIStore,
  type WorkspaceConfirmEstimateInput,
  type WorkspaceRequestSummary,
  type WorkspaceRoadmapItem,
} from "@/features/workspace";

function WorkspacePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestParam = searchParams.get("request");

  const { user, organization } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const { subscription, isLoading: isSubLoading } = useSubscription({ enabled: !isStaff });

  const {
    activeChannel,
    mobilePane,
    selectedStaffOrgId,
    setActiveChannel,
    setMobilePane,
    setSelectedStaffOrgId,
  } = useWorkspaceUIStore();

  const { orgs } = useWorkspaceOrgs(isStaff);
  const effectiveOrgId = isStaff
    ? selectedStaffOrgId || orgs[0]?.org_id || ""
    : organization?.id || "";

  const { requests: staffLookupRequests } = useRequests(
    {},
    { staff: true, orgId: "" },
    { enabled: Boolean(isStaff && requestParam) }
  );

  React.useEffect(() => {
    if (isStaff && requestParam && staffLookupRequests.length > 0) {
      const matched = staffLookupRequests.find((r) => r.id === requestParam);
      if (matched && matched.org_id && matched.org_id !== selectedStaffOrgId) {
        setSelectedStaffOrgId(matched.org_id);
        return;
      }
    }
    if (isStaff && !selectedStaffOrgId && orgs.length > 0) {
      setSelectedStaffOrgId(orgs[0].org_id);
    }
  }, [isStaff, orgs, requestParam, selectedStaffOrgId, setSelectedStaffOrgId, staffLookupRequests]);

  React.useEffect(() => {
    if (requestParam) {
      setActiveChannel(`req:${requestParam}`);
    }
  }, [requestParam, setActiveChannel]);

  const requestScope = React.useMemo(
    () =>
      isStaff
        ? effectiveOrgId
          ? ({ staff: true, orgId: effectiveOrgId } as const)
          : undefined
        : ({ client: true } as const),
    [effectiveOrgId, isStaff]
  );

  const { requests, isLoading: isRequestsLoading } = useRequests({}, requestScope, {
    enabled: !isStaff || Boolean(effectiveOrgId),
  });
  const allRequests: WorkspaceRequestSummary[] = React.useMemo(
    () =>
      (requests || []).map((r: RequestItem) => ({
        id: r.id,
        request_number: r.request_number ?? 0,
        formatted_number: r.formatted_number,
        title: r.title || "",
        description: r.description || "",
        kind: r.kind || "feature",
        priority: r.priority || "normal",
        ui_style: r.ui_style,
        color_theme: r.color_theme,
        estimated_duration: r.estimated_duration,
        developer_note: r.developer_note,
        confirmed_at: r.confirmed_at,
        confirmed_by_name: r.confirmed_by_name,
        roadmap_items: r.roadmap_items || [],
        status: r.status,
        requested_by_name: r.requested_by_name || "",
        created_at: r.created_at || "",
        updated_at: r.updated_at,
      })),
    [requests]
  );

  const selectedRequest = React.useMemo(() => {
    if (!activeChannel.startsWith("req:")) return null;
    const reqId = activeChannel.slice(4);
    return allRequests.find((r) => r.id === reqId) || null;
  }, [activeChannel, allRequests]);

  const {
    threads,
    messages,
    isLoadingMessages,
    isMessagesError,
    refetchMessages,
    sendMessage,
    isSending,
    sendError,
    streamStatus,
  } = useWorkspaceChat(activeChannel, {
    isStaff,
    orgId: effectiveOrgId || undefined,
  });

  const {
    confirmEstimate,
    isConfirming: isConfirmingEstimate,
    errorMessage: confirmEstimateError,
  } = useConfirmEstimate();

  const {
    updateRoadmap,
    isUpdatingRoadmap,
    errorMessage: roadmapError,
  } = useUpdateRoadmap(requestScope);

  const {
    transitionStatus,
    isTransitioning,
    errorMessage: transitionError,
  } = useTransitionRequest(requestScope);

  const [isBillingModalOpen, setIsBillingModalOpen] = React.useState(false);

  const hasActiveBilling = isStaff || subscription?.status === "active";
  const billingReason: BillingRequirementReason = !subscription
    ? "none"
    : subscription.status === "pending"
    ? "pending"
    : subscription.status === "paused"
    ? "paused"
    : "cancelled";

  const usedSlots = allRequests.filter(
    (r) => r.status === "active" || r.status === "in_review"
  ).length;
  const activeOrg = isStaff ? orgs.find((o) => o.org_id === effectiveOrgId) : null;
  const totalSlots = isStaff
    ? activeOrg?.active_slot_limit ?? 1
    : organization?.active_slot_limit ?? 1;

  const handleCreateRequest = () => {
    if (isSubLoading) return;
    if (!hasActiveBilling) {
      setIsBillingModalOpen(true);
      return;
    }
    router.push("/requests/new");
  };

  const handleSendMessage = async (body: string) => {
    await sendMessage({
      channel: activeChannel,
      request_ref: selectedRequest?.id || "",
      request_title_snapshot: selectedRequest?.title || "",
      body,
    });
  };

  const handleConfirmEstimate = async (
    requestId: string,
    payload: WorkspaceConfirmEstimateInput
  ) => {
    await confirmEstimate({
      id: requestId,
      payload,
    });
  };

  const handleUpdateRoadmap = async (requestId: string, items: WorkspaceRoadmapItem[]) => {
    await updateRoadmap({
      id: requestId,
      roadmapItems: items,
    });
  };

  const handleTransitionStatus = async (
    requestId: string,
    toStatus: string,
    notes?: string
  ) => {
    await transitionStatus({
      id: requestId,
      toStatus,
      notes,
    });
  };

  return (
    <AppShell>
      <WorkspaceView
        isStaff={isStaff}
        orgs={orgs}
        selectedOrgId={effectiveOrgId}
        onSelectOrg={(orgId) => {
          setSelectedStaffOrgId(orgId);
          setActiveChannel("general");
        }}
        activeChannel={activeChannel}
        onSelectChannel={setActiveChannel}
        mobilePane={mobilePane}
        onSelectMobilePane={setMobilePane}
        threads={threads}
        requests={allRequests}
        isRequestsLoading={isRequestsLoading}
        selectedRequest={selectedRequest}
        usedSlots={usedSlots}
        totalSlots={totalSlots}
        messages={messages}
        isLoadingMessages={isLoadingMessages}
        isMessagesError={isMessagesError}
        onRetryMessages={() => refetchMessages()}
        onSendMessage={handleSendMessage}
        isSending={isSending}
        sendError={sendError}
        streamStatus={streamStatus}
        onCreateRequest={handleCreateRequest}
        onConfirmEstimate={handleConfirmEstimate}
        isConfirmingEstimate={isConfirmingEstimate}
        confirmEstimateError={confirmEstimateError}
        onUpdateRoadmap={handleUpdateRoadmap}
        isUpdatingRoadmap={isUpdatingRoadmap}
        roadmapError={roadmapError}
        onTransitionStatus={handleTransitionStatus}
        isTransitioning={isTransitioning}
        transitionError={transitionError}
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

export function WorkspacePage() {
  return (
    <React.Suspense
      fallback={
        <AppShell>
          <div className="p-6 text-xs text-muted-foreground">Memuat workspace...</div>
        </AppShell>
      }
    >
      <WorkspacePageContent />
    </React.Suspense>
  );
}
