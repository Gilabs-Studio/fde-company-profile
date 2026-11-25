"use client";

import * as React from "react";
import { useRouter } from "@/i18n/routing";
import { useSubscription } from "@/features/billing";
import {
  RequestsListView,
  CreateRequestModal,
  BillingRequiredModal,
  RequestDetailModal,
  useRequests,
  useCreateRequest,
  useComments,
  type BillingRequirementReason,
  type RequestItem,
  type RequestKind,
  type RequestPriority,
} from "@/features/requests";
import { useSession } from "@/app/session";
import { AppShell } from "@/components/layout/AppShell";

export function RequestsPage() {
  const router = useRouter();
  const { user, organization } = useSession();
  const { subscription, isLoading: isSubLoading } = useSubscription();
  const { requests, isLoading, isError, refetch } = useRequests();
  const { createRequest, isCreating, errorMessage: createError } = useCreateRequest();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [isModalOpen, setIsModalOpen] = React.useState(false);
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

  const handleOpenCreate = () => {
    if (isSubLoading) return;
    if (!hasActiveBilling) {
      setIsBillingModalOpen(true);
      return;
    }
    setIsModalOpen(true);
  };

  const handleCreate = async (values: {
    title: string;
    kind: string;
    priority: string;
    description: string;
  }) => {
    await createRequest({
      title: values.title,
      kind: values.kind as RequestKind,
      priority: values.priority as RequestPriority,
      description: values.description,
      acceptance_criteria: values.description || "-",
    });
    setIsModalOpen(false);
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

      <CreateRequestModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreate}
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
