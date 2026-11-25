"use client";

import * as React from "react";
import {
  RequestsListView,
  CreateRequestModal,
  useRequests,
  useCreateRequest,
  type RequestItem,
  type RequestKind,
  type RequestPriority,
} from "@/features/requests";
import { AppShell } from "@/components/layout/AppShell";

export function RequestsPage() {
  const { requests, isLoading } = useRequests();
  const { createRequest, isCreating } = useCreateRequest();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  const filteredRequests = (requests || []).filter((req: RequestItem) => {
    const matchesSearch = req.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || req.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreate = async (values: { title: string; kind: string; priority: string; description: string }) => {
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
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onOpenCreate={() => setIsModalOpen(true)}
        onSelectRequest={(req: RequestItem) => {}}
        usedSlots={filteredRequests.filter((r: RequestItem) => r.status === "active").length}
        totalSlots={1}
      />

      <CreateRequestModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreate}
        isLoading={isCreating}
      />
    </AppShell>
  );
}
