"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CreditCard,
  LogOut,
  Menu,
  Moon,
  Package,
  Plus,
  Settings,
  Sun,
  Users,
} from "lucide-react";
import {
  Sidebar,
  clientPrimaryNavItems,
  navItems,
  staffPrimaryNavItems,
  type SidebarOrgItem,
  type SidebarProjectItem,
} from "./Sidebar";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { useSession } from "@/app/session";
import { useTheme } from "@/shared/hooks/useTheme";
import { useRealtimeEvents } from "@/shared/hooks/useRealtimeEvents";
import { assetsService } from "@/features/assets";
import {
  BILLING_INVOICES_KEY,
  BILLING_SUBSCRIPTION_KEY,
  billingService,
} from "@/features/billing";
import { STAFF_ORGS_KEY, clientsService } from "@/features/clients";
import { releasesService } from "@/features/releases";
import {
  requestService,
  useReorderRequests,
  useRequests,
  type RequestItem,
} from "@/features/requests";
import { teamService } from "@/features/team";
import {
  useWorkspaceOrgs,
  useWorkspaceUIStore,
  workspaceService,
} from "@/features/workspace";

export interface AppShellProps {
  children: React.ReactNode;
  user?: {
    name?: string;
    email?: string;
    role?: string;
  };
  fullHeight?: boolean;
  isStaff?: boolean;
  orgs?: SidebarOrgItem[];
  selectedOrgId?: string;
  onSelectOrg?: (orgId: string) => void;
  projects?: SidebarProjectItem[];
  selectedProjectId?: string | null;
  onSelectProject?: (id: string | null) => void;
  onReorderProjects?: (orderedIds: string[]) => void;
  onCreateProject?: () => void;
  staffOverviewMode?: boolean;
  activeClientName?: string;
  pendingApprovalsCount?: number;
}

