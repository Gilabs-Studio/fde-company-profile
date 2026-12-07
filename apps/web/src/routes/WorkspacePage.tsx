"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/routing";
import { AppShell } from "@/components/layout/AppShell";
import { WorkspacePageSkeleton } from "@/components/layout/PageSkeletons";
import { useSession } from "@/app/session";
import { useStaffClientOverviews, useSubscription } from "@/features/billing";
import { useClientDeployRequests } from "@/features/maintenance";
import { assetsService, useUploadAsset } from "@/features/assets";
import {
  NewProjectChoiceModal,
  useAddRoadmapItem,
  useChangeRequests,
  useConfirmEstimate,
  useMarkRoadmapRead,
  useReorderRequests,
  useRequests,
  useRoadmapItemMutations,
  useTransitionRequest,
  useUpdateRequest,
  useUpdateRoadmap,
  type BillingRequirementReason,
  type RequestItem,
} from "@/features/requests";
import {
  useMarkNotificationGroupRead,
  useNotificationSummary,
} from "@/features/notifications";

const BillingRequiredModal = dynamic(
  () => import("@/features/requests").then((m) => m.BillingRequiredModal),
  { ssr: false }
);
import {
  WorkspaceView,
  useWorkspaceChat,
  useWorkspaceOrgs,
  useWorkspaceUIStore,
  type CompleteMilestonePayload,
  type DeliverSourceCodePayload,
  type WorkspaceConfirmEstimateInput,
  type WorkspaceMessageAttachment,
  type WorkspaceRequestSummary,
  type WorkspaceRoadmapItem,
} from "@/features/workspace";

function WorkspacePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestParam = searchParams.get("request");
  const orgParam = searchParams.get("org");

  const { user, organization } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const { subscription, isLoading: isSubLoading } = useSubscription({ enabled: !isStaff });
  const { requests: clientDeployRequests } = useClientDeployRequests({ enabled: !isStaff });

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
    ? orgParam || selectedStaffOrgId || orgs[0]?.org_id || ""
    : organization?.id || "";

  const staffClientOverviews = useStaffClientOverviews(
    { status: "all", page: 1, per_page: 100 },
    { enabled: isStaff && Boolean(effectiveOrgId) }
  );

  const resolvedSlotContext = React.useMemo(() => {
    if (isStaff) {
      const ov = staffClientOverviews.clients.find((c) => c.org_id === effectiveOrgId);
      const orgSummary = orgs.find((o) => o.org_id === effectiveOrgId);
      return {
        activeSlotLimit: ov?.active_slot_limit || orgSummary?.active_slot_limit || 0,
        planName: ov?.plan_name,
      };
    }
    return {
      activeSlotLimit: subscription?.plan?.active_slots || organization?.active_slot_limit || 0,
      planName: subscription?.plan?.name,
    };
  }, [
    effectiveOrgId,
    isStaff,
    organization?.active_slot_limit,
    orgs,
    staffClientOverviews.clients,
    subscription?.plan?.active_slots,
    subscription?.plan?.name,
  ]);

  const { requests: staffLookupRequests } = useRequests(
    {},
    { staff: true, orgId: "" },
    { enabled: Boolean(isStaff && requestParam) }
  );

  React.useEffect(() => {
    if (isStaff && orgParam && orgParam !== selectedStaffOrgId) {
      setSelectedStaffOrgId(orgParam);
      return;
    }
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
  }, [isStaff, orgParam, orgs, requestParam, selectedStaffOrgId, setSelectedStaffOrgId, staffLookupRequests]);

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
          org_id: r.org_id,
          org_name: r.org_name,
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
          reference_media: r.reference_media || [],
          status: r.status,
          origin: r.origin,
          consultation_id: r.consultation_id,
          original_problem_text: r.original_problem_text,
          version: r.version,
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
    hasMoreMessages,
    isLoadingOlderMessages,
    loadOlderMessages,
    refetchMessages,
    sendMessage,
    isSending,
    sendError,
    streamStatus,
  } = useWorkspaceChat(projectChannel, {
    isStaff,
    orgId: effectiveOrgId || undefined,
  });

  const { markRoadmapRead } = useMarkRoadmapRead();
  const { summary: notificationSummary } = useNotificationSummary({
    enabled: Boolean(user),
  });
  const { markGroupRead, isPending: isMarkingGroupRead } = useMarkNotificationGroupRead();
  const lastClearedGroupRef = React.useRef("");

  React.useEffect(() => {
    if (!effectiveOrgId || !projectChannel) return;
    const groupKey = `chat:${effectiveOrgId}:${projectChannel}`;
    const unread = notificationSummary.unread_by_group[groupKey] ?? 0;
    const token = `${groupKey}:${unread}`;
    if (unread > 0 && !isMarkingGroupRead && lastClearedGroupRef.current !== token) {
      lastClearedGroupRef.current = token;
      void markGroupRead(groupKey);
    }
  }, [
    effectiveOrgId,
    isMarkingGroupRead,
    markGroupRead,
    notificationSummary.unread_by_group,
    projectChannel,
  ]);

  const { uploadAsset } = useUploadAsset(isStaff);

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

  const { updateRequest, isUpdating: isUpdatingProject, errorMessage: updateProjectErr } =
    useUpdateRequest(requestScope);
  const { updateRoadmapItem, deleteRoadmapItem, isUpdatingItem, isDeletingItem } =
    useRoadmapItemMutations(requestScope);
  const changeRequestsQuery = useChangeRequests(
    isStaff
      ? { staff: true, requestId: selectedRequest?.id, status: "pending", per_page: 50 }
      : { staff: false, requestId: selectedRequest?.id, status: "pending", per_page: 50 },
    { enabled: Boolean(selectedRequest?.id) }
  );

  const [isBillingModalOpen, setIsBillingModalOpen] = React.useState(false);
  const [isChoiceModalOpen, setIsChoiceModalOpen] = React.useState(false);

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
    setIsChoiceModalOpen(true);
  };

  const handleSendMessage = async (
    body: string,
    attachments?: WorkspaceMessageAttachment[]
  ) => {
    await sendMessage({
      channel: projectChannel,
      request_ref: selectedRequest?.id || "",
      request_title_snapshot: selectedRequest?.title || "",
      body,
      attachments,
    });
  };

  const handleUploadChatMedia = async (file: File): Promise<WorkspaceMessageAttachment> => {
    const uploaded = await uploadAsset({
      file,
      category: isStaff ? "feature_proof" : "client_reference",
      org_id: isStaff ? effectiveOrgId : undefined,
      request_ref: selectedRequest?.id,
      request_title_snapshot: selectedRequest?.title,
    });
    return {
      asset_id: uploaded.id,
      original_name: uploaded.original_name,
      mime_type: uploaded.mime_type,
      size_bytes: uploaded.size_bytes,
      category: uploaded.category,
      version_label: uploaded.version_label,
      expires_at: uploaded.expires_at,
      db_purge_at: uploaded.db_purge_at,
    };
  };

  const handleCompleteMilestone = async (
    requestId: string,
    payload: CompleteMilestonePayload
  ) => {
    const targetReq = allRequests.find((r) => r.id === requestId);
    if (!targetReq) return;

    let proofAttachment: WorkspaceMessageAttachment | null = null;
    if (payload.proofFile) {
      const uploaded = await uploadAsset({
        file: payload.proofFile,
        category: "feature_proof",
        org_id: isStaff ? effectiveOrgId : undefined,
        request_ref: targetReq.id,
        request_title_snapshot: targetReq.title,
        roadmap_item_ref: payload.item.id,
        roadmap_item_title_snapshot: payload.item.title,
        note: payload.note,
      });
      proofAttachment = {
        asset_id: uploaded.id,
        original_name: uploaded.original_name,
        mime_type: uploaded.mime_type,
        size_bytes: uploaded.size_bytes,
        category: uploaded.category,
        expires_at: uploaded.expires_at,
        db_purge_at: uploaded.db_purge_at,
      };
    }

    const updatedItems = (targetReq.roadmap_items || []).map((item, idx) =>
      item.id === payload.item.id
        ? {
            ...item,
            priority_order: idx + 1,
            done: true,
            completion_note: payload.note || item.completion_note,
            completed_at: new Date().toISOString(),
            proof_asset_id: proofAttachment?.asset_id || item.proof_asset_id,
            proof_asset_name: proofAttachment?.original_name || item.proof_asset_name,
            proof_expires_at: proofAttachment?.expires_at || item.proof_expires_at,
          }
        : { ...item, priority_order: idx + 1 }
    );

    await updateRoadmap({
      id: requestId,
      roadmapItems: updatedItems,
    });

    if (payload.postToChat) {
      await sendMessage({
        channel: `req:${requestId}`,
        request_ref: targetReq.id,
        request_title_snapshot: targetReq.title,
        body: `Fitur Selesai: ${payload.item.title}${payload.note ? `\n${payload.note}` : ""}`,
        attachments: proofAttachment ? [proofAttachment] : undefined,
      });
    }
  };

  const handleDeliverSourceCode = async (payload: DeliverSourceCodePayload) => {
    const targetReq = allRequests.find((r) => r.id === payload.requestId);
    if (!targetReq) return;

    const uploaded = await uploadAsset({
      file: payload.file,
      category: "source_code",
      org_id: effectiveOrgId,
      request_ref: targetReq.id,
      request_title_snapshot: targetReq.title,
      version_label: payload.versionLabel,
      note: payload.note,
    });

    const attachments: WorkspaceMessageAttachment[] = [
      {
        asset_id: uploaded.id,
        original_name: uploaded.original_name,
        mime_type: uploaded.mime_type,
        size_bytes: uploaded.size_bytes,
        category: uploaded.category,
        version_label: uploaded.version_label,
        expires_at: uploaded.expires_at,
        db_purge_at: uploaded.db_purge_at,
      },
    ];

    if (payload.proofFile) {
      const proofUploaded = await uploadAsset({
        file: payload.proofFile,
        category: "feature_proof",
        org_id: effectiveOrgId,
        request_ref: targetReq.id,
        request_title_snapshot: targetReq.title,
        version_label: payload.versionLabel,
        note: payload.note,
      });
      attachments.push({
        asset_id: proofUploaded.id,
        original_name: proofUploaded.original_name,
        mime_type: proofUploaded.mime_type,
        size_bytes: proofUploaded.size_bytes,
        category: proofUploaded.category,
        version_label: proofUploaded.version_label,
        expires_at: proofUploaded.expires_at,
        db_purge_at: proofUploaded.db_purge_at,
      });
    }

    await sendMessage({
      channel: `req:${targetReq.id}`,
      request_ref: targetReq.id,
      request_title_snapshot: targetReq.title,
      body: `Source Code Delivered${uploaded.version_label ? ` (${uploaded.version_label})` : ""}\n${payload.note ? `${payload.note}\n` : ""}Tersedia di menu Asset.`,
      attachments,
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
          if (isStaff && effectiveOrgId) {
            router.push(`/workspace?request=${projectId}&org=${effectiveOrgId}`);
          } else {
            router.push(`/workspace?request=${projectId}`);
          }
        } else {
          router.push(isStaff && effectiveOrgId ? `/clients/${effectiveOrgId}` : "/dashboard");
        }
      }}
      activeClientName={
        isStaff
          ? orgs.find((o) => o.org_id === effectiveOrgId)?.name || selectedRequest?.org_name
          : undefined
      }
      onReorderProjects={isStaff ? undefined : (ids) => void reorderRequests(ids)}
      onCreateProject={isStaff ? undefined : handleCreateRequest}
    >
      <WorkspaceView
        isStaff={isStaff}
        orgs={orgs}
        selectedOrgId={effectiveOrgId}
        backHref={
          isStaff
            ? effectiveOrgId
              ? `/clients/${effectiveOrgId}`
              : "/clients"
            : "/dashboard"
        }
        backLabel={
          isStaff
            ? orgs.find((o) => o.org_id === effectiveOrgId)?.name ||
              selectedRequest?.org_name ||
              "Klien"
            : "Dashboard"
        }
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
        activeSlotLimit={resolvedSlotContext.activeSlotLimit}
        planName={resolvedSlotContext.planName}
        messages={messages}
        isLoadingMessages={isLoadingMessages}
        isMessagesError={isMessagesError}
        hasMoreMessages={hasMoreMessages}
        isLoadingOlderMessages={isLoadingOlderMessages}
        onLoadOlderMessages={loadOlderMessages}
        onRetryMessages={() => refetchMessages()}
        onSendMessage={handleSendMessage}
        onUploadChatMedia={handleUploadChatMedia}
        onCompleteMilestone={isStaff ? handleCompleteMilestone : undefined}
        onDeliverSourceCode={isStaff ? handleDeliverSourceCode : undefined}
        getAssetContentUrl={(assetId) => assetsService.getContentUrl(assetId, isStaff)}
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
        onMarkRoadmapItemsRead={
          !isStaff
            ? (requestId, itemIds) => markRoadmapRead({ id: requestId, itemIds })
            : undefined
        }
        onTransitionStatus={handleTransitionStatus}
        isTransitioning={isTransitioning}
        transitionError={transitionError}
        changeRequests={changeRequestsQuery.changeRequests}
        onEditProject={
          !isStaff
            ? (requestId, payload) => updateRequest({ id: requestId, data: payload })
            : undefined
        }
        onCancelProject={
          !isStaff
            ? async (requestId) => {
                await transitionStatus({ id: requestId, toStatus: "cancelled" });
                router.push("/dashboard");
              }
            : undefined
        }
        onEditFeature={
          !isStaff
            ? (requestId, itemId, payload) =>
                updateRoadmapItem({ requestId, itemId, payload })
            : undefined
        }
        onDeleteFeature={
          !isStaff
            ? (requestId, itemId) => deleteRoadmapItem({ requestId, itemId })
            : undefined
        }
        onToggleFeatureInProgress={
          isStaff
            ? (requestId, itemId, nextStatus) =>
                updateRoadmapItem({ requestId, itemId, payload: { status: nextStatus } })
            : undefined
        }
        onSubmitChangeRequest={
          !isStaff
            ? (requestId, payload) => changeRequestsQuery.createChangeRequest({ requestId, payload })
            : undefined
        }
        onWithdrawChangeRequest={
          !isStaff
            ? (requestId, crId) => changeRequestsQuery.withdrawChangeRequest({ requestId, crId })
            : undefined
        }
        onReviewChangeRequest={
          isStaff
            ? (crId, decision, note) =>
                changeRequestsQuery.reviewChangeRequest({ crId, decision, reviewNote: note })
            : undefined
        }
        isMutatingChange={
          isUpdatingProject ||
          isUpdatingItem ||
          isDeletingItem ||
          changeRequestsQuery.isCreating ||
          changeRequestsQuery.isWithdrawing ||
          changeRequestsQuery.isReviewing
        }
        changeError={
          updateProjectErr ||
          changeRequestsQuery.createError ||
          changeRequestsQuery.reviewError
        }
        deployStatus={
          selectedRequest
            ? clientDeployRequests.find((d) => d.request_ref === selectedRequest.id)?.status
            : undefined
        }
        onRequestDeploy={
          !isStaff && selectedRequest
            ? () =>
                router.push(
                  `/apps?deploy_project=${encodeURIComponent(selectedRequest.id)}&title=${encodeURIComponent(selectedRequest.title)}`
                )
            : undefined
        }
        onOpenApps={!isStaff ? () => router.push("/apps") : undefined}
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
        isFirstProject={allRequests.length === 0}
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

export function WorkspacePage() {
  return (
    <React.Suspense
      fallback={
        <AppShell fullHeight>
          <WorkspacePageSkeleton />
        </AppShell>
      }
    >
      <WorkspacePageContent />
    </React.Suspense>
  );
}
