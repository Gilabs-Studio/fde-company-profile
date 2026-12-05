"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/routing";
import { useStaffClientOverviews, useSubscription } from "@/features/billing";
import {
  RequestsListView,
  CreateConsultationView,
  CreateRequestPageView,
  BillingRequiredModal,
  NewProjectChoiceModal,
  RequestDetailModal,
  WhatsAppSupportFab,
  useConsultations,
  useRequests,
  useCreateRequest,
  useUpdateRequest,
  useComments,
  type BillingRequirementReason,
  type CreateConsultationPayload,
  type CreateRequestPageSubmitValues,
  type ReferenceMediaItem,
  type RequestItem,
} from "@/features/requests";
import { assetsService } from "@/features/assets";
import { useSession } from "@/app/session";
import { AppShell } from "@/components/layout/AppShell";
import {
  useWorkspaceOrgs,
  useWorkspaceUIStore,
} from "@/features/workspace";

export function RequestsPage() {
  const router = useRouter();
  const { user, organization } = useSession();
  const { subscription, refetch: refetchSub } = useSubscription();
  const { requests, isLoading, isError, refetch } = useRequests();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [isBillingModalOpen, setIsBillingModalOpen] = React.useState(false);
  const [isChoiceModalOpen, setIsChoiceModalOpen] = React.useState(false);
  const [selectedRequest, setSelectedRequest] = React.useState<RequestItem | null>(null);
  const {
    comments,
    isLoading: isCommentsLoading,
    isError: isCommentsError,
    refetch: refetchComments,
    addComment,
    isAdding: isAddingComment,
    addError: addCommentError,
  } = useComments(selectedRequest?.id);

  const allRequests = requests || [];
  const filteredRequests = allRequests.filter((req: RequestItem) => {
    const matchesSearch = req.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || req.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const usedSlots = allRequests.filter(
    (r: RequestItem) => r.status === "active" || r.status === "in_review"
  ).length;
  const totalSlots = organization?.active_slot_limit ?? 1;

  const isStaff = Boolean(user?.staff_role);
  const hasActiveBilling = isStaff || subscription?.status === "active";
  const billingReason: BillingRequirementReason = !subscription
    ? "none"
    : subscription.status === "pending"
    ? "pending"
    : subscription.status === "paused"
    ? "paused"
    : "cancelled";

  const handleOpenCreate = async () => {
    let active = hasActiveBilling;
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

  return (
    <AppShell>
      <RequestsListView
        requests={filteredRequests}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => refetch()}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onOpenCreate={handleOpenCreate}
        onSelectRequest={(req: RequestItem) => setSelectedRequest(req)}
        usedSlots={usedSlots}
        totalSlots={totalSlots}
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

      <RequestDetailModal
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
        comments={comments}
        isCommentsLoading={isCommentsLoading}
        isCommentsError={isCommentsError}
        onRetryComments={() => refetchComments()}
        onAddComment={(body) => addComment({ body })}
        isAddingComment={isAddingComment}
        addCommentError={addCommentError}
      />

      <NewProjectChoiceModal
        isOpen={isChoiceModalOpen}
        onClose={() => setIsChoiceModalOpen(false)}
        isFirstProject={allRequests.length === 0}
        onChooseConsult={() => {
          setIsChoiceModalOpen(false);
          router.push("/consultations/new");
        }}
        onChooseSelfService={() => {
          setIsChoiceModalOpen(false);
          router.push("/requests/new?mode=self");
        }}
      />
      {!isStaff && <WhatsAppSupportFab context="request" />}
    </AppShell>
  );
}

function CreateRequestPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode");
  const titleParam = searchParams.get("title") || "";
  const kindParamRaw = searchParams.get("kind") || "";
  const initialKindParam =
    kindParamRaw === "bug" ||
    kindParamRaw === "improvement" ||
    kindParamRaw === "integration" ||
    kindParamRaw === "feature" ||
    kindParamRaw === "question"
      ? kindParamRaw
      : undefined;
  const draftParam = searchParams.get("draft") || "";
  const { user, organization } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const { subscription, refetch: refetchSub } = useSubscription({ enabled: !isStaff });
  const { activeClients } = useStaffClientOverviews({ enabled: isStaff });
  const { selectedStaffOrgId, setActiveChannel } = useWorkspaceUIStore();
  const { orgs } = useWorkspaceOrgs(isStaff);
  const effectiveOrgId = isStaff
    ? selectedStaffOrgId || activeClients[0]?.org_id || orgs[0]?.org_id || ""
    : organization?.id || "";

  const requestScope = React.useMemo(
    () =>
      isStaff
        ? effectiveOrgId
          ? ({ staff: true, orgId: effectiveOrgId } as const)
          : undefined
        : ({ client: true } as const),
    [effectiveOrgId, isStaff]
  );

  const { createRequest, isCreating, errorMessage: createError } = useCreateRequest(requestScope);
  const { updateRequest } = useUpdateRequest(requestScope);
  const {
    createConsultation,
    isCreating: isCreatingConsult,
    createError: consultError,
  } = useConsultations({}, { enabled: false });
  const [isBillingModalOpen, setIsBillingModalOpen] = React.useState(false);
  const [isUploadingRefs, setIsUploadingRefs] = React.useState(false);

  React.useEffect(() => {
    if (!isStaff && modeParam === "consult") {
      router.replace(
        draftParam
          ? `/consultations/new?draft=${encodeURIComponent(draftParam)}`
          : "/consultations/new"
      );
    }
  }, [draftParam, isStaff, modeParam, router]);

  const hasActiveBilling = isStaff || subscription?.status === "active";
  const billingReason: BillingRequirementReason = !subscription
    ? "none"
    : subscription.status === "pending"
    ? "pending"
    : subscription.status === "paused"
    ? "paused"
    : "cancelled";

  if (isStaff) {
    return (
      <main className="min-h-dvh bg-surface text-text flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-xl border border-border bg-surface-raised p-6 text-center space-y-3">
          <h1 className="text-base font-semibold text-text">Akses Pembuatan Project Khusus Klien</h1>
          <p className="text-xs text-text-muted">
            Staf developer berfokus pada approval request, pembaruan progres, dan penjadwalan fitur.
          </p>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium cursor-pointer"
          >
            Kembali ke Dashboard
          </button>
        </div>
      </main>
    );
  }

  const ensureActiveBilling = async (): Promise<boolean> => {
    let active = hasActiveBilling;
    if (!active) {
      const fresh = await refetchSub();
      active = (fresh.data ?? subscription)?.status === "active";
    }
    if (!active) {
      setIsBillingModalOpen(true);
      return false;
    }
    return true;
  };

  const handleCreateConsult = async (values: CreateConsultationPayload) => {
    if (!(await ensureActiveBilling())) return;
    await createConsultation(values);
    router.push("/dashboard");
  };

  const handleCreate = async (values: CreateRequestPageSubmitValues) => {
    if (!(await ensureActiveBilling())) return;

    const gdriveItems: ReferenceMediaItem[] = (values.reference_gdrive_links ?? []).map(
      (url) => ({
        asset_id: "",
        external_url: url,
        original_name: "Tautan Google Drive",
        mime_type: "text/uri-list",
        size_bytes: 0,
        group_label: "Google Drive",
        status: "active",
        expires_at: "",
        db_purge_at: "",
        created_at: new Date().toISOString(),
      })
    );

    const created = await createRequest({
      title: values.title,
      kind: values.kind,
      priority: values.priority,
      description: values.description,
      acceptance_criteria: values.description || "-",
      ui_style: values.ui_style,
      ui_style_note: values.ui_style_note,
      color_theme: values.color_theme,
      secondary_color: values.secondary_color,
      accent_color: values.accent_color,
      roadmap_items: values.roadmap_items.map((item, idx) => ({
        id: item.id || "",
        title: item.title,
        description: item.description ?? "",
        kind: item.kind ?? "feature",
        priority_order: item.priority_order || idx + 1,
        done: Boolean(item.done),
        start_date: item.start_date,
        end_date: item.end_date,
      })),
      reference_media: gdriveItems,
    });

    if (values.reference_files && values.reference_files.length > 0) {
      setIsUploadingRefs(true);
      try {
        const uploadedItems: ReferenceMediaItem[] = [];
        for (const file of values.reference_files) {
          const asset = await assetsService.uploadAsset(
            {
              file,
              category: "client_reference",
              request_ref: created.id,
              request_title_snapshot: created.title,
              note: "Referensi awal project",
            },
            false
          );
          uploadedItems.push({
            asset_id: asset.id,
            original_name: asset.original_name,
            mime_type: asset.mime_type,
            size_bytes: asset.size_bytes,
            expires_at: asset.expires_at,
            db_purge_at: asset.db_purge_at,
            created_at: asset.created_at,
          });
        }
        if (uploadedItems.length > 0) {
          await updateRequest({
            id: created.id,
            data: { reference_media: [...gdriveItems, ...uploadedItems] },
          });
        }
      } catch {
        // Project already created; best-effort reference attachment
      } finally {
        setIsUploadingRefs(false);
      }
    }

    setActiveChannel(`req:${created.id}`);
    router.push(`/workspace?request=${created.id}`);
  };

  return (
    <main className="min-h-dvh bg-surface text-text pt-6 pb-24 sm:py-6 px-4 sm:px-6 lg:px-8">
      {modeParam === "consult" ? (
        <CreateConsultationView
          initialProblem={draftParam}
          onSubmit={handleCreateConsult}
          onCancel={() => router.push("/dashboard")}
          isLoading={isCreatingConsult}
          errorMessage={consultError}
        />
      ) : (
        <CreateRequestPageView
          initialTitle={titleParam}
          initialKind={initialKindParam}
          initialDescription={draftParam}
          onSwitchToConsult={(draftText) =>
            router.push(
              draftText
                ? `/consultations/new?draft=${encodeURIComponent(draftText)}`
                : "/consultations/new"
            )
          }
          onSubmit={handleCreate}
          onCancel={() => router.push("/dashboard")}
          isLoading={isCreating || isUploadingRefs}
          errorMessage={createError}
        />
      )}

      <BillingRequiredModal
        isOpen={isBillingModalOpen}
        onClose={() => setIsBillingModalOpen(false)}
        reason={billingReason}
        onGoToBilling={() => {
          setIsBillingModalOpen(false);
          router.push(billingReason === "pending" ? "/billing?view=history" : "/billing");
        }}
      />
      {!isStaff && (
        <WhatsAppSupportFab
          context={modeParam === "consult" ? "consultation" : "request"}
        />
      )}
    </main>
  );
}

export function CreateRequestPage() {
  return (
    <React.Suspense fallback={<main className="min-h-dvh bg-surface" />}>
      <CreateRequestPageContent />
    </React.Suspense>
  );
}
