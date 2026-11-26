"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/routing";
import { AppShell } from "@/components/layout/AppShell";
import { useSession } from "@/app/session";
import { useSubscription } from "@/features/billing";
import {
  BillingRequiredModal,
  useAddRoadmapItem,
  useConfirmEstimate,
  useReorderRequests,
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

  const requestScope = React.useMemo(
    () =>
      isStaff
        ? effectiveOrgId
          ? ({ staff: true, orgId: effectiveOrgId } as const)
          : undefined
        : organization?.id
        ? ({ client: true } as const)
        : undefined,
    [effectiveOrgId, isStaff, organization?.id]
  );

  const { requests, isLoading: isRequestsLoading } = useRequests(
    { sort: "position_asc", per_page: 100 },
    requestScope,
    { enabled: Boolean(requestScope) }
  );

  const allRequests: WorkspaceRequestSummary[] = React.useMemo(
    () =>
      (requests || [])
        .filter((r: RequestItem) => r.status !== "cancelled")
        .map((r: RequestItem) => ({
          id: r.id,
          request_number: r.request_number ?? 0,
          formatted_number: r.formatted_number,
          title: r.title || "",
          description: r.description || "",
          kind: r.kind || "feature",
          priority: r.priority || "normal",
          ui_style: r.ui_style,
          ui_style_note: r.ui_style_note,
          color_theme: r.color_theme,
          secondary_color: r.secondary_color,
          accent_color: r.accent_color,
          target_start_date: r.target_start_date,
          target_end_date: r.target_end_date,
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

  React.useEffect(() => {
    if (requestParam) {
      const target = `req:${requestParam}`;
      if (activeChannel !== target) {
        setActiveChannel(target);
      }
    } else if (allRequests.length > 0 && !activeChannel.startsWith("req:")) {
      setActiveChannel(`req:${allRequests[0].id}`);
    }
  }, [requestParam, allRequests, activeChannel, setActiveChannel]);

  const selectedIndex = React.useMemo(() => {
    const targetId = requestParam || (activeChannel.startsWith("req:") ? activeChannel.slice(4) : "");
    return allRequests.findIndex((r) => r.id === targetId);
  }, [activeChannel, allRequests, requestParam]);

  const selectedRequest =
    selectedIndex >= 0 ? allRequests[selectedIndex] : allRequests[0] || null;

  const projectChannel = selectedRequest ? `req:${selectedRequest.id}` : activeChannel;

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
  } = useWorkspaceChat(projectChannel, {
    isStaff,
    orgId: effectiveOrgId || undefined,
  });

  const {
    addRoadmapItem,
    isAddingRoadmapItem,
    errorMessage: addRoadmapError,
  } = useAddRoadmapItem(requestScope);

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

  const { reorderRequests } = useReorderRequests(requestScope);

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
      channel: projectChannel,
      request_ref: selectedRequest?.id || "",
      request_title_snapshot: selectedRequest?.title || "",
      body,
    });
  };

  const handleAddRoadmapItem = async (
    requestId: string,
    payload:
      | string
      | {
          title: string;
          description?: string;
          kind?: string;
          start_date?: string;
          end_date?: string;
        }
  ) => {
    if (typeof payload === "string") {
      await addRoadmapItem({ id: requestId, title: payload });
    } else {
      await addRoadmapItem({ id: requestId, ...payload });
    }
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
    <AppShell
      fullHeight
      isStaff={isStaff}
      orgs={orgs}
      selectedOrgId={effectiveOrgId}
      onSelectOrg={(orgId: string) => {
        setSelectedStaffOrgId(orgId);
        setActiveChannel("general");
      }}
      projects={allRequests}
      selectedProjectId={selectedRequest?.id || null}
      onSelectProject={(projectId) => {
        if (projectId) {
          setActiveChannel(`req:${projectId}`);
          router.push(`/workspace?request=${projectId}`);
        } else {
          router.push("/dashboard");
        }
      }}
      onReorderProjects={isStaff ? undefined : (ids) => void reorderRequests(ids)}
      onCreateProject={isStaff ? undefined : handleCreateRequest}
    >
      <WorkspaceView
        isStaff={isStaff}
        orgs={orgs}
        selectedOrgId={effectiveOrgId}
        onSelectOrg={(orgId: string) => {
          setSelectedStaffOrgId(orgId);
          setActiveChannel("general");
        }}
        activeChannel={projectChannel}
        onSelectChannel={setActiveChannel}
        mobilePane={mobilePane}
        onSelectMobilePane={setMobilePane}
        threads={threads}
        requests={allRequests}
        isRequestsLoading={isRequestsLoading}
        selectedRequest={selectedRequest}
        projectPriorityRank={selectedIndex >= 0 ? selectedIndex + 1 : 1}
        messages={messages}
        isLoadingMessages={isLoadingMessages}
        isMessagesError={isMessagesError}
        onRetryMessages={() => refetchMessages()}
        onSendMessage={handleSendMessage}
        isSending={isSending}
        sendError={sendError}
        streamStatus={streamStatus}
        onCreateRequest={handleCreateRequest}
        onAddRoadmapItem={handleAddRoadmapItem}
        isAddingRoadmapItem={isAddingRoadmapItem}
        addRoadmapError={addRoadmapError}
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
        <AppShell fullHeight>
          <div className="p-6 text-xs text-muted-foreground">Memuat project...</div>
        </AppShell>
      }
    >
      <WorkspacePageContent />
    </React.Suspense>
  );
}
