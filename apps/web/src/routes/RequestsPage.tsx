"use client";

import * as React from "react";
import { useRouter } from "@/i18n/routing";
import { useStaffClientOverviews, useSubscription } from "@/features/billing";
import {
  RequestsListView,
  CreateRequestPageView,
  BillingRequiredModal,
  RequestDetailModal,
  useRequests,
  useCreateRequest,
  useComments,
  type BillingRequirementReason,
  type CreateRequestPageSubmitValues,
  type RequestItem,
} from "@/features/requests";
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
    router.push("/requests/new");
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
    </AppShell>
  );
}

export function CreateRequestPage() {
  const router = useRouter();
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
  const [isBillingModalOpen, setIsBillingModalOpen] = React.useState(false);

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

  const handleCreate = async (values: CreateRequestPageSubmitValues) => {
    let active = hasActiveBilling;
    if (!active) {
      const fresh = await refetchSub();
      active = (fresh.data ?? subscription)?.status === "active";
    }
    if (!active) {
      setIsBillingModalOpen(true);
      return;
    }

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
    });

    setActiveChannel(`req:${created.id}`);
    router.push(`/workspace?request=${created.id}`);
  };

  return (
    <main className="min-h-dvh bg-surface text-text py-6 px-4 sm:px-6 lg:px-8">
      <CreateRequestPageView
        onSubmit={handleCreate}
        onCancel={() => router.push("/dashboard")}
        isLoading={isCreating}
        errorMessage={createError}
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
    </main>
  );
}
