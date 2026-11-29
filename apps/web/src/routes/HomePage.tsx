"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  CreditCard,
  GripVertical,
  Layers,
  MessageSquareText,
  Plus,
  Rocket,
  ShieldCheck,
  UserCog,
} from "lucide-react";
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
  StaffAppTicketsInbox,
  getBillingPeriodSuffix,
  getTierSpec,
  useClientApps,
  useClientDeployRequests,
  useStaffAppTickets,
  useStaffMaintenance,
  type AppTicket,
} from "@/features/maintenance";
import { formatIDR } from "@/shared/lib/format";
import {
  ClientConsultationsSection,
  ClientOnboardingWizard,
  EngineerTodoDashboard,
  NewProjectChoiceModal,
  StaffInboxHub,
  useChangeRequests,
  useConfirmEstimate,
  useConsultationQuota,
  useConsultations,
  useEngineerTodoStore,
  useReorderRequests,
  useRequests,
  useUpdateRoadmap,
  type BillingRequirementReason,
  type ConfirmEstimatePayload,
  type RequestItem,
  type StaffPendingRequestEntry,
  type SubmitBriefPayload,
} from "@/features/requests";
import { useStaffFeedbackSummary } from "@/features/feedback";
import { useStaffTeam } from "@/features/staff-team";
import { useWorkspaceUIStore } from "@/features/workspace";

