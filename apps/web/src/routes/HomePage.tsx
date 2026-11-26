"use client";

import * as React from "react";
import { Link, useRouter } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { AppShell } from "@/components/layout/AppShell";
import { useSession } from "@/app/session";
import { cn } from "@/shared/lib/cn";
import { formatDateID } from "@/shared/lib/format";
import { useInvoices, useSubscription } from "@/features/billing";
import {
  useRequests,
  BillingRequiredModal,
  type BillingRequirementReason,
  type RequestItem,
  type RequestStatus,
} from "@/features/requests";
import { useReleases, type Release } from "@/features/releases";

type FilterTab = "all" | "in_review" | "active" | "queued" | "done";

interface GroupConfig {
  id: string;
  title: string;
  dotClass: string;
  statuses: RequestStatus[];
}

const REQUEST_GROUPS: GroupConfig[] = [
  {
    id: "needs_you",
    title: "Perlu Tindakan",
    dotClass: "bg-warning",
    statuses: ["in_review"],
  },
  {
    id: "in_progress",
    title: "Dikerjakan",
    dotClass: "bg-info",
    statuses: ["active"],
  },
  {
    id: "queued",
    title: "Antrean",
    dotClass: "bg-muted-foreground",
    statuses: ["planned", "inbox", "parked"],
  },
  {
    id: "completed",
    title: "Selesai",
    dotClass: "bg-success",
    statuses: ["done"],
  },
];

function getStageProgress(status: RequestStatus): number {
  switch (status) {
    case "inbox":
    case "parked":
      return 1;
    case "planned":
      return 2;
    case "active":
      return 3;
    case "in_review":
    case "done":
      return 4;
    default:
      return 1;
  }
}

function getStageLabel(status: RequestStatus): string {
  switch (status) {
    case "inbox":
      return "Inbox";
    case "planned":
      return "Terencana";
    case "active":
      return "Dikerjakan";
    case "in_review":
      return "Review Anda";
    case "done":
      return "Selesai";
    case "parked":
      return "Ditunda";
    case "cancelled":
      return "Dibatalkan";
    default:
      return status;
  }
}

