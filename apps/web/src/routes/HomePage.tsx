"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { ArrowRight, Eye, GripVertical, Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Link, useRouter } from "@/i18n/routing";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardPageSkeleton } from "@/components/layout/PageSkeletons";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { PaginationBar } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import { useSession } from "@/app/session";
import {
  AdminBillingDashboard,
  SegmentedProgress,
  StaffClientOverviewList,
  computeSubscriptionProgress,
  useStaffBillingAnalytics,
  useStaffClientOverviews,
  useSubscription,
} from "@/features/billing";
import {
  EngineerTodoDashboard,
  StaffPendingRequestsList,
  useConfirmEstimate,
  useEngineerTodoStore,
  useReorderRequests,
  useRequests,
  useUpdateRoadmap,
  type BillingRequirementReason,
  type ConfirmEstimatePayload,
  type RequestItem,
  type StaffPendingRequestEntry,
} from "@/features/requests";
import { useWorkspaceUIStore } from "@/features/workspace";

const BillingRequiredModal = dynamic(
  () => import("@/features/requests").then((m) => m.BillingRequiredModal),
  { ssr: false }
);

function HomePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orgParam = searchParams.get("org") || "";
  const { user, organization } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const isAdmin = user?.staff_role === "staff_admin";
  const isEngineer = isStaff && !isAdmin;
  const {
    subscription,
    refetch: refetchSub,
  } = useSubscription({ enabled: !isStaff });

  const { selectedStaffOrgId, setSelectedStaffOrgId, setActiveChannel } = useWorkspaceUIStore();
  const {
    focusedFeatureIds,
    activeTab: engineerTodoTab,
    searchQuery: engineerSearchQuery,
    hydrate: hydrateEngineerTodos,
    toggleFocusFeature,
    setActiveTab: setEngineerTodoTab,
    setSearchQuery: setEngineerSearchQuery,
  } = useEngineerTodoStore();

  React.useEffect(() => {
    if (isEngineer) {
      hydrateEngineerTodos();
    }
  }, [hydrateEngineerTodos, isEngineer]);

  const effectiveOrgId = isStaff ? orgParam : organization?.id || "";

  const [pendingPage, setPendingPage] = React.useState(1);
  const [activeClientPage, setActiveClientPage] = React.useState(1);
  const [inactiveClientPage, setInactiveClientPage] = React.useState(1);
  const [projectPage, setProjectPage] = React.useState(1);

  const adminAnalytics = useStaffBillingAnalytics({
    enabled: isAdmin && !orgParam,
  });

  const activeOverview = useStaffClientOverviews(
    { status: "active", page: activeClientPage, per_page: 5 },
    { enabled: isAdmin }
  );
  const inactiveOverview = useStaffClientOverviews(
    { status: "inactive", page: inactiveClientPage, per_page: 5 },
    { enabled: isAdmin }
  );
  const selectedClient = React.useMemo(
    () =>
      isAdmin
        ? activeOverview.clients.find((c) => c.org_id === orgParam) ||
          inactiveOverview.clients.find((c) => c.org_id === orgParam)
        : undefined,
    [activeOverview.clients, inactiveOverview.clients, isAdmin, orgParam]
  );

  const engineerRequestsQuery = useRequests(
    {
      real_orgs: true,
      exclude_cancelled: true,
      sort: "schedule_asc",
      page: 1,
      per_page: 50,
    },
    { staff: true, orgId: "" },
    { enabled: isEngineer && !orgParam }
  );
  const { updateRoadmap: updateStaffRoadmap } = useUpdateRoadmap({ staff: true, orgId: "" });
  const [updatingTodoReqId, setUpdatingTodoReqId] = React.useState<string | null>(null);

  const {
    requests: pendingRequestsRaw,
    meta: pendingMeta,
    isLoading: isPendingRequestsLoading,
  } = useRequests(
    {
      unconfirmed: true,
      real_orgs: true,
      sort: "schedule_asc",
      page: pendingPage,
      per_page: 5,
    },
    { staff: true, orgId: "" },
    { enabled: isEngineer || (isAdmin && Boolean(orgParam)) }
  );
  const {
    confirmEstimate,
    errorMessage: confirmEstimateError,
  } = useConfirmEstimate();
  const [confirmingRequestId, setConfirmingRequestId] = React.useState<string | null>(null);

  const pendingRequestEntries: StaffPendingRequestEntry[] = React.useMemo(() => {
    if (!isStaff || pendingRequestsRaw.length === 0) return [];
    const clientRank = new Map<string, number>();
    const combinedClients = isAdmin
      ? [...activeOverview.clients, ...inactiveOverview.clients]
      : [];
    const clientById = new Map(
      combinedClients.map((c, i) => {
        clientRank.set(c.org_id, i);
        return [c.org_id, c] as const;
      })
    );
    return pendingRequestsRaw
      .filter((r) => !r.confirmed_at && r.status !== "cancelled" && r.status !== "done")
      .sort((a, b) => {
        const ra = clientRank.get(a.org_id) ?? 9999;
        const rb = clientRank.get(b.org_id) ?? 9999;
        if (ra !== rb) return ra - rb;
        return (a.position ?? 0) - (b.position ?? 0);
      })
      .map((req) => {
        const client = clientById.get(req.org_id);
        return {
          request: req,
          clientName: req.org_name || client?.org_name || "Klien",
          planName: isAdmin ? client?.plan_name : undefined,
          daysRemaining: isAdmin ? client?.days_remaining : undefined,
        };
      });
  }, [activeOverview.clients, inactiveOverview.clients, isAdmin, isStaff, pendingRequestsRaw]);

  const handleConfirmPendingEstimate = async (
    requestId: string,
    payload: ConfirmEstimatePayload
  ) => {
    setConfirmingRequestId(requestId);
    try {
      await confirmEstimate({ id: requestId, payload });
    } finally {
      setConfirmingRequestId(null);
    }
  };

  React.useEffect(() => {
    if (isStaff && orgParam && selectedStaffOrgId !== orgParam) {
      setSelectedStaffOrgId(orgParam);
    }
  }, [isStaff, orgParam, selectedStaffOrgId, setSelectedStaffOrgId]);

  const requestScope = React.useMemo(
    () =>
      isStaff
        ? effectiveOrgId
          ? ({ staff: true, orgId: effectiveOrgId } as const)
          : undefined
        : organization?.id
        ? ({ client: true } as const)
        : undefined,
    [effectiveOrgId, isStaff, organization?.id]
  );

  const {
    requests,
    meta: requestsMeta,
    isLoading,
    isError,
    refetch,
  } = useRequests(
    {
      sort: "position_asc",
      exclude_cancelled: true,
      page: projectPage,
      per_page: 10,
    },
    requestScope,
    { enabled: Boolean(requestScope) }
  );

  const {
    reorderRequests,
    isReorderingRequests,
  } = useReorderRequests(requestScope);

  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const [dragOverId, setDragOverId] = React.useState<string | null>(null);
  const [isBillingModalOpen, setIsBillingModalOpen] = React.useState(false);

  const projects = React.useMemo(
    () => (requests || []).filter((r: RequestItem) => r.status !== "cancelled"),
    [requests]
  );

  const reviewProjects = React.useMemo(
    () => (isStaff ? [] : projects.filter((r: RequestItem) => r.status === "in_review")),
    [isStaff, projects]
  );

  const hasActiveBilling = isStaff || subscription?.status === "active";
  const billingReason: BillingRequirementReason = !subscription
    ? "none"
    : subscription.status === "pending"
    ? "pending"
    : subscription.status === "paused"
    ? "paused"
    : "cancelled";

  const handleCreateProject = async () => {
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

  const handleReorderIds = async (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const fromItem = projects.find((p) => p.id === fromId);
    const toItem = projects.find((p) => p.id === toId);
    if (!isStaff && (fromItem?.status === "active" || toItem?.status === "active")) {
      return;
    }
    const ids = projects.map((p: RequestItem) => p.id);
    const fromIdx = ids.indexOf(fromId);
    const toIdx = ids.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...ids];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    await reorderRequests(next);
  };

  const handleMoveDelta = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= projects.length) return;
    if (!isStaff && (projects[index]?.status === "active" || projects[target]?.status === "active")) {
      return;
    }
    const ids = projects.map((p: RequestItem) => p.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    await reorderRequests(ids);
  };

  const handleToggleEngineerTodoDone = async (req: RequestItem, itemId: string) => {
    if (!req.roadmap_items) return;
    setUpdatingTodoReqId(req.id);
    try {
      const nextItems = req.roadmap_items.map((it, idx) =>
        it.id === itemId
          ? { ...it, done: !it.done, priority_order: idx + 1 }
          : { ...it, priority_order: idx + 1 }
      );
      await updateStaffRoadmap({ id: req.id, roadmapItems: nextItems });
    } finally {
      setUpdatingTodoReqId(null);
    }
  };

  if (isStaff && !orgParam) {
    if (isAdmin) {
      return (
        <AppShell
          isStaff
          staffOverviewMode
          projects={[]}
          pendingApprovalsCount={0}
        >
          <AdminBillingDashboard
            analytics={adminAnalytics.analytics}
            isLoading={adminAnalytics.isLoading}
            isError={adminAnalytics.isError}
            onRetry={() => void adminAnalytics.refetch()}
            onSelectClient={(id) => {
              setSelectedStaffOrgId(id);
              setActiveChannel("general");
            }}
          />
          <StaffClientOverviewList
            embedded
            activeClients={activeOverview.clients}
            inactiveClients={inactiveOverview.clients}
            activeTotal={activeOverview.meta?.total ?? activeOverview.clients.length}
            activePage={activeClientPage}
            activePerPage={5}
            onActivePageChange={setActiveClientPage}
            inactiveTotal={inactiveOverview.meta?.total ?? inactiveOverview.clients.length}
            inactivePage={inactiveClientPage}
            inactivePerPage={5}
            onInactivePageChange={setInactiveClientPage}
            isLoading={activeOverview.isLoading && inactiveOverview.isLoading}
            isError={activeOverview.isError || inactiveOverview.isError}
            onRetry={() => {
              void activeOverview.refetch();
              void inactiveOverview.refetch();
            }}
            onSelectClient={(id) => {
              setSelectedStaffOrgId(id);
              setActiveChannel("general");
            }}
          />
        </AppShell>
      );
    }

    const pendingTotal = pendingMeta?.total ?? pendingRequestEntries.length;
    return (
      <AppShell
        isStaff
        staffOverviewMode
        projects={[]}
        pendingApprovalsCount={pendingTotal}
      >
        <EngineerTodoDashboard
          requests={engineerRequestsQuery.requests}
          isLoading={engineerRequestsQuery.isLoading}
          isError={engineerRequestsQuery.isError}
          onRetry={() => void engineerRequestsQuery.refetch()}
          focusedFeatureIds={focusedFeatureIds}
          onToggleFocus={toggleFocusFeature}
          activeTab={engineerTodoTab}
          onTabChange={setEngineerTodoTab}
          searchQuery={engineerSearchQuery}
          onSearchChange={setEngineerSearchQuery}
          onToggleFeatureDone={handleToggleEngineerTodoDone}
          updatingRequestId={updatingTodoReqId}
          pendingCount={pendingTotal}
          onOpenWorkspace={(req) => {
            setSelectedStaffOrgId(req.org_id);
            setActiveChannel(`req:${req.id}`);
          }}
          pendingSlot={
            pendingRequestEntries.length > 0 ? (
              <StaffPendingRequestsList
                items={pendingRequestEntries}
                totalCount={pendingTotal}
                page={pendingPage}
                perPage={5}
                onPageChange={setPendingPage}
                isLoading={isPendingRequestsLoading}
                confirmingRequestId={confirmingRequestId}
                errorMessage={confirmEstimateError}
                onConfirmEstimate={handleConfirmPendingEstimate}
                onOpenWorkspace={(req) => {
                  setSelectedStaffOrgId(req.org_id);
                  setActiveChannel(`req:${req.id}`);
                }}
              />
            ) : undefined
          }
        />
      </AppShell>
    );
  }

  const clientPendingEntries = isStaff
    ? pendingRequestEntries.filter((e) => e.request.org_id === orgParam)
    : [];

  const clientProgress = selectedClient
    ? computeSubscriptionProgress({
        status: selectedClient.subscription_status,
        periodStart: selectedClient.current_period_start,
        periodEnd: selectedClient.current_period_end,
      })
    : null;

  const staffOrgDisplayName =
    selectedClient?.org_name || (isStaff && orgParam ? requests[0]?.org_name : undefined);

  return (
    <AppShell
      isStaff={isStaff}
      selectedOrgId={effectiveOrgId}
      activeClientName={staffOrgDisplayName}
      pendingApprovalsCount={isStaff ? pendingMeta?.total ?? pendingRequestEntries.length : 0}
      projects={projects}
      selectedProjectId={null}
      onSelectProject={(id) => {
        if (id) {
          setActiveChannel(`req:${id}`);
          router.push(`/workspace?request=${id}`);
        }
      }}
      onReorderProjects={(ids) => void reorderRequests(ids)}
      onCreateProject={handleCreateProject}
    >
      <div className="w-full max-w-3xl mx-auto py-4 space-y-6">
        {/* Minimalist Header (No Chat on Dashboard) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {isStaff ? (
            <div className="space-y-1.5 min-w-0">
              <Link
                href={orgParam ? `/clients/${orgParam}` : "/clients"}
                className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                ← Detail Klien
              </Link>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-foreground truncate">
                  {staffOrgDisplayName || "Klien"}
                </h1>
                {isAdmin && selectedClient?.plan_name && (
                  <span className="px-2 py-0.5 rounded-full bg-secondary text-xs text-muted-foreground">
                    {selectedClient.plan_name}
                  </span>
                )}
              </div>
              {isAdmin && selectedClient && clientProgress && (
                <div className="flex items-center gap-3">
                  <SegmentedProgress
                    segments={clientProgress.segments}
                    ariaLabel={`Sisa langganan ${selectedClient.org_name}`}
                    valueText={`${clientProgress.timeLabel}, ${clientProgress.segments} dari 5`}
                  />
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {clientProgress.timeLabel}
                  </span>
                </div>
              )}
            </div>
          ) : (
          <div className="space-y-0.5">
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              Dashboard
            </h1>
            <p className="text-xs text-muted-foreground">
              Urutan prioritas pengerjaan &amp; perkiraan estimasi FDE
            </p>
          </div>
          )}

          {!isStaff && (
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => void handleCreateProject()}
              className="min-h-[44px] sm:min-h-9"
            >
              <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
              <span>Project Baru</span>
            </Button>
          )}
        </div>

        {isStaff && clientPendingEntries.length > 0 && (
          <StaffPendingRequestsList
            items={clientPendingEntries}
            isLoading={isPendingRequestsLoading}
            confirmingRequestId={confirmingRequestId}
            errorMessage={confirmEstimateError}
            onConfirmEstimate={handleConfirmPendingEstimate}
            onOpenWorkspace={(req) => {
              setSelectedStaffOrgId(req.org_id);
              setActiveChannel(`req:${req.id}`);
            }}
          />
        )}

        {!isStaff && reviewProjects.length > 0 && (
          <section
            aria-label="Notifikasi Menunggu Review"
            className="rounded-2xl border border-warning/40 bg-warning-subtle p-4 space-y-2.5"
          >
            <div className="flex items-start gap-2.5">
              <Eye className="h-4 w-4 text-warning shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5 flex-1 min-w-0">
                <h2 className="text-xs font-semibold text-foreground">
                  {reviewProjects.length} project siap direview oleh Anda
                </h2>
                <p className="text-xs text-muted-foreground">
                  Tim developer telah menyelesaikan pengerjaan. Tinjau hasil atau ajukan revisi.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pl-6">
              {reviewProjects.map((proj) => (
                <Link
                  key={proj.id}
                  href={`/workspace?request=${proj.id}`}
                  onClick={() => setActiveChannel(`req:${proj.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-raised border border-warning/40 hover:bg-secondary text-xs font-medium text-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-8"
                >
                  <span className="h-2 w-2 rounded-full bg-warning shrink-0" aria-hidden="true" />
                  <span className="truncate max-w-52">{proj.title}</span>
                  <span className="text-warning font-semibold">Tinjau Hasil</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Super Simple Minimalist Priority Queue */}
        {isLoading ? (
          <div className="space-y-2.5" aria-busy="true" aria-label="Memuat daftar project">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="threads-container p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <Skeleton className="h-6 w-6 rounded-full shrink-0 mt-0.5" />
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-4 w-48 rounded" />
                      <Skeleton className="h-4 w-20 rounded-full" />
                    </div>
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-4 w-28 rounded-full" />
                      <Skeleton className="h-3 w-16 rounded" />
                    </div>
                  </div>
                </div>
                <Skeleton className="h-8 w-20 rounded-lg shrink-0" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="threads-container p-8 text-center space-y-3">
            <p className="text-xs text-destructive">Gagal memuat daftar project.</p>
            <Button type="button" variant="secondary" size="sm" onClick={() => refetch()}>
              Coba Lagi
            </Button>
          </div>
        ) : projects.length === 0 ? (
          <div className="threads-container p-10 text-center space-y-3">
            <div className="text-sm font-semibold text-foreground">Belum ada project</div>
            <p className="text-xs text-muted-foreground">
              Buat project pertama agar tim FDE memetakan estimasi dan tahapan pengerjaan.
            </p>
            <Button type="button" variant="default" size="sm" onClick={handleCreateProject}>
              + Project Baru
            </Button>
          </div>
        ) : (
        <>
          <ol className="space-y-2.5" aria-label="Urutan Prioritas Project">
            {projects.map((proj: RequestItem, idx: number) => {
              const roadmapTotal = proj.roadmap_items?.length || 0;
              const roadmapDone =
                proj.roadmap_items?.filter((item) => item.done).length || 0;
              const isDragTarget = dragOverId === proj.id && draggingId !== proj.id;
              const isActiveLocked = isStaff || proj.status === "active";
              const displayIdx = (projectPage - 1) * 10 + idx + 1;

              return (
                <li
                  key={proj.id}
                  draggable={!isActiveLocked}
                  onDragStart={() => {
                    if (!isActiveLocked) setDraggingId(proj.id);
                  }}
                  onDragOver={(e) => {
                    if (isActiveLocked) return;
                    e.preventDefault();
                    if (dragOverId !== proj.id) setDragOverId(proj.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverId === proj.id) setDragOverId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (!isActiveLocked && draggingId) {
                      void handleReorderIds(draggingId, proj.id);
                    }
                    setDraggingId(null);
                    setDragOverId(null);
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDragOverId(null);
                  }}
                  className={cn(
                    "cv-auto-item threads-container p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors",
                    isDragTarget && "ring-2 ring-focus-ring"
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {!isActiveLocked && (
                      <button
                        type="button"
                        disabled={isReorderingRequests}
                        onKeyDown={(e) => {
                          if (e.key === "ArrowUp") {
                            e.preventDefault();
                            void handleMoveDelta(idx, -1);
                          } else if (e.key === "ArrowDown") {
                            e.preventDefault();
                            void handleMoveDelta(idx, 1);
                          }
                        }}
                        title="Geser urutan prioritas"
                        aria-label={`Seret atau tekan panah atas/bawah untuk mengurutkan ${proj.title}`}
                        aria-roledescription="item dapat diurutkan"
                        className="drag-handle-touch p-1 -ml-1 text-muted-foreground/50 hover:text-foreground cursor-grab active:cursor-grabbing rounded shrink-0"
                      >
                        <GripVertical className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}

                    <span className="h-6 w-6 rounded-full bg-secondary text-foreground text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                      {displayIdx}
                    </span>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/workspace?request=${proj.id}`}
                          onClick={() => setActiveChannel(`req:${proj.id}`)}
                          className="text-sm font-semibold text-foreground hover:underline cursor-pointer truncate"
                        >
                          {proj.title}
                        </Link>
                        <StatusBadge status={proj.status} />
                        {isStaff && proj.client_reordered && (
                          <span className="px-2 py-0.5 rounded-full bg-warning-subtle text-warning text-xs font-medium">
                            Urutan diubah klien
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full",
                            proj.confirmed_at && proj.estimated_duration
                              ? "bg-success-subtle text-success font-medium"
                              : "bg-warning-subtle text-warning"
                          )}
                        >
                          {proj.confirmed_at && proj.estimated_duration
                            ? proj.estimated_duration
                            : "Menunggu perkiraan FDE"}
                        </span>
                        <span>•</span>
                        <span>{proj.ui_style || "normal"}</span>
                        {roadmapTotal > 0 && (
                          <>
                            <span>•</span>
                            <span className="tabular-nums">
                              {roadmapDone}/{roadmapTotal} item
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 shrink-0 pl-9 sm:pl-0">
                    <Link
                      href={`/workspace?request=${proj.id}`}
                      onClick={() => setActiveChannel(`req:${proj.id}`)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-8"
                    >
                      <span>Buka</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
          <PaginationBar
            page={projectPage}
            perPage={10}
            total={requestsMeta?.total ?? projects.length}
            onPageChange={setProjectPage}
            ariaLabel="Halaman Prioritas Project"
            itemLabel="project"
          />
        </>
        )}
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

export function HomePage() {
  return (
    <React.Suspense
      fallback={
        <AppShell>
          <DashboardPageSkeleton />
        </AppShell>
      }
    >
      <HomePageContent />
    </React.Suspense>
  );
}
