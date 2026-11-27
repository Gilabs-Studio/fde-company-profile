"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AdminFeedbackPageSkeleton } from "@/components/layout/PageSkeletons";
import { useSession } from "@/app/session";
import {
  AdminFeedbackListView,
  useFeedbackUIStore,
  useStaffFeedbackSummary,
  useStaffFeedbacks,
  useUpdateFeedbackStatus,
  type FeedbackItem,
} from "@/features/feedback";

function AdminFeedbackPageContent() {
  const { user } = useSession();
  const isAdmin = user?.staff_role === "staff_admin";

  const {
    statusFilter,
    categoryFilter,
    searchQuery,
    page,
    setStatusFilter,
    setCategoryFilter,
    setSearchQuery,
    setPage,
    resetFilters,
  } = useFeedbackUIStore();

  const perPage = 20;

  const summaryQuery = useStaffFeedbackSummary({ enabled: isAdmin });
  const listQuery = useStaffFeedbacks(
    {
      status: statusFilter,
      category: categoryFilter,
      q: searchQuery.trim() || undefined,
      page,
      per_page: perPage,
    },
    { enabled: isAdmin }
  );

  const { updateStatus, updatingId } = useUpdateFeedbackStatus();

  const handleToggleReadStatus = async (item: FeedbackItem) => {
    const nextStatus = item.status === "unread" ? "read" : "unread";
    await updateStatus({ id: item.id, status: nextStatus });
  };

  return (
    <AppShell isStaff>
      <AdminFeedbackListView
        feedbacks={listQuery.feedbacks}
        total={listQuery.meta?.total ?? listQuery.feedbacks.length}
        unreadCount={summaryQuery.summary.unread_count}
        page={page}
        perPage={perPage}
        statusFilter={statusFilter}
        categoryFilter={categoryFilter}
        searchQuery={searchQuery}
        isLoading={listQuery.isLoading}
        isError={listQuery.isError}
        updatingId={updatingId}
        onStatusFilterChange={setStatusFilter}
        onCategoryFilterChange={setCategoryFilter}
        onSearchQueryChange={setSearchQuery}
        onPageChange={setPage}
        onResetFilters={resetFilters}
        onRetry={() => {
          void listQuery.refetch();
          void summaryQuery.refetch();
        }}
        onToggleReadStatus={handleToggleReadStatus}
      />
    </AppShell>
  );
}

export function AdminFeedbackPage() {
  return (
    <React.Suspense
      fallback={
        <AppShell isStaff>
          <AdminFeedbackPageSkeleton />
        </AppShell>
      }
    >
      <AdminFeedbackPageContent />
    </React.Suspense>
  );
}
