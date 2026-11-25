"use client";

import * as React from "react";
import { Plus, CheckSquare, PackageCheck, ArrowRight, RotateCcw } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AppShell } from "@/components/layout/AppShell";
import { useSession } from "@/app/session";
import { formatDateID } from "@/shared/lib/format";
import {
  useRequests,
  useCreateRequest,
  CapacityMeter,
  CreateRequestModal,
  type RequestItem,
  type RequestKind,
  type RequestPriority,
} from "@/features/requests";
import { useReleases, type Release } from "@/features/releases";

export function HomePage() {
  const { organization } = useSession();
  const {
    requests,
    isLoading: isReqLoading,
    isError: isReqError,
    refetch: refetchRequests,
  } = useRequests();
  const { createRequest, isCreating, errorMessage: createError } = useCreateRequest();
  const {
    releases,
    isLoading: isRelLoading,
    isError: isRelError,
    refetch: refetchReleases,
  } = useReleases();
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  const activeRequests = (requests || []).filter(
    (r: RequestItem) => r.status === "active" || r.status === "in_review"
  );
  const recentReleases = (releases || []).slice(0, 3);
  const slotLimit = organization?.active_slot_limit ?? 1;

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
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-foreground tracking-tight">Dashboard</h1>
            <p className="text-xs text-muted-foreground">
              {organization?.name
                ? `${organization.name}: Ringkasan pengerjaan engineering aktif`
                : "Ringkasan pengerjaan engineering aktif"}
            </p>
          </div>

          <Button
            variant="default"
            size="sm"
            onClick={() => setIsModalOpen(true)}
            className="min-h-[44px] sm:min-h-0"
          >
            <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" />
            Buat Request
          </Button>
        </div>

        <CapacityMeter used={activeRequests.length} total={slotLimit} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-link" aria-hidden="true" />
                <h2 className="text-xs font-bold text-foreground">Sedang Dikerjakan</h2>
              </div>
              <Link
                href="/requests"
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>Lihat Semua</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <div className="threads-container overflow-hidden">
              {isReqLoading ? (
                <div className="p-4 space-y-3">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : isReqError ? (
                <div className="p-6 text-center space-y-3">
                  <p className="text-xs text-destructive">Gagal memuat antrean request.</p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => refetchRequests()}
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                    Coba Lagi
                  </Button>
                </div>
              ) : activeRequests.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Tidak ada request aktif saat ini.
                </div>
              ) : (
                <div className="divide-y divide-border/40">
                  {activeRequests.map((req: RequestItem) => (
                    <Link
                      key={req.id}
                      href="/requests"
                      className="p-4 hover:bg-surface-raised flex items-center justify-between transition-colors cursor-pointer select-none"
                    >
                      <div className="min-w-0 pr-3">
                        <h3 className="text-xs font-semibold text-foreground truncate">
                          {req.title}
                        </h3>
                        <span className="text-xs text-muted-foreground capitalize">
                          #{req.request_number} • {req.kind}
                        </span>
                      </div>
                      <StatusBadge status={req.status} />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PackageCheck className="h-4 w-4 text-success" aria-hidden="true" />
                <h2 className="text-xs font-bold text-foreground">Pengiriman Terbaru</h2>
              </div>
              <Link
                href="/releases"
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>Lihat Semua</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <div className="threads-container overflow-hidden">
              {isRelLoading ? (
                <div className="p-4 space-y-3">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : isRelError ? (
                <div className="p-6 text-center space-y-3">
                  <p className="text-xs text-destructive">Gagal memuat daftar rilis.</p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => refetchReleases()}
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                    Coba Lagi
                  </Button>
                </div>
              ) : recentReleases.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Belum ada rilis baru yang dikirimkan.
                </div>
              ) : (
                <div className="divide-y divide-border/40">
                  {recentReleases.map((rel: Release) => (
                    <Link
                      key={rel.id}
                      href={`/releases/${rel.id}`}
                      className="p-4 hover:bg-surface-raised flex items-center justify-between transition-colors cursor-pointer select-none"
                    >
                      <div className="min-w-0 pr-3">
                        <h3 className="text-xs font-semibold text-foreground truncate">
                          {rel.title}
                        </h3>
                        <span className="text-xs text-muted-foreground">
                          {formatDateID(rel.period_start)} s/d {formatDateID(rel.period_end)}
                        </span>
                      </div>
                      <StatusBadge status="active" label="Terkirim" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <CreateRequestModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreate}
        isLoading={isCreating}
        errorMessage={createError}
      />
    </AppShell>
  );
}
