"use client";

import * as React from "react";
import { ArrowRight, GripVertical, Plus } from "lucide-react";
import { Link, useRouter } from "@/i18n/routing";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import { useSession } from "@/app/session";
import { useSubscription } from "@/features/billing";
import {
  BillingRequiredModal,
  useReorderRequests,
  useRequests,
  type BillingRequirementReason,
  type RequestItem,
} from "@/features/requests";
import {
  useWorkspaceOrgs,
  useWorkspaceUIStore,
} from "@/features/workspace";

export function HomePage() {
  const router = useRouter();
  const { user, organization } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const { subscription, isLoading: isSubLoading } = useSubscription({ enabled: !isStaff });

  const { selectedStaffOrgId, setSelectedStaffOrgId, setActiveChannel } = useWorkspaceUIStore();
  const { orgs } = useWorkspaceOrgs(isStaff);
  const effectiveOrgId = isStaff
    ? selectedStaffOrgId || orgs[0]?.org_id || ""
    : organization?.id || "";

  React.useEffect(() => {
    if (isStaff && !selectedStaffOrgId && orgs.length > 0) {
      setSelectedStaffOrgId(orgs[0].org_id);
    }
  }, [isStaff, orgs, selectedStaffOrgId, setSelectedStaffOrgId]);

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
    isLoading,
    isError,
    refetch,
  } = useRequests(
    { sort: "position_asc", per_page: 100 },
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

  const hasActiveBilling = isStaff || subscription?.status === "active";
  const billingReason: BillingRequirementReason = !subscription
    ? "none"
    : subscription.status === "pending"
    ? "pending"
    : subscription.status === "paused"
    ? "paused"
    : "cancelled";

  const handleCreateProject = () => {
    if (isSubLoading) return;
    if (!hasActiveBilling) {
      setIsBillingModalOpen(true);
      return;
    }
    router.push("/requests/new");
  };

  const handleReorderIds = async (fromId: string, toId: string) => {
    if (fromId === toId) return;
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
    const ids = projects.map((p: RequestItem) => p.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    await reorderRequests(ids);
  };

  return (
    <AppShell
      isStaff={isStaff}
      orgs={orgs}
      selectedOrgId={effectiveOrgId}
      onSelectOrg={(orgId) => {
        setSelectedStaffOrgId(orgId);
        setActiveChannel("general");
      }}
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
          <div className="space-y-0.5">
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              Dashboard
            </h1>
            <p className="text-xs text-muted-foreground">
              Urutan prioritas pengerjaan &amp; perkiraan estimasi FDE
            </p>
          </div>

          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={isSubLoading}
            onClick={handleCreateProject}
            className="min-h-[44px] sm:min-h-9"
          >
            <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
            <span>Project Baru</span>
          </Button>
        </div>

        {/* Super Simple Minimalist Priority Queue */}
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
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
          <ol className="space-y-2.5" aria-label="Urutan Prioritas Project">
            {projects.map((proj: RequestItem, idx: number) => {
              const roadmapTotal = proj.roadmap_items?.length || 0;
              const roadmapDone =
                proj.roadmap_items?.filter((item) => item.done).length || 0;
              const isDragTarget = dragOverId === proj.id && draggingId !== proj.id;

              return (
                <li
                  key={proj.id}
                  draggable
                  onDragStart={() => setDraggingId(proj.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverId !== proj.id) setDragOverId(proj.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverId === proj.id) setDragOverId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (draggingId) {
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
                    "threads-container p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors",
                    isDragTarget && "ring-2 ring-focus-ring"
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      title="Geser urutan prioritas"
                      className="text-muted-foreground/50 hover:text-foreground cursor-grab active:cursor-grabbing pt-1 shrink-0"
                    >
                      <GripVertical className="h-4 w-4" aria-hidden="true" />
                    </span>

                    <span className="h-6 w-6 rounded-full bg-secondary text-foreground text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                      {idx + 1}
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
                    <button
                      type="button"
                      aria-label={`Naikkan prioritas ${proj.title}`}
                      disabled={idx === 0 || isReorderingRequests}
                      onClick={() => void handleMoveDelta(idx, -1)}
                      className="px-2 py-1 rounded-lg border border-border text-xs text-muted-foreground hover:text-foreground disabled:opacity-35 cursor-pointer min-h-[44px] sm:min-h-8"
                    >
                      Naik
                    </button>
                    <button
                      type="button"
                      aria-label={`Turunkan prioritas ${proj.title}`}
                      disabled={idx === projects.length - 1 || isReorderingRequests}
                      onClick={() => void handleMoveDelta(idx, 1)}
                      className="px-2 py-1 rounded-lg border border-border text-xs text-muted-foreground hover:text-foreground disabled:opacity-35 cursor-pointer min-h-[44px] sm:min-h-8"
                    >
                      Turun
                    </button>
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
