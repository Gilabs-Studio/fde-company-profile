"use client";

import * as React from "react";
import {
  RequestsListView,
  CreateRequestModal,
  RequestDetailModal,
  useRequests,
  useCreateRequest,
  type RequestItem,
  type RequestKind,
  type RequestPriority,
} from "@/features/requests";
import { useSession } from "@/app/session";
import { AppShell } from "@/components/layout/AppShell";

export function RequestsPage() {
  const { organization } = useSession();
  const { requests, isLoading, isError, refetch } = useRequests();
  const { createRequest, isCreating, errorMessage: createError } = useCreateRequest();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [selectedRequest, setSelectedRequest] = React.useState<RequestItem | null>(null);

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
        onOpenCreate={() => setIsModalOpen(true)}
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

      <RequestDetailModal
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
      />
    </AppShell>
  );
}
