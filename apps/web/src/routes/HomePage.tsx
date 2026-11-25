"use client";

import * as React from "react";
import {
  Plus,
  CheckSquare,
  PackageCheck,
  ArrowRight,
  RotateCcw,
  Layers,
  Clock,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AppShell } from "@/components/layout/AppShell";
import { useSession } from "@/app/session";
import { cn } from "@/shared/lib/cn";
import { formatDateID } from "@/shared/lib/format";
import { useSubscription } from "@/features/billing";
import {
  useRequests,
  useCreateRequest,
  CreateRequestModal,
  BillingRequiredModal,
  type BillingRequirementReason,
  type RequestItem,
  type RequestKind,
  type RequestPriority,
} from "@/features/requests";
import { useReleases, type Release } from "@/features/releases";

export function HomePage() {
  const router = useRouter();
  const { user, organization } = useSession();
  const { subscription, isLoading: isSubLoading } = useSubscription();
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
  const [isBillingModalOpen, setIsBillingModalOpen] = React.useState(false);

  const allRequests = requests || [];
  const allReleases = releases || [];
  const activeRequests = allRequests.filter(
    (r: RequestItem) => r.status === "active" || r.status === "in_review"
  );
  const inReviewCount = allRequests.filter(
    (r: RequestItem) => r.status === "in_review"
  ).length;
  const dashboardRequests = (
    activeRequests.length > 0 ? activeRequests : allRequests
  ).slice(0, 5);
  const recentReleases = allReleases.slice(0, 5);
  const slotLimit = organization?.active_slot_limit ?? 1;

  const slotPercent =
    slotLimit > 0 ? Math.min(100, Math.round((activeRequests.length / slotLimit) * 100)) : 0;
  const slotFull = activeRequests.length >= slotLimit;
  const slotWidthClass =
    slotPercent >= 100
      ? "w-full"
      : slotPercent >= 75
      ? "w-3/4"
      : slotPercent >= 50
      ? "w-1/2"
      : slotPercent >= 25
      ? "w-1/4"
      : slotPercent > 0
      ? "w-1/6"
      : "w-0";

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

  const isKpiLoading = isReqLoading || isRelLoading;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-xl font-bold text-foreground tracking-tight">Dashboard</h1>

          <Button
            variant="default"
            size="sm"
            disabled={isSubLoading}
            onClick={handleOpenCreate}
            className="rounded-full min-h-[44px] sm:min-h-0"
          >
            <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" />
            Buat Request
          </Button>
        </div>

        {isKpiLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="p-4 bg-card border border-border/40 rounded-2xl space-y-3"
              >
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-7 w-16" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-card border border-border/40 rounded-2xl flex flex-col justify-between space-y-3">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Slot Aktif</span>
              </span>
              <div className="space-y-2">
                <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {activeRequests.length} / {slotLimit}
                </div>
                <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      slotFull ? "bg-warning" : "bg-primary",
                      slotWidthClass
                    )}
                  />
                </div>
              </div>
            </div>

            <div className="p-4 bg-card border border-border/40 rounded-2xl flex flex-col justify-between space-y-3">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <CheckSquare className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Total Request</span>
              </span>
              <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                {allRequests.length}
              </div>
            </div>

            <div className="p-4 bg-card border border-border/40 rounded-2xl flex flex-col justify-between space-y-3">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Menunggu Review</span>
              </span>
              <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                {inReviewCount}
              </div>
            </div>

            <div className="p-4 bg-card border border-border/40 rounded-2xl flex flex-col justify-between space-y-3">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <PackageCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Total Rilis</span>
              </span>
              <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                {allReleases.length}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <section className="p-5 bg-card border border-border/40 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-bold text-foreground">Requests</h2>
              </div>
              <Link
                href="/requests"
                className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 font-medium transition-colors cursor-pointer min-h-[44px] sm:min-h-0"
              >
                <span>Lihat Semua</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {isReqLoading ? (
              <div className="space-y-3 pt-1">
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
            ) : dashboardRequests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border/40 p-6 text-center text-xs text-muted-foreground">
                Belum ada request saat ini.
              </div>
            ) : (
              <div className="divide-y divide-border/20">
                {dashboardRequests.map((req: RequestItem) => (
                  <Link
                    key={req.id}
                    href="/requests"
                    className="py-3 px-2 rounded-lg hover:bg-surface-raised flex items-center justify-between transition-colors cursor-pointer select-none"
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
          </section>

          <section className="p-5 bg-card border border-border/40 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PackageCheck className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-bold text-foreground">Delivery</h2>
              </div>
              <Link
                href="/releases"
                className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 font-medium transition-colors cursor-pointer min-h-[44px] sm:min-h-0"
              >
                <span>Lihat Semua</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {isRelLoading ? (
              <div className="space-y-3 pt-1">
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
              <div className="rounded-xl border border-dashed border-border/40 p-6 text-center text-xs text-muted-foreground">
                Belum ada rilis baru yang dikirimkan.
              </div>
            ) : (
              <div className="divide-y divide-border/20">
                {recentReleases.map((rel: Release) => (
                  <Link
                    key={rel.id}
                    href={`/releases/${rel.id}`}
                    className="py-3 px-2 rounded-lg hover:bg-surface-raised flex items-center justify-between transition-colors cursor-pointer select-none"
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
          </section>
        </div>
      </div>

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
    </AppShell>
  );
}
