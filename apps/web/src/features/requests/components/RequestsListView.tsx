import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { RequestCard } from "./RequestCard";
import { CapacityMeter } from "./CapacityMeter";
import type { RequestItem } from "../types/request.types";

export interface RequestsListViewProps {
  requests: RequestItem[];
  isLoading: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  onOpenCreate: () => void;
  onSelectRequest: (request: RequestItem) => void;
  usedSlots?: number;
  totalSlots?: number;
}

export function RequestsListView({
  requests,
  isLoading,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onOpenCreate,
  onSelectRequest,
  usedSlots = 0,
  totalSlots = 1,
}: RequestsListViewProps) {
  const filterTabs = [
    { id: "all", label: "Semua" },
    { id: "active", label: "Aktif" },
    { id: "in_review", label: "Review" },
    { id: "done", label: "Selesai" },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-foreground tracking-tight">Requests</h1>
          <p className="text-xs text-muted-foreground">Antrean pengerjaan engineering</p>
        </div>

        <Button variant="default" size="sm" onClick={onOpenCreate}>
          <Plus className="h-4 w-4 mr-1.5" />
          Buat Request
        </Button>
      </div>

      {/* Capacity meter */}
      <CapacityMeter used={usedSlots} total={totalSlots} />

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-secondary/40 p-1 rounded-xl w-full sm:w-auto">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onStatusFilterChange(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-64">
          <Input
            variant="search"
            placeholder="Cari..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>

      {/* Request List */}
      <div className="space-y-2">
        {isLoading ? (
          <div className="p-8 text-center text-xs text-muted-foreground animate-pulse">
            Memuat data...
          </div>
        ) : requests.length === 0 ? (
          <EmptyState
            title="Belum ada request"
            description="Kirimkan request baru untuk segera dikerjakan oleh tim engineer."
            actionLabel="Buat Request Baru"
            onAction={onOpenCreate}
          />
        ) : (
          requests.map((req) => (
            <RequestCard key={req.id} request={req} onClick={onSelectRequest} />
          ))
        )}
      </div>
    </div>
  );
}