const BillingRequiredModal = dynamic(
  () => import("@/features/requests").then((m) => m.BillingRequiredModal),
  { ssr: false }
);
const StaffResolveTicketModal = dynamic(
  () => import("@/features/maintenance").then((m) => m.StaffResolveTicketModal),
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
  const { requests: clientDeployRequests } = useClientDeployRequests({ enabled: !isStaff });
  const { apps: clientApps } = useClientApps({ enabled: !isStaff });
  const staffMaintenance = useStaffMaintenance(
    { page: 1, per_page: 10 },
    { enabled: isEngineer && !orgParam }
  );
  const staffAppTickets = useStaffAppTickets(
    { status: "open", page: 1, per_page: 20 },
    { enabled: isEngineer && !orgParam }
  );
  const adminFeedbackSummary = useStaffFeedbackSummary({
    enabled: isAdmin && !orgParam,
  });
  const adminTeamQuery = useStaffTeam(
    { page: 1, per_page: 1 },
    { enabled: isAdmin && !orgParam }
  );
  const [resolvingAppTicket, setResolvingAppTicket] = React.useState<AppTicket | null>(null);
  const [projectStatusFilter, setProjectStatusFilter] = React.useState<
    "all" | "active" | "queued" | "done"
  >("all");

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
    if (isAdmin && orgParam) {
      router.replace(`/clients/${orgParam}`);
    }
  }, [isAdmin, orgParam, router]);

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
    { enabled: isEngineer }
  );
  const {
    confirmEstimate,
    errorMessage: confirmEstimateError,
  } = useConfirmEstimate();
  const [confirmingRequestId, setConfirmingRequestId] = React.useState<string | null>(null);

  const clientConsultationsQuery = useConsultations(
    { staff: false, actionable: true, per_page: 20 },
    { enabled: !isStaff && Boolean(organization?.id) }
  );
  const { quota: consultationQuota, isLoading: isQuotaLoading } = useConsultationQuota({
    enabled: !isStaff && Boolean(organization?.id),
  });

  const staffConsultationsQuery = useConsultations(
    { staff: true, actionable: true, real_orgs: true, per_page: 50 },
    { enabled: isEngineer }
  );
  const staffChangesQuery = useChangeRequests(
    { staff: true, status: "pending", real_orgs: true, per_page: 50 },
    { enabled: isEngineer }
  );
  const [mutatingConsultId, setMutatingConsultId] = React.useState<string | null>(null);
  const [reviewingChangeId, setReviewingChangeId] = React.useState<string | null>(null);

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
      isEngineer
        ? effectiveOrgId
          ? ({ staff: true, orgId: effectiveOrgId } as const)
          : undefined
        : !isStaff && organization?.id
        ? ({ client: true } as const)
        : undefined,
    [effectiveOrgId, isEngineer, isStaff, organization?.id]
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
  const [isChoiceModalOpen, setIsChoiceModalOpen] = React.useState(false);

  const projects = React.useMemo(
    () => (requests || []).filter((r: RequestItem) => r.status !== "cancelled"),
    [requests]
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
    setIsChoiceModalOpen(true);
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

  const staffActionableDeploys = React.useMemo(
    () =>
      (staffMaintenance.deploys || []).filter(
        (d) =>
          d.status === "requested" ||
          d.status === "quoted" ||
          d.status === "approved"
      ),
    [staffMaintenance.deploys]
  );

  const renderStaffDeployQueue = () => {
    const hasDeploys = staffActionableDeploys.length > 0;
    const hasTickets = staffAppTickets.tickets.length > 0;
    if (!hasDeploys && !hasTickets) return null;

    return (
      <div className="space-y-4">
        {hasTickets && (
          <StaffAppTicketsInbox
            tickets={staffAppTickets.tickets}
            onResolve={(ticket) => setResolvingAppTicket(ticket)}
          />
        )}

        {hasDeploys && (
      <section
        aria-label="Antrean Pengajuan Deploy"
        className="rounded-2xl border border-border bg-card overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Rocket className="h-4 w-4 text-info" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-foreground">
              Pengajuan Deploy Masuk
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-info-subtle text-info text-xs font-semibold tabular-nums">
              {staffActionableDeploys.length}
            </span>
          </div>
          <Link
            href="/apps"
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            Kelola semua →
          </Link>
        </div>

        <div className="divide-y divide-border/70">
          {staffActionableDeploys.slice(0, 5).map((dep) => {
            const tierSpec = dep.quoted_tier ? getTierSpec(dep.quoted_tier) : null;
            const statusLabel =
              dep.status === "quoted"
                ? "Ditawarkan"
                : dep.status === "approved"
                ? dep.invoice_status === "paid"
                  ? "Siap Tayang"
                  : "Belum Bayar"
                : "Diminta";
            const statusClass =
              dep.status === "quoted"
                ? "bg-info-subtle text-info"
                : dep.status === "approved" && dep.invoice_status === "paid"
                ? "bg-success-subtle text-success"
                : "bg-warning-subtle text-warning";

            return (
              <div
                key={dep.id}
                className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-surface-raised/50 transition-colors text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground truncate">
                      {dep.app_name}
                    </span>
                    <span className={cn("px-2 py-0.5 rounded-full font-medium", statusClass)}>
                      {statusLabel}
                    </span>
                  </div>
                  <p className="text-muted-foreground truncate">
                    {dep.org_name_snapshot || "Klien"}
                    {dep.domain ? ` · ${dep.domain}` : ""}
                    {tierSpec
                      ? ` · ${tierSpec.name} (${formatIDR(dep.monthly_price_idr)}${getBillingPeriodSuffix(dep.quoted_tier)})`
                      : ""}
                  </p>
                </div>

                <Link
                  href="/apps"
                  className="inline-flex items-center px-3 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer"
                >
                  Tinjau
                </Link>
              </div>
            );
          })}
        </div>
      </section>
        )}

        <StaffResolveTicketModal
          isOpen={Boolean(resolvingAppTicket)}
          onClose={() => setResolvingAppTicket(null)}
          ticket={resolvingAppTicket}
          onSubmit={(ticketId, payload) =>
            staffAppTickets.resolveTicket({ ticketId, payload })
          }
          isSubmitting={staffAppTickets.isResolving}
          errorMessage={staffAppTickets.resolveError}
        />
      </div>
    );
  };

  if (isStaff && !orgParam) {
    if (isAdmin) {
      const unreadFeedbackCount = adminFeedbackSummary.summary.unread_count;
      const totalFeedbackCount = adminFeedbackSummary.summary.total_count;
      const teamSummary = adminTeamQuery.summary;

      return (
        <AppShell
          isStaff
          staffOverviewMode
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
            maintenanceCardSlot={
              <div className="rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                      Masukan &amp; Keluhan
                    </span>
                    <MessageSquareText
                      className={cn(
                        "h-4 w-4",
                        unreadFeedbackCount > 0 ? "text-warning" : "text-muted-foreground"
                      )}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {unreadFeedbackCount}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {unreadFeedbackCount > 0
                      ? `Belum dibaca · ${totalFeedbackCount} total masukan`
                      : `${totalFeedbackCount} total masukan tertangani`}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/60">
                  <span className="text-xs text-muted-foreground">
                    {unreadFeedbackCount > 0 ? "Perlu ditinjau" : "Semua terbaca"}
                  </span>
                  <Link
                    href="/admin/feedback"
                    className={cn(
                      "inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                      unreadFeedbackCount > 0
                        ? "bg-primary hover:bg-primary-hover text-primary-foreground"
                        : "bg-secondary hover:bg-secondary-hover text-foreground"
                    )}
                  >
                    Tinjau Masukan
                  </Link>
                </div>
              </div>
            }
            teamCardSlot={
              <div className="rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                      Tim Developer
                    </span>
                    <UserCog className="h-4 w-4 text-info" aria-hidden="true" />
                  </div>
                  <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {teamSummary.total_engineers}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {teamSummary.total_staff} total staf · {teamSummary.active_count} aktif
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/60">
                  <span className="text-xs text-muted-foreground">
                    {teamSummary.suspended_count > 0
                      ? `${teamSummary.suspended_count} nonaktif`
                      : "Semua akses aktif"}
                  </span>
                  <Link
                    href="/admin/developers"
                    className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer"
                  >
                    Kelola Tim
                  </Link>
                </div>
              </div>
            }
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

    const pendingTotal =
      (pendingMeta?.total ?? pendingRequestEntries.length) +
      staffConsultationsQuery.consultations.length +
      staffChangesQuery.changeRequests.length +
      staffActionableDeploys.length +
      staffAppTickets.tickets.length;

    const handleScheduleConsult = async (id: string, note: string) => {
      setMutatingConsultId(id);
      try {
        await staffConsultationsQuery.scheduleConsultation({ id, scheduledNote: note });
      } finally {
        setMutatingConsultId(null);
      }
    };

    const handleSubmitBrief = async (id: string, payload: SubmitBriefPayload) => {
      setMutatingConsultId(id);
      try {
        await staffConsultationsQuery.submitBrief({ id, payload });
      } finally {
        setMutatingConsultId(null);
      }
    };

    const handleReviewChange = async (
      crId: string,
      decision: "approved" | "rejected",
      note?: string
    ) => {
      setReviewingChangeId(crId);
      try {
        await staffChangesQuery.reviewChangeRequest({ crId, decision, reviewNote: note });
      } finally {
        setReviewingChangeId(null);
      }
    };

    return (
      <AppShell
        isStaff
        staffOverviewMode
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
            <StaffInboxHub
              pendingProjects={pendingRequestEntries}
              pendingProjectsTotal={pendingMeta?.total ?? pendingRequestEntries.length}
              consultations={staffConsultationsQuery.consultations}
              changeRequests={staffChangesQuery.changeRequests}
              isLoading={
                isPendingRequestsLoading &&
                staffConsultationsQuery.isLoading &&
                staffChangesQuery.isLoading
              }
              confirmingRequestId={confirmingRequestId}
              mutatingConsultationId={mutatingConsultId}
              reviewingChangeId={reviewingChangeId}
              errorMessage={
                confirmEstimateError ||
                staffConsultationsQuery.submitBriefError ||
                staffChangesQuery.reviewError
              }
              onConfirmEstimate={handleConfirmPendingEstimate}
              onScheduleConsultation={handleScheduleConsult}
              onSubmitBrief={handleSubmitBrief}
              onReviewChangeRequest={handleReviewChange}
              onOpenWorkspace={(req) => {
                setSelectedStaffOrgId(req.org_id);
                setActiveChannel(`req:${req.id}`);
              }}
            />
          }
          deploySlot={renderStaffDeployQueue()}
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

  const isClientEmptyOnboarding = !isStaff && !isLoading && !isError && projects.length === 0;

  const activeClientDeploys = React.useMemo(
    () =>
      clientDeployRequests.filter(
        (d) => d.status !== "live" && d.status !== "cancelled"
      ),
    [clientDeployRequests]
  );

  const clientQuotedDeploysCount = React.useMemo(
    () => activeClientDeploys.filter((d) => d.status === "quoted").length,
    [activeClientDeploys]
  );

  const clientSecurityUpdatesTotal = React.useMemo(
    () => clientApps.reduce((acc, a) => acc + (a.security_updates_month || 0), 0),
    [clientApps]
  );

  const clientSubProgress = React.useMemo(
    () =>
      subscription
        ? computeSubscriptionProgress({
            status: subscription.status,
            periodStart: subscription.current_period_start,
            periodEnd: subscription.current_period_end,
          })
        : null,
    [subscription]
  );

  const projectCounts = React.useMemo(() => {
    const active = projects.filter((p) => p.status === "active").length;
    const done = projects.filter((p) => p.status === "done").length;
    const queued = projects.length - active - done;
    return { all: projects.length, active, queued, done };
  }, [projects]);

  const filteredProjects = React.useMemo(() => {
    if (isStaff || projectStatusFilter === "all") return projects;
    if (projectStatusFilter === "active") {
      return projects.filter((p) => p.status === "active");
    }
    if (projectStatusFilter === "done") {
      return projects.filter((p) => p.status === "done");
    }
    return projects.filter((p) => p.status !== "active" && p.status !== "done");
  }, [isStaff, projectStatusFilter, projects]);

  return (
    <AppShell
      isStaff={isStaff}
      selectedOrgId={effectiveOrgId}
      activeClientName={staffOrgDisplayName}
      pendingApprovalsCount={isStaff ? pendingMeta?.total ?? pendingRequestEntries.length : 0}
      projects={projects}
      selectedProjectId={null}
      onSelectProject={(id, orgId) => {
        if (id) {
          if (orgId) setSelectedStaffOrgId(orgId);
          setActiveChannel(`req:${id}`);
          router.push(orgId ? `/workspace?request=${id}&org=${orgId}` : `/workspace?request=${id}`);
        }
      }}
      onReorderProjects={(ids) => void reorderRequests(ids)}
      onCreateProject={handleCreateProject}
    >
      <div
        className={cn(
          "w-full mx-auto py-4 space-y-6",
          isClientEmptyOnboarding ? "max-w-3xl" : "max-w-6xl"
        )}
      >
        {/* Minimalist Header (Hidden on client empty state so onboarding sits cleanly without title) */}
        {!isClientEmptyOnboarding && (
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
              Ringkasan prioritas project, pengajuan deploy, dan status aplikasi aktif
            </p>
          </div>
          )}

          {!isStaff && (
            <div className="flex items-center gap-2">
              <Link
                href="/apps"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-9"
              >
                <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Buka Aplikasi</span>
              </Link>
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
            </div>
          )}
        </div>
        )}

        {/* Client Top 3-Column Actionable Bento Cards (Reference 2 style) */}
        {!isStaff && !isClientEmptyOnboarding && (
          <section
            aria-label="Ringkasan Workspace"
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
          >
            <div className="rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-foreground">Langganan Aktif</span>
                  <CreditCard className="h-4 w-4 text-primary" aria-hidden="true" />
                </div>
                <p className="text-xl font-bold tracking-tight text-foreground">
                  {subscription?.plan?.name || "Belum Aktif"}
                </p>
                {clientSubProgress ? (
                  <div className="flex items-center gap-2.5 pt-0.5">
                    <SegmentedProgress
                      segments={clientSubProgress.segments}
                      ariaLabel="Sisa masa langganan"
                      valueText={`${clientSubProgress.timeLabel}, ${clientSubProgress.segments} dari 5`}
                    />
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {clientSubProgress.timeLabel}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Aktifkan paket untuk mulai mengajukan project
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/60">
                <span className="text-xs text-muted-foreground">
                  {projectCounts.active} project berjalan
                </span>
                <Link
                  href="/billing"
                  className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer"
                >
                  Kelola Paket
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-foreground">Pengajuan Deploy</span>
                  <Rocket className="h-4 w-4 text-info" aria-hidden="true" />
                </div>
                <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {activeClientDeploys.length}
                </p>
                <p className="text-xs text-muted-foreground">
                  {clientQuotedDeploysCount > 0
                    ? `${clientQuotedDeploysCount} penawaran siap disetujui`
                    : activeClientDeploys.length > 0
                    ? `${activeClientDeploys[0].app_name} sedang diproses`
                    : "Belum ada pengajuan deploy aktif"}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/60">
                <span className="text-xs text-muted-foreground">
                  {clientQuotedDeploysCount > 0 ? "Perlu persetujuan" : "Mulai Rp 1 jt/thn"}
                </span>
                <Link
                  href="/apps"
                  className={cn(
                    "inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                    clientQuotedDeploysCount > 0
                      ? "bg-primary hover:bg-primary-hover text-primary-foreground"
                      : "bg-secondary hover:bg-secondary-hover text-foreground"
                  )}
                >
                  {activeClientDeploys.length > 0 ? "Lihat Antrean" : "Ajukan Deploy"}
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-foreground">Aplikasi Dirawat</span>
                  <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
                </div>
                <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {clientApps.length}
                </p>
                <p className="text-xs text-muted-foreground">
                  {clientSecurityUpdatesTotal > 0
                    ? `${clientSecurityUpdatesTotal} pembaruan keamanan bulan ini`
                    : clientApps.length > 0
                    ? "Semua aplikasi dalam pemantauan"
                    : "Kelola & rawat aplikasi selesai di sini"}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/60">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{projectCounts.done} project selesai</span>
                </span>
                <Link
                  href="/apps"
                  className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer"
                >
                  Buka Aplikasi
                </Link>
              </div>
            </div>
          </section>
        )}

        {isStaff && clientPendingEntries.length > 0 && (
          <StaffInboxHub
            pendingProjects={clientPendingEntries}
            isLoading={isPendingRequestsLoading}
            consultations={[]}
            changeRequests={[]}
            confirmingRequestId={confirmingRequestId}
            errorMessage={confirmEstimateError}
            onConfirmEstimate={handleConfirmPendingEstimate}
            onScheduleConsultation={async () => {}}
            onSubmitBrief={async () => {}}
            onReviewChangeRequest={async () => {}}
            onOpenWorkspace={(req) => {
              setSelectedStaffOrgId(req.org_id);
              setActiveChannel(`req:${req.id}`);
            }}
          />
        )}

        {/* Main Asymmetric 12-Col Bento for Client, Clean Full-Width for Staff Client Detail */}
        <div
          className={cn(
            !isStaff && !isClientEmptyOnboarding
              ? "grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
              : "space-y-4"
          )}
        >
          <div className={cn(!isStaff && !isClientEmptyOnboarding && "lg:col-span-8 space-y-4")}>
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
              isStaff ? (
                <div className="threads-container p-10 text-center space-y-3">
                  <div className="text-sm font-semibold text-foreground">Belum ada project</div>
                  <p className="text-xs text-muted-foreground">
                    Klien ini belum mengirimkan project baru.
                  </p>
                </div>
              ) : (
                <ClientOnboardingWizard onCreateProject={() => void handleCreateProject()} />
              )
            ) : (
              <section className="rounded-2xl border border-border bg-card overflow-hidden">
                {!isStaff && (
                  <div className="px-5 pt-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
                    <div
                      role="tablist"
                      aria-label="Filter status project"
                      className="flex items-center gap-4 overflow-x-auto"
                    >
                      {(
                        [
                          { id: "all", label: "Semua", count: projectCounts.all },
                          { id: "active", label: "Aktif", count: projectCounts.active },
                          { id: "queued", label: "Antrean", count: projectCounts.queued },
                          { id: "done", label: "Selesai", count: projectCounts.done },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={projectStatusFilter === tab.id}
                          onClick={() => setProjectStatusFilter(tab.id)}
                          className={cn(
                            "inline-flex items-center gap-1.5 pb-3 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]",
                            projectStatusFilter === tab.id
                              ? "border-foreground text-foreground font-semibold"
                              : "border-transparent text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <span>{tab.label}</span>
                          <span className="px-1.5 py-0.5 rounded-full bg-secondary text-foreground text-xs tabular-nums">
                            {tab.count}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {filteredProjects.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Tidak ada project pada filter status ini.
                  </div>
                ) : (
                  <ol className="divide-y divide-border/70" aria-label="Urutan Prioritas Project">
                    {filteredProjects.map((proj: RequestItem, idx: number) => {
                      const roadmapTotal = proj.roadmap_items?.length || 0;
                      const roadmapDone =
                        proj.roadmap_items?.filter((item) => item.done).length || 0;
                      const unreadDone = isStaff
                        ? 0
                        : proj.roadmap_items?.filter((item) => item.done && !item.client_read_at).length || 0;
                      const isDragTarget = dragOverId === proj.id && draggingId !== proj.id;
                      const isActiveLocked = isStaff || proj.status === "active" || projectStatusFilter !== "all";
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
                            "cv-auto-item px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-raised/50 transition-colors",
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
                                {unreadDone > 0 && (
                                  <span className="px-2 py-0.5 rounded-full bg-success-subtle text-success text-xs font-semibold tabular-nums">
                                    {unreadDone} fitur baru selesai
                                  </span>
                                )}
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
                            {!isStaff && proj.status === "done" && (() => {
                              const dep = clientDeployRequests.find((d) => d.request_ref === proj.id);
                              const hasActiveDeploy = dep && dep.status !== "cancelled" && dep.status !== "rejected";
                              return hasActiveDeploy ? (
                                <Link
                                  href="/apps"
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer min-h-11 sm:min-h-8"
                                >
                                  Lihat Aplikasi
                                </Link>
                              ) : (
                                <Link
                                  href={`/apps?deploy_project=${encodeURIComponent(proj.id)}&title=${encodeURIComponent(proj.title)}`}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-xs font-medium text-primary-foreground transition-colors cursor-pointer min-h-11 sm:min-h-8"
                                >
                                  Ajukan Deploy
                                </Link>
                              );
                            })()}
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
                )}

                <div className="px-5 py-3 border-t border-border/70">
                  <PaginationBar
                    page={projectPage}
                    perPage={10}
                    total={requestsMeta?.total ?? projects.length}
                    onPageChange={setProjectPage}
                    ariaLabel="Halaman Prioritas Project"
                    itemLabel="project"
                  />
                </div>
              </section>
            )}
          </div>

          {/* Right 4-Col Contextual Lane for Client: Deploy Requests, Live Apps, & Consultations */}
          {!isStaff && !isClientEmptyOnboarding && (
            <aside aria-label="Pengajuan dan Aplikasi Aktif" className="lg:col-span-4 space-y-4">
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold text-foreground">
                    Pengajuan Deploy
                  </h2>
                  <Link
                    href="/apps"
                    className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    Semua →
                  </Link>
                </div>

                {activeClientDeploys.length === 0 ? (
                  <div className="p-4 text-xs text-muted-foreground space-y-2.5">
                    <p>Belum ada pengajuan deploy aktif. Mulai dari Rp 1 jt/tahun untuk situs statis.</p>
                    <Link
                      href="/apps"
                      className="inline-flex items-center px-3 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer"
                    >
                      Ajukan Deploy
                    </Link>
                  </div>
                ) : (
                  <ul className="divide-y divide-border/70">
                    {activeClientDeploys.slice(0, 4).map((dep) => {
                      const statusLabel =
                        dep.status === "quoted"
                          ? "Penawaran Siap"
                          : dep.status === "approved"
                          ? dep.invoice_status === "paid"
                            ? "Siap Tayang"
                            : "Menunggu Bayar"
                          : dep.status === "rejected"
                          ? "Ditolak"
                          : "Diminta";
                      const badgeCls =
                        dep.status === "quoted"
                          ? "bg-info-subtle text-info"
                          : dep.status === "approved" && dep.invoice_status === "paid"
                          ? "bg-success-subtle text-success"
                          : dep.status === "rejected"
                          ? "bg-danger-subtle text-danger"
                          : "bg-warning-subtle text-warning";

                      return (
                        <li
                          key={dep.id}
                          className="px-4 py-3 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-semibold text-foreground truncate">
                              {dep.app_name}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className={cn("px-2 py-0.5 rounded-full font-medium", badgeCls)}>
                                {statusLabel}
                              </span>
                              {dep.domain && (
                                <span className="text-muted-foreground font-mono truncate">
                                  {dep.domain}
                                </span>
                              )}
                            </div>
                          </div>
                          <Link
                            href={
                              dep.status === "approved" && dep.invoice_status !== "paid"
                                ? "/billing?view=history"
                                : "/apps"
                            }
                            className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors shrink-0 cursor-pointer"
                          >
                            {dep.status === "quoted"
                              ? "Tinjau"
                              : dep.status === "approved" && dep.invoice_status !== "paid"
                              ? "Bayar"
                              : "Detail"}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {clientApps.length > 0 && (
                <div className="rounded-2xl border border-border bg-card overflow-hidden">
                  <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold text-foreground">
                      Aplikasi Aktif ({clientApps.length})
                    </h2>
                    <Link
                      href="/apps"
                      className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      Kelola →
                    </Link>
                  </div>
                  <ul className="divide-y divide-border/70">
                    {clientApps.slice(0, 4).map((app) => (
                      <li
                        key={app.id}
                        className="px-4 py-3 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                "h-2 w-2 rounded-full shrink-0",
                                app.health_status === "healthy"
                                  ? "bg-success"
                                  : app.health_status === "incident"
                                  ? "bg-danger"
                                  : "bg-warning"
                              )}
                            />
                            <span className="font-semibold text-foreground truncate">
                              {app.name}
                            </span>
                          </div>
                          <p className="text-muted-foreground">
                            {app.current_version || "v1.0.0"} ·{" "}
                            {app.security_updates_month > 0
                              ? `${app.security_updates_month} patch/bln`
                              : "Terpantau"}
                          </p>
                        </div>
                        <Link
                          href="/apps"
                          className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors shrink-0 cursor-pointer"
                        >
                          Buka
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <ClientConsultationsSection
                consultations={clientConsultationsQuery.consultations}
                onApproveBrief={async (id) => {
                  const res = await clientConsultationsQuery.approveBrief(id);
                  if (res?.request?.id) {
                    setActiveChannel(`req:${res.request.id}`);
                    router.push(`/workspace?request=${res.request.id}`);
                  }
                }}
                onReviseBrief={(id, note) => clientConsultationsQuery.reviseBrief({ id, note })}
                onCancelConsultation={(id) => clientConsultationsQuery.cancelConsultation(id)}
                isApproving={clientConsultationsQuery.isApproving}
                isRevising={clientConsultationsQuery.isRevising}
                isCancelling={clientConsultationsQuery.isCancelling}
                errorMessage={clientConsultationsQuery.approveError}
              />
            </aside>
          )}
        </div>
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

      <NewProjectChoiceModal
        isOpen={isChoiceModalOpen}
        onClose={() => setIsChoiceModalOpen(false)}
        isFirstProject={projects.length === 0}
        quota={consultationQuota}
        isQuotaLoading={isQuotaLoading}
        onChooseConsult={() => {
          setIsChoiceModalOpen(false);
          router.push("/requests/new?mode=consult");
        }}
        onChooseSelfService={() => {
          setIsChoiceModalOpen(false);
          router.push("/requests/new?mode=self");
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