export function AppShell({
  children,
  user: userProp,
  fullHeight = false,
  isStaff: isStaffProp,
  orgs: orgsProp,
  selectedOrgId: selectedOrgIdProp,
  onSelectOrg: onSelectOrgProp,
  projects: projectsProp,
  selectedProjectId: selectedProjectIdProp,
  onSelectProject: onSelectProjectProp,
  onReorderProjects: onReorderProjectsProp,
  onCreateProject,
  staffOverviewMode = false,
  activeClientName: activeClientNameProp,
  pendingApprovalsCount: pendingApprovalsCountProp,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user: sessionUser, organization, logoutStub } = useSession();
  const { theme, toggleTheme } = useTheme();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const isStaff = isStaffProp ?? Boolean(sessionUser?.staff_role);
  useRealtimeEvents({
    isStaff,
    enabled: Boolean(sessionUser),
  });
  const {
    activeChannel,
    selectedStaffOrgId,
    setActiveChannel,
    setSelectedStaffOrgId,
  } = useWorkspaceUIStore();

  const { orgs: fetchedOrgs } = useWorkspaceOrgs(isStaff && !orgsProp);
  const orgs = orgsProp ?? fetchedOrgs;
  const effectiveOrgId =
    selectedOrgIdProp ??
    (isStaff ? selectedStaffOrgId || orgs[0]?.org_id || "" : organization?.id || "");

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

  const { requests: fetchedRequests } = useRequests(
    { sort: "position_asc", exclude_cancelled: true, per_page: 100 },
    requestScope,
    { enabled: !projectsProp && Boolean(requestScope) }
  );

  const { requests: fetchedPendingRequests, meta: fetchedPendingMeta } = useRequests(
    { unconfirmed: true, real_orgs: true, page: 1, per_page: 1 },
    { staff: true, orgId: "" },
    { enabled: isStaff && pendingApprovalsCountProp === undefined }
  );

  const resolvedPendingCount =
    pendingApprovalsCountProp ??
    (isStaff ? fetchedPendingMeta?.total ?? fetchedPendingRequests.length : 0);

  const { reorderRequests } = useReorderRequests(requestScope);

  const projects: SidebarProjectItem[] = React.useMemo(() => {
    if (projectsProp) return projectsProp;
    return (fetchedRequests || [])
      .filter((r: RequestItem) => r.status !== "cancelled")
      .map((r: RequestItem) => ({
        id: r.id,
        request_number: r.request_number ?? 0,
        title: r.title || "",
        status: r.status,
      }));
  }, [fetchedRequests, projectsProp]);

  const clientReviewCount = React.useMemo(
    () => (isStaff ? 0 : projects.filter((p) => p.status === "in_review").length),
    [isStaff, projects]
  );

  const handlePrefetchNav = React.useCallback(
    (navId: string, href: string) => {
      router.prefetch(href);
      if (!sessionUser) return;

      if (navId === "assets") {
        const orgKey = isStaff ? effectiveOrgId || "" : "";
        void queryClient.prefetchQuery({
          queryKey: ["assets", "summary", isStaff ? "staff" : "client", orgKey],
          queryFn: () => assetsService.getSummary(isStaff, orgKey || undefined),
        });
        void queryClient.prefetchQuery({
          queryKey: [
            "assets",
            "list",
            isStaff ? "staff" : "client",
            {
              org_id: isStaff ? effectiveOrgId || undefined : undefined,
              category: "all",
              status: "all",
              request_ref: undefined,
              q: undefined,
              page: 1,
              per_page: 20,
            },
          ],
          queryFn: () =>
            assetsService.listAssets(
              {
                org_id: isStaff ? effectiveOrgId || undefined : undefined,
                category: "all",
                status: "all",
                page: 1,
                per_page: 20,
              },
              isStaff
            ),
        });
      } else if (navId === "clients" && isStaff) {
        void queryClient.prefetchQuery({
          queryKey: [...STAFF_ORGS_KEY, { real_orgs: true, page: 1, per_page: 100 }],
          queryFn: () => clientsService.listOrgs({ real_orgs: true, page: 1, per_page: 100 }),
        });
      } else if (navId === "billing" && !isStaff) {
        void queryClient.prefetchQuery({
          queryKey: BILLING_SUBSCRIPTION_KEY,
          queryFn: async () => (await billingService.getSubscription()).data ?? null,
        });
        void queryClient.prefetchQuery({
          queryKey: [...BILLING_INVOICES_KEY, { status: "all", page: 1, per_page: 10 }],
          queryFn: async () => {
            const res = await billingService.getInvoices({ status: "all", page: 1, per_page: 10 });
            return { data: res.data ?? [], meta: res.meta };
          },
        });
      } else if (navId === "team" && !isStaff) {
        void queryClient.prefetchQuery({
          queryKey: ["team", "members"],
          queryFn: () => teamService.getTeam(),
        });
      } else if (navId === "releases" && !isStaff) {
        void queryClient.prefetchQuery({
          queryKey: ["releases", { scope: "client" }, 1, 10],
          queryFn: () => releasesService.list({ scope: "client" }, 1, 10),
        });
      } else if (navId === "schedule" && requestScope) {
        void queryClient.prefetchQuery({
          queryKey: [
            "requests",
            {
              status: "all",
              q: "",
              sort: "schedule_asc",
              exclude_cancelled: true,
              real_orgs: isStaff ? true : undefined,
              page: 1,
              per_page: 10,
            },
            requestScope,
          ],
          queryFn: () =>
            requestService.getRequests(
              {
                status: "all",
                q: "",
                sort: "schedule_asc",
                exclude_cancelled: true,
                real_orgs: isStaff ? true : undefined,
                page: 1,
                per_page: 10,
              },
              requestScope
            ),
        });
      }
    },
    [effectiveOrgId, isStaff, queryClient, requestScope, router, sessionUser]
  );

  const handlePrefetchProject = React.useCallback(
    (projectId: string) => {
      const targetUrl =
        isStaff && effectiveOrgId
          ? `/workspace?request=${projectId}&org=${effectiveOrgId}`
          : `/workspace?request=${projectId}`;
      router.prefetch(targetUrl);

      if (!sessionUser) return;
      const scope = { isStaff, orgId: effectiveOrgId || undefined };
      const orgKey = isStaff ? effectiveOrgId || "none" : "self";
      const channel = `req:${projectId}`;
      if (isStaff && !effectiveOrgId) return;

      void queryClient.prefetchQuery({
        queryKey: ["workspace-messages", orgKey, channel],
        queryFn: () => workspaceService.listMessages(channel, scope, 100),
      });
    },
    [effectiveOrgId, isStaff, queryClient, router, sessionUser]
  );

  const activeClientName =
    activeClientNameProp ?? orgs.find((o) => o.org_id === effectiveOrgId)?.name;

  const selectedProjectId =
    selectedProjectIdProp !== undefined
      ? selectedProjectIdProp
      : activeChannel.startsWith("req:")
      ? activeChannel.slice(4)
      : null;

  const handleSelectOrg = (orgId: string) => {
    if (onSelectOrgProp) {
      onSelectOrgProp(orgId);
      return;
    }
    setSelectedStaffOrgId(orgId);
    setActiveChannel("general");
  };

  const handleSelectProject = (projectId: string | null) => {
    if (onSelectProjectProp) {
      onSelectProjectProp(projectId);
      return;
    }
    if (projectId) {
      setActiveChannel(`req:${projectId}`);
      if (isStaff && effectiveOrgId) {
        router.push(`/workspace?request=${projectId}&org=${effectiveOrgId}`);
      } else {
        router.push(`/workspace?request=${projectId}`);
      }
    } else if (isStaff && effectiveOrgId) {
      setActiveChannel("general");
      router.push(`/clients/${effectiveOrgId}`);
    } else {
      setActiveChannel("general");
      router.push("/dashboard");
    }
  };

  const handleReorderProjects = (orderedIds: string[]) => {
    if (onReorderProjectsProp) {
      onReorderProjectsProp(orderedIds);
      return;
    }
    void reorderRequests(orderedIds);
  };

  const resolvedUser = userProp ?? (sessionUser
    ? {
        name: sessionUser.name,
        email: sessionUser.email,
        role: sessionUser.staff_role ?? organization?.name,
      }
    : undefined);

  const mobileBottomItems = isStaff
    ? [
        ...staffPrimaryNavItems,
        { id: "account", label: "Pengaturan", href: "/account", icon: Settings },
      ]
    : [
        ...clientPrimaryNavItems,
        ...navItems.filter((it) => it.id === "billing" || it.id === "account"),
      ];

  return (
    <div className="min-h-dvh bg-background text-foreground antialiased flex w-full">
      <Sidebar
        user={resolvedUser}
        isStaff={isStaff}
        orgs={orgs}
        selectedOrgId={effectiveOrgId}
        onSelectOrg={handleSelectOrg}
        projects={projects}
        selectedProjectId={selectedProjectId}
        onSelectProject={handleSelectProject}
        onReorderProjects={handleReorderProjects}
        onCreateProject={onCreateProject ?? (() => router.push("/requests/new"))}
        onLogout={logoutStub}
        staffOverviewMode={staffOverviewMode}
        activeClientName={activeClientName}
        pendingApprovalsCount={resolvedPendingCount}
        clientReviewCount={clientReviewCount}
        onPrefetchNav={handlePrefetchNav}
        onPrefetchProject={handlePrefetchProject}
      />

      <header className="fixed top-0 inset-x-0 z-40 flex md:hidden h-14 items-center justify-between px-4 bg-background/95 backdrop-blur-md border-b border-border/30">
        <Link href="/dashboard" className="flex items-center cursor-pointer">
          <img
            src="/logo-gilabs.png"
            alt="GiLabs"
            className="brand-logo h-5 w-auto object-contain"
          />
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (onCreateProject) {
                onCreateProject();
              } else {
                router.push("/requests/new");
              }
            }}
            aria-label="Project Baru"
            className="min-h-[44px] min-w-11 flex items-center justify-center rounded-xl text-foreground hover:bg-muted cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="relative">
            <button
              type="button"
              aria-label="Menu Profil"
              aria-expanded={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="min-h-[44px] min-w-11 flex items-center justify-center rounded-xl text-foreground hover:bg-muted cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            {isMobileMenuOpen && (
              <div className="absolute right-0 top-12 w-56 rounded-2xl bg-popover border border-border/60 p-1.5 shadow-xl z-50 space-y-0.5">
                <Link
                  href="/billing"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-foreground hover:bg-muted/60 cursor-pointer"
                >
                  <CreditCard className="h-4 w-4 text-muted-foreground" />
                  <span>Billing</span>
                </Link>
                <Link
                  href="/team"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-foreground hover:bg-muted/60 cursor-pointer"
                >
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span>Team</span>
                </Link>
                <Link
                  href="/releases"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-foreground hover:bg-muted/60 cursor-pointer"
                >
                  <Package className="h-4 w-4 text-muted-foreground" />
                  <span>Rilis</span>
                </Link>
                <Link
                  href="/account"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-foreground hover:bg-muted/60 cursor-pointer"
                >
                  <Settings className="h-4 w-4 text-muted-foreground" />
                  <span>Pengaturan</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    toggleTheme();
                    setIsMobileMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-foreground hover:bg-muted/60 cursor-pointer text-left"
                >
                  {theme === "light" ? (
                    <Moon className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Sun className="h-4 w-4 text-muted-foreground" />
                  )}
                  <span>{theme === "light" ? "Mode Gelap" : "Mode Terang"}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setIsMobileMenuOpen(false);
                    await logoutStub();
                    router.push("/login");
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-destructive hover:bg-danger-subtle cursor-pointer text-left"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Keluar</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <nav
        className="fixed bottom-0 inset-x-0 z-40 flex md:hidden h-16 items-center justify-around bg-background/95 backdrop-blur-md border-t border-border/30 px-1 select-none"
        role="navigation"
        aria-label="Mobile Navigation"
      >
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            pathname.startsWith(item.href + "/") ||
            (item.href === "/dashboard" && !isStaff && pathname === "/workspace");

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex flex-col items-center justify-center min-h-[44px] py-1 px-2 rounded-lg transition-colors cursor-pointer",
                isActive ? "text-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn("h-4 w-4", isActive && "text-foreground")} aria-hidden="true" />
              {item.id === "dashboard" && !isStaff && clientReviewCount > 0 && (
                <span
                  className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-warning"
                  aria-label={`${clientReviewCount} project menunggu review`}
                />
              )}
              <span className="text-xs mt-0.5">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <main
        className={cn(
          "flex-1 flex flex-col min-w-0 px-3 sm:px-6 lg:px-8 pt-16 pb-20 md:py-5",
          fullHeight && "md:h-dvh md:overflow-hidden"
        )}
      >
        <div
          className={cn(
            "w-full mx-auto flex-1 flex flex-col max-w-7xl",
            fullHeight && "min-h-0"
          )}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