export function HomePage() {
  const router = useRouter();
  const { user, organization } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const { subscription, isLoading: isSubLoading } = useSubscription({ enabled: !isStaff });
  const { invoices } = useInvoices(undefined, { enabled: !isStaff });
  const {
    requests,
    isLoading: isReqLoading,
    isError: isReqError,
    refetch: refetchRequests,
  } = useRequests({}, isStaff ? { staff: true, orgId: "" } : undefined);
  const {
    releases,
    isLoading: isRelLoading,
    isError: isRelError,
    refetch: refetchReleases,
  } = useReleases({ scope: "client" }, 1, 10, { enabled: !isStaff });

  const [filterTab, setFilterTab] = React.useState<FilterTab>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [collapsedGroups, setCollapsedGroups] = React.useState<Record<string, boolean>>({
    completed: true,
  });
  const [isBillingModalOpen, setIsBillingModalOpen] = React.useState(false);

  const allRequests = requests || [];
  const allReleases = releases || [];
  const allInvoices = invoices || [];

  const activeWorkCount = allRequests.filter((r) => r.status === "active").length;
  const inReviewCount = allRequests.filter((r) => r.status === "in_review").length;
  const queuedCount = allRequests.filter(
    (r) => r.status === "inbox" || r.status === "planned" || r.status === "parked"
  ).length;
  const doneCount = allRequests.filter((r) => r.status === "done").length;
  const confirmedCount = allRequests.filter((r) => Boolean(r.confirmed_at)).length;
  const awaitingConfirmCount = allRequests.filter(
    (r) => !r.confirmed_at && r.status !== "done" && r.status !== "cancelled"
  ).length;
  const unpaidInvoicesCount = allInvoices.filter((inv) => inv.status === "sent").length;
  const needsActionTotal = inReviewCount + unpaidInvoicesCount;

  const slotLimit = organization?.active_slot_limit ?? 1;
  const slotPercent =
    slotLimit > 0 ? Math.min(100, Math.round((activeWorkCount / slotLimit) * 100)) : 0;
  const slotFull = activeWorkCount >= slotLimit;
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
    router.push("/requests/new");
  };

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const filteredRequests = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRequests.filter((req) => {
      if (req.status === "cancelled") return false;
      if (filterTab === "in_review" && req.status !== "in_review") return false;
      if (filterTab === "active" && req.status !== "active") return false;
      if (
        filterTab === "queued" &&
        req.status !== "inbox" &&
        req.status !== "planned" &&
        req.status !== "parked"
      ) {
        return false;
      }
      if (filterTab === "done" && req.status !== "done") return false;
      if (q && !(req.title || "").toLowerCase().includes(q) && !String(req.request_number ?? "").includes(q)) {
        return false;
      }
      return true;
    });
  }, [allRequests, filterTab, searchQuery]);

  const filterTabs: Array<{ id: FilterTab; label: string; count: number }> = [
    { id: "all", label: "Semua", count: allRequests.filter((r) => r.status !== "cancelled").length },
    { id: "in_review", label: "Perlu Review", count: inReviewCount },
    { id: "active", label: "Dikerjakan", count: activeWorkCount },
    { id: "queued", label: "Antrean", count: queuedCount },
    { id: "done", label: "Selesai", count: doneCount },
  ];

  const recentReleases = allReleases.slice(0, 5);
  const isKpiLoading = isReqLoading || isRelLoading;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header Minimalist */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h1 className="text-xl font-bold text-foreground tracking-tight">Dashboard</h1>
            <p className="text-xs text-muted-foreground">
              {organization?.name || (isStaff ? "Staff Portal" : "Portal Klien")}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/workspace"
              className="inline-flex items-center justify-center rounded-xl border border-border bg-surface-raised px-3.5 py-2 text-xs font-medium text-foreground hover:bg-secondary transition-colors cursor-pointer min-h-[44px] sm:min-h-9"
            >
              Workspace
            </Link>
            <Button
              variant="default"
              size="sm"
              disabled={isSubLoading}
              onClick={handleOpenCreate}
              className="min-h-[44px] sm:min-h-9"
            >
              + Request
            </Button>
          </div>
        </div>

        {/* 4 Minimalist Icon-Free KPI Strip Cards */}
        {isKpiLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="p-4 bg-card border border-border rounded-2xl space-y-3"
              >
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-7 w-16" />
                <Skeleton className="h-3 w-36" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 bg-card border border-border rounded-2xl flex flex-col justify-between space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full shrink-0",
                      needsActionTotal > 0 ? "bg-warning" : "bg-muted-foreground"
                    )}
                  />
                  <span>Perlu Tindakan</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-xs bg-warning-subtle text-warning tabular-nums whitespace-nowrap shrink-0">
                  {needsActionTotal} item
                </span>
              </div>
              <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                {needsActionTotal}
              </div>
              <div className="text-xs text-muted-foreground">
                {inReviewCount} review • {unpaidInvoicesCount} tagihan
              </div>
            </div>

            <div className="p-4 bg-card border border-border rounded-2xl flex flex-col justify-between space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full shrink-0",
                      slotFull ? "bg-warning" : "bg-success"
                    )}
                  />
                  <span>Slot Aktif</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-xs bg-secondary text-foreground whitespace-nowrap shrink-0">
                  {slotFull ? "Penuh" : "Tersedia"}
                </span>
              </div>
              <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                {activeWorkCount} / {slotLimit}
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

            <div className="p-4 bg-card border border-border rounded-2xl flex flex-col justify-between space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-info shrink-0" />
                  <span>Antrean</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-xs bg-info-subtle text-info tabular-nums whitespace-nowrap shrink-0">
                  {confirmedCount} terestimasi
                </span>
              </div>
              <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                {queuedCount}
              </div>
              <div className="text-xs text-muted-foreground">
                {awaitingConfirmCount > 0
                  ? `${awaitingConfirmCount} menunggu estimasi`
                  : "Semua terestimasi"}
              </div>
            </div>

            <div className="p-4 bg-card border border-border rounded-2xl flex flex-col justify-between space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-success shrink-0" />
                  <span>Rilis</span>
                </span>
                <Link
                  href="/releases"
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  Semua
                </Link>
              </div>
              <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                {allReleases.length}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {recentReleases[0]
                  ? formatDateID(recentReleases[0].period_end)
                  : "Belum ada rilis"}
              </div>
            </div>
          </div>
        )}

        {/* Visualized Grouped Operational Request Ledger */}
        <section className="space-y-3" aria-label="Ringkasan Status Request">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 bg-secondary/60 p-1 rounded-xl overflow-x-auto">
              {filterTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer shrink-0 min-h-[44px] sm:min-h-8",
                    filterTab === tab.id
                      ? "bg-surface-raised text-foreground font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{tab.count}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="hidden sm:flex items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  <span>Terestimasi {confirmedCount}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-warning" />
                  <span>Antrean {awaitingConfirmCount}</span>
                </span>
              </div>

              <div className="w-full sm:w-56">
                <Input
                  type="search"
                  aria-label="Cari request"
                  placeholder="Cari request..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="threads-container overflow-hidden">
            {isReqLoading ? (
              <div className="p-5 space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : isReqError ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-xs text-destructive">Gagal memuat daftar request.</p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => refetchRequests()}
                >
                  Coba Lagi
                </Button>
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <div className="text-sm font-semibold text-foreground">
                  {allRequests.length === 0 ? "Belum ada request" : "Tidak ada hasil"}
                </div>
                {allRequests.length === 0 && (
                  <Button type="button" variant="default" size="sm" onClick={handleOpenCreate}>
                    + Buat Request
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border/60 bg-surface-raised/50 text-xs text-muted-foreground">
                      <th className="py-2.5 px-4 font-medium">Request</th>
                      <th className="py-2.5 px-4 font-medium">Estimasi</th>
                      <th className="py-2.5 px-4 font-medium">Tahapan</th>
                      <th className="py-2.5 px-4 font-medium text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {REQUEST_GROUPS.map((group) => {
                      const groupRows = filteredRequests.filter((r) =>
                        group.statuses.includes(r.status)
                      );
                      if (groupRows.length === 0) return null;
                      const isCollapsed = Boolean(collapsedGroups[group.id]) && filterTab === "all";

                      return (
                        <React.Fragment key={group.id}>
                          <tr className="border-b border-border/50 bg-surface-raised/80">
                            <td colSpan={4} className="px-4 py-2">
                              <button
                                type="button"
                                aria-expanded={!isCollapsed}
                                onClick={() => toggleGroup(group.id)}
                                className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-mono text-muted-foreground">
                                    {isCollapsed ? "+" : "-"}
                                  </span>
                                  <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", group.dotClass)} />
                                  <span className="text-xs font-semibold text-foreground">
                                    {group.title}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded-full text-xs bg-secondary text-foreground tabular-nums">
                                    {groupRows.length}
                                  </span>
                                </div>
                              </button>
                            </td>
                          </tr>

                          {!isCollapsed &&
                            groupRows.map((req: RequestItem) => {
                              const stageStep = getStageProgress(req.status);
                              const roadmapTotal = req.roadmap_items?.length || 0;
                              const roadmapDone =
                                req.roadmap_items?.filter((item: { done: boolean }) => item.done).length || 0;

                              return (
                                <tr
                                  key={req.id}
                                  className="border-b border-border/40 hover:bg-surface-raised/40 transition-colors"
                                >
                                  <td className="py-3 px-4 align-top">
                                    <div className="space-y-0.5 min-w-44">
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-mono text-muted-foreground">
                                          #{req.request_number}
                                        </span>
                                        <span className="text-xs font-semibold text-foreground">
                                          {req.title}
                                        </span>
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {req.kind} • {req.ui_style || "modern"} • {req.color_theme || "obsidian"}
                                      </div>
                                    </div>
                                  </td>

                                  <td className="py-3 px-4 align-top">
                                    {req.confirmed_at && req.estimated_duration ? (
                                      <div className="inline-flex flex-col px-2.5 py-1.5 rounded-lg bg-success-subtle text-success text-xs space-y-0.5">
                                        <span className="font-semibold">
                                          {req.estimated_duration}
                                        </span>
                                      </div>
                                    ) : (
                                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-warning-subtle text-warning text-xs font-medium">
                                        Menunggu estimasi
                                      </span>
                                    )}
                                  </td>

                                  <td className="py-3 px-4 align-top">
                                    <div className="space-y-1.5 min-w-36">
                                      <div className="flex items-center justify-between gap-2 text-xs">
                                        <span className="font-medium text-foreground">
                                          {getStageLabel(req.status)}
                                        </span>
                                        {roadmapTotal > 0 && (
                                          <span className="text-muted-foreground tabular-nums">
                                            {roadmapDone}/{roadmapTotal}
                                          </span>
                                        )}
                                      </div>
                                      <div
                                        className="grid grid-cols-4 gap-1"
                                        aria-label={`Tahap ${stageStep} dari 4`}
                                      >
                                        {[1, 2, 3, 4].map((step) => (
                                          <span
                                            key={step}
                                            className={cn(
                                              "h-1.5 rounded-full",
                                              step <= stageStep
                                                ? req.status === "done"
                                                  ? "bg-success"
                                                  : req.status === "in_review"
                                                  ? "bg-warning"
                                                  : "bg-primary"
                                                : "bg-secondary"
                                            )}
                                          />
                                        ))}
                                      </div>
                                    </div>
                                  </td>

                                  <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                                    <Link
                                      href={`/workspace?request=${req.id}`}
                                      className={cn(
                                        "inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-[44px] sm:min-h-8",
                                        req.status === "in_review"
                                          ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                                          : "border border-border bg-surface-raised text-foreground hover:bg-secondary"
                                      )}
                                    >
                                      {req.status === "in_review" ? "Review" : "Workspace"}
                                    </Link>
                                  </td>
                                </tr>
                              );
                            })}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* Minimalist Delivery / Releases Ledger */}
        <section className="threads-container overflow-hidden" aria-label="Rilis Terbaru">
          <div className="px-5 py-3.5 border-b border-border/60 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-foreground">Rilis Terbaru</h2>
            <Link
              href="/releases"
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              Semua
            </Link>
          </div>

          {isRelLoading ? (
            <div className="p-4 space-y-2.5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : isRelError ? (
            <div className="p-6 text-center space-y-2.5">
              <p className="text-xs text-destructive">Gagal memuat daftar rilis.</p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => refetchReleases()}
              >
                Coba Lagi
              </Button>
            </div>
          ) : recentReleases.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Belum ada rilis.
            </div>
          ) : (
            <div className="divide-y divide-border/40">
              {recentReleases.map((rel: Release) => (
                <Link
                  key={rel.id}
                  href={`/releases/${rel.id}`}
                  className="px-5 py-3 hover:bg-surface-raised flex items-center justify-between gap-4 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-foreground truncate">
                      {rel.title}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Periode {formatDateID(rel.period_start)} s/d {formatDateID(rel.period_end)}
                    </div>
                  </div>
                  <span className="text-xs font-medium text-success shrink-0">Terkirim</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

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
