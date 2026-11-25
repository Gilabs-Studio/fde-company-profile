import * as React from "react";
import { ArrowLeft, Plus, RotateCcw } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { RequestCard } from "./RequestCard";
import { CapacityMeter } from "./CapacityMeter";
import type { RequestItem } from "../types/request.types";

export interface RequestsListViewProps {
  requests: RequestItem[];
  isLoading: boolean;
  isError?: boolean;
  onRetry?: () => void;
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
  isError = false,
  onRetry,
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard"
            aria-label="Kembali ke Dashboard"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <h1 className="text-xl font-bold text-foreground tracking-tight">Requests</h1>
        </div>

        <Button
          variant="default"
          size="sm"
          onClick={onOpenCreate}
          className="min-h-[44px] sm:min-h-0"
        >
          <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" />
          Buat Request
        </Button>
      </div>

      <CapacityMeter used={usedSlots} total={totalSlots} />

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-secondary/40 p-1 rounded-xl w-full sm:w-auto overflow-x-auto">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onStatusFilterChange(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0 ${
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
            placeholder="Cari request..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>

      <div className="threads-container overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-xs text-destructive">Gagal memuat daftar request.</p>
            {onRetry && (
              <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                Coba Lagi
              </Button>
            )}
          </div>
        ) : requests.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="Belum ada request"
              description="Kirimkan request baru untuk segera dikerjakan oleh tim engineer."
              actionLabel="Buat Request Baru"
              onAction={onOpenCreate}
            />
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {requests.map((req) => (
              <RequestCard key={req.id} request={req} onClick={onSelectRequest} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
