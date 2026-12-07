"use client";

import * as React from "react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import {
  Bell,
  ClipboardList,
  CreditCard,
  LogOut,
  Menu,
  MessageSquarePlus,
  MessageSquareText,
  Moon,
  Package,
  Plus,
  RefreshCw,
  Settings,
  Sun,
  UserCog,
  Users,
} from "lucide-react";
import {
  Sidebar,
  adminPrimaryNavItems,
  clientPrimaryNavItems,
  navItems,
  staffPrimaryNavItems,
  type SidebarOrgItem,
  type SidebarProjectItem,
} from "./Sidebar";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { isProjectCompleted } from "@/shared/lib/projectMeta";
import { useSession } from "@/app/session";
import { useTheme } from "@/shared/hooks/useTheme";
import { assetsService } from "@/features/assets";
import {
  BILLING_INVOICES_KEY,
  BILLING_SUBSCRIPTION_KEY,
  billingService,
} from "@/features/billing";
import { STAFF_ORGS_KEY, clientsService } from "@/features/clients";
import { feedbackService, useStaffFeedbackSummary } from "@/features/feedback";
import {
  NOTIFICATION_SUMMARY_KEY,
  notificationService,
  useNotificationSummary,
} from "@/features/notifications";
import {
  MAINTENANCE_CLIENT_APPS_KEY,
  MAINTENANCE_CLIENT_DEPLOYS_KEY,
  MAINTENANCE_STAFF_APPS_KEY,
  maintenanceService,
  useMaintenanceSummary,
} from "@/features/maintenance";
import {
  NewProjectChoiceModal,
  requestService,
  useEngineerTodoStore,
  useReorderRequests,
  useRequests,
  type RequestItem,
} from "@/features/requests";
import { teamService } from "@/features/team";
import { STAFF_TEAM_KEY, staffTeamService } from "@/features/staff-team";
import { STAFF_ACTIVITY_KEY, staffActivityService } from "@/features/staff-activity";
import {
  useWorkspaceOrgs,
  useWorkspaceUIStore,
  workspaceService,
} from "@/features/workspace";

type ProjectItemWithRoadmap = SidebarProjectItem & {
  roadmap_items?: Array<{ done?: boolean; client_read_at?: string }>;
};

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
  projects?: ProjectItemWithRoadmap[];
  selectedProjectId?: string | null;
  onSelectProject?: (id: string | null, orgId?: string) => void;
  onReorderProjects?: (orderedIds: string[]) => void;
  onCreateProject?: () => void;
  staffOverviewMode?: boolean;
  activeClientName?: string;
  pendingApprovalsCount?: number;
}

type ShellConfigProps = Omit<AppShellProps, "children">;

type ShellCallbacks = {
  onSelectOrg?: (orgId: string) => void;
  onSelectProject?: (id: string | null, orgId?: string) => void;
  onReorderProjects?: (orderedIds: string[]) => void;
  onCreateProject?: () => void;
};

type ShellDataState = Omit<
  ShellConfigProps,
  "onSelectOrg" | "onSelectProject" | "onReorderProjects" | "onCreateProject"
>;

const PORTAL_ROUTE_PREFIXES = [
  "/dashboard",
  "/workspace",
  "/schedule",
  "/assets",
  "/apps",
  "/clients",
  "/billing",
  "/team",
  "/account",
  "/requests",
  "/feedback",
  "/notifications",
  "/admin",
] as const;

function isPortalPathname(pathname: string): boolean {
  return PORTAL_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
  );
}

function shallowEqualProjects(
  a?: ProjectItemWithRoadmap[],
  b?: ProjectItemWithRoadmap[]
): boolean {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (
      a[i].id !== b[i].id ||
      a[i].status !== b[i].status ||
      a[i].title !== b[i].title ||
      a[i].org_id !== b[i].org_id ||
      a[i].org_name !== b[i].org_name ||
      a[i].is_starred !== b[i].is_starred ||
      a[i].is_done !== b[i].is_done ||
      a[i].unread_done_count !== b[i].unread_done_count ||
      a[i].unread_chat_count !== b[i].unread_chat_count ||
      a[i].roadmap_items?.length !== b[i].roadmap_items?.length
    ) {
      return false;
    }
  }
  return true;
}

function shallowEqualShellState(a: ShellDataState, b: ShellDataState): boolean {
  return (
    a.fullHeight === b.fullHeight &&
    a.isStaff === b.isStaff &&
    a.selectedOrgId === b.selectedOrgId &&
    a.selectedProjectId === b.selectedProjectId &&
    a.staffOverviewMode === b.staffOverviewMode &&
    a.activeClientName === b.activeClientName &&
    a.pendingApprovalsCount === b.pendingApprovalsCount &&
    a.orgs === b.orgs &&
    a.user?.name === b.user?.name &&
    a.user?.email === b.user?.email &&
    a.user?.role === b.user?.role &&
    shallowEqualProjects(a.projects, b.projects)
  );
}

interface PortalShellContextValue {
  syncOverrides: (data: ShellDataState, callbacks: ShellCallbacks) => void;
}

const PortalShellContext = React.createContext<PortalShellContextValue | null>(null);

export function PortalShellProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { status } = useSession();

  const isPortal = status === "authenticated" && isPortalPathname(pathname);
  const [dataOverrides, setDataOverrides] = React.useState<ShellDataState>({});
  const callbacksRef = React.useRef<ShellCallbacks>({});
  const hasSelectOrgRef = React.useRef(false);
  const hasSelectProjectRef = React.useRef(false);
  const hasReorderProjectsRef = React.useRef(false);
  const hasCreateProjectRef = React.useRef(false);
  const [callbackPresence, setCallbackPresence] = React.useState({
    selectOrg: false,
    selectProject: false,
    reorderProjects: false,
    createProject: false,
  });

  const syncOverrides = React.useCallback(
    (data: ShellDataState, callbacks: ShellCallbacks) => {
      callbacksRef.current = callbacks;
      hasSelectOrgRef.current = Boolean(callbacks.onSelectOrg);
      hasSelectProjectRef.current = Boolean(callbacks.onSelectProject);
      hasReorderProjectsRef.current = Boolean(callbacks.onReorderProjects);
      hasCreateProjectRef.current = Boolean(callbacks.onCreateProject);

      setCallbackPresence((prev) =>
        prev.selectOrg === hasSelectOrgRef.current &&
        prev.selectProject === hasSelectProjectRef.current &&
        prev.reorderProjects === hasReorderProjectsRef.current &&
        prev.createProject === hasCreateProjectRef.current
          ? prev
          : {
              selectOrg: hasSelectOrgRef.current,
              selectProject: hasSelectProjectRef.current,
              reorderProjects: hasReorderProjectsRef.current,
              createProject: hasCreateProjectRef.current,
            }
      );

      setDataOverrides((prev) => (shallowEqualShellState(prev, data) ? prev : data));
    },
    []
  );

  const stableOnSelectOrg = React.useCallback(
    (orgId: string) => callbacksRef.current.onSelectOrg?.(orgId),
    []
  );
  const stableOnSelectProject = React.useCallback(
    (id: string | null, orgId?: string) => callbacksRef.current.onSelectProject?.(id, orgId),
    []
  );
  const stableOnReorderProjects = React.useCallback(
    (ids: string[]) => callbacksRef.current.onReorderProjects?.(ids),
    []
  );
  const stableOnCreateProject = React.useCallback(
    () => callbacksRef.current.onCreateProject?.(),
    []
  );

  const contextValue = React.useMemo(
    () => ({ syncOverrides }),
    [syncOverrides]
  );

  if (!isPortal) {
    return <>{children}</>;
  }

  return (
    <PortalShellContext.Provider value={contextValue}>
      <AppShellFrame
        {...dataOverrides}
        fullHeight={dataOverrides.fullHeight ?? pathname === "/workspace"}
        staffOverviewMode={dataOverrides.staffOverviewMode ?? pathname === "/clients"}
        onSelectOrg={callbackPresence.selectOrg ? stableOnSelectOrg : undefined}
        onSelectProject={callbackPresence.selectProject ? stableOnSelectProject : undefined}
        onReorderProjects={callbackPresence.reorderProjects ? stableOnReorderProjects : undefined}
        onCreateProject={callbackPresence.createProject ? stableOnCreateProject : undefined}
      >
        {children}
      </AppShellFrame>
    </PortalShellContext.Provider>
  );
}

export function AppShell({ children, ...overrideProps }: AppShellProps) {
  const portalShell = React.useContext(PortalShellContext);
  const {
    onSelectOrg,
    onSelectProject,
    onReorderProjects,
    onCreateProject,
    ...dataProps
  } = overrideProps;

  React.useLayoutEffect(() => {
    if (!portalShell) return;
    portalShell.syncOverrides(dataProps, {
      onSelectOrg,
      onSelectProject,
      onReorderProjects,
      onCreateProject,
    });
  });

  if (portalShell) {
    return <>{children}</>;
  }

  return <AppShellFrame {...overrideProps}>{children}</AppShellFrame>;
}

const AppShellFrame = React.memo(function AppShellFrame({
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
  const activeFetches = useIsFetching();
  const { user: sessionUser, organization, logoutStub } = useSession();
  const { theme, toggleTheme } = useTheme();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [isChoiceModalOpen, setIsChoiceModalOpen] = React.useState(false);

  const isStaff = isStaffProp ?? Boolean(sessionUser?.staff_role);
  const isAdmin = sessionUser?.staff_role === "staff_admin";
  const isEngineer = isStaff && !isAdmin;
  const {
    activeChannel,
    selectedStaffOrgId,
    setActiveChannel,
    setSelectedStaffOrgId,
  } = useWorkspaceUIStore();
  const {
    starredProjectIds,
    sidebarProjectFilter,
    hydrate: hydrateEngineerStore,
    toggleStarProject,
    setSidebarProjectFilter,
  } = useEngineerTodoStore();

  React.useEffect(() => {
    if (isEngineer) {
      hydrateEngineerStore();
    }
  }, [hydrateEngineerStore, isEngineer]);

  const { orgs: fetchedOrgs } = useWorkspaceOrgs(isEngineer && !orgsProp);
  const orgs = orgsProp ?? fetchedOrgs;
  const effectiveOrgId =
    selectedOrgIdProp ??
    (isStaff ? selectedStaffOrgId || orgs[0]?.org_id || "" : organization?.id || "");

  React.useEffect(() => {
    if (isEngineer && !selectedStaffOrgId && orgs.length > 0) {
      setSelectedStaffOrgId(orgs[0].org_id);
    }
  }, [isEngineer, orgs, selectedStaffOrgId, setSelectedStaffOrgId]);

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

  // Clients fetch their org requests; Engineers fetch cross-org projects for sidebar exploration
  const { requests: fetchedClientRequests } = useRequests(
    { sort: "position_asc", exclude_cancelled: true, per_page: 100 },
    requestScope,
    { enabled: !isStaff && !projectsProp && Boolean(requestScope) }
  );

  const { requests: fetchedStaffRequests } = useRequests(
    { real_orgs: true, exclude_cancelled: true, sort: "schedule_asc", per_page: 100 },
    { staff: true, orgId: "" },
    { enabled: isEngineer }
  );

  const { requests: fetchedPendingRequests, meta: fetchedPendingMeta } = useRequests(
    { unconfirmed: true, real_orgs: true, page: 1, per_page: 1 },
    { staff: true, orgId: "" },
    { enabled: isEngineer && pendingApprovalsCountProp === undefined }
  );

  const { summary: feedbackSummary } = useStaffFeedbackSummary({
    enabled: isAdmin,
  });

  const { summary: notificationSummary } = useNotificationSummary({
    enabled: Boolean(sessionUser),
  });

  const { badgeCount: maintenanceBadgeCount } = useMaintenanceSummary(isStaff, {
    enabled: !isAdmin && Boolean(sessionUser),
  });

  const resolvedPendingCount =
    pendingApprovalsCountProp ??
    (isEngineer ? fetchedPendingMeta?.total ?? fetchedPendingRequests.length : 0);

  const { reorderRequests } = useReorderRequests(requestScope);

  const starredSet = React.useMemo(() => new Set(starredProjectIds), [starredProjectIds]);

  const projects: SidebarProjectItem[] = React.useMemo(() => {
    if (isAdmin) {
      return [];
    }
    const countUnreadDone = (items?: Array<{ done?: boolean; client_read_at?: string }>) =>
      isStaff ? 0 : (items || []).filter((it) => it.done && !it.client_read_at).length;

    const getUnreadChatCount = (reqId: string, orgId?: string) => {
      if (!orgId) return 0;
      return notificationSummary.unread_by_group[`chat:${orgId}:req:${reqId}`] ?? 0;
    };

    if (isStaff) {
      return (fetchedStaffRequests || [])
        .filter((r: RequestItem) => r.status !== "cancelled")
        .map((r: RequestItem) => {
          const doneCount = (r.roadmap_items || []).filter((it) => it.done).length;
          const totalCount = r.roadmap_items?.length ?? 0;
          return {
            id: r.id,
            request_number: r.request_number ?? 0,
            title: r.title || "",
            status: r.status,
            is_done: isProjectCompleted(r.status, doneCount, totalCount),
            unread_done_count: 0,
            unread_chat_count: getUnreadChatCount(r.id, r.org_id),
            org_id: r.org_id,
            org_name: r.org_name,
            is_starred: starredSet.has(r.id),
          };
        });
    }

    if (projectsProp) {
      return projectsProp.map((p) => {
        const doneCount = (p.roadmap_items || []).filter((it) => it.done).length;
        const totalCount = p.roadmap_items?.length ?? 0;
        return {
          id: p.id,
          request_number: p.request_number,
          title: p.title,
          status: p.status,
          is_done: p.is_done ?? isProjectCompleted(p.status, doneCount, totalCount),
          unread_done_count: p.unread_done_count ?? countUnreadDone(p.roadmap_items),
          unread_chat_count: p.unread_chat_count ?? getUnreadChatCount(p.id, organization?.id),
        };
      });
    }
    return (fetchedClientRequests || [])
      .filter((r: RequestItem) => r.status !== "cancelled")
      .map((r: RequestItem) => {
        const doneCount = (r.roadmap_items || []).filter((it) => it.done).length;
        const totalCount = r.roadmap_items?.length ?? 0;
        return {
          id: r.id,
          request_number: r.request_number ?? 0,
          title: r.title || "",
          status: r.status,
          is_done: isProjectCompleted(r.status, doneCount, totalCount),
          unread_done_count: countUnreadDone(r.roadmap_items),
          unread_chat_count: getUnreadChatCount(r.id, organization?.id),
        };
      });
  }, [
    fetchedClientRequests,
    fetchedStaffRequests,
    isAdmin,
    isStaff,
    notificationSummary.unread_by_group,
    organization?.id,
    projectsProp,
    starredSet,
  ]);

  const handleRefreshData = React.useCallback(() => {
    void queryClient.invalidateQueries();
  }, [queryClient]);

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
      } else if (navId === "apps") {
        if (isStaff) {
          void queryClient.prefetchQuery({
            queryKey: [...MAINTENANCE_STAFF_APPS_KEY, { q: "", health: "all", page: 1, per_page: 50 }],
            queryFn: () => maintenanceService.listStaffApps({ page: 1, per_page: 50 }),
          });
        } else {
          void queryClient.prefetchQuery({
            queryKey: MAINTENANCE_CLIENT_APPS_KEY,
            queryFn: () => maintenanceService.listClientApps(1, 50),
          });
          void queryClient.prefetchQuery({
            queryKey: MAINTENANCE_CLIENT_DEPLOYS_KEY,
            queryFn: () => maintenanceService.listClientDeployRequests(1, 50),
          });
        }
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
      } else if (navId === "notifications") {
        void queryClient.prefetchQuery({
          queryKey: NOTIFICATION_SUMMARY_KEY,
          queryFn: () => notificationService.getSummary(),
        });
        void queryClient.prefetchQuery({
          queryKey: [
            "notifications",
            "list",
            { status: "unread", category: "all", org_id: isStaff ? "all" : undefined, q: undefined, page: 1, per_page: 20 },
          ],
          queryFn: () =>
            notificationService.list({
              status: "unread",
              category: "all",
              org_id: isStaff ? "all" : undefined,
              page: 1,
              per_page: 20,
            }),
        });
      } else if (navId === "admin-feedback" && isAdmin) {
        void queryClient.prefetchQuery({
          queryKey: ["feedback", "staff", "summary"],
          queryFn: () => feedbackService.getStaffSummary(),
        });
      } else if (navId === "admin-developers" && isAdmin) {
        void queryClient.prefetchQuery({
          queryKey: [
            ...STAFF_TEAM_KEY,
            { role: "all", status: "all", q: undefined, page: 1, per_page: 20 },
          ],
          queryFn: () =>
            staffTeamService.list({ role: "all", status: "all", page: 1, per_page: 20 }),
        });
      } else if (navId === "admin-activity-logs" && isAdmin) {
        void queryClient.prefetchQuery({
          queryKey: [
            ...STAFF_ACTIVITY_KEY,
            {
              period: "this_month",
              from: undefined,
              to: undefined,
              actor_id: "all",
              category: "all",
              q: undefined,
              page: 1,
              per_page: 25,
            },
          ],
          queryFn: () =>
            staffActivityService.list({
              period: "this_month",
              actor_id: "all",
              category: "all",
              page: 1,
              per_page: 25,
            }),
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
    (projectId: string, projectOrgId?: string) => {
      const resolvedOrg = projectOrgId || effectiveOrgId;
      const targetUrl =
        isStaff && resolvedOrg
          ? `/workspace?request=${projectId}&org=${resolvedOrg}`
          : `/workspace?request=${projectId}`;
      router.prefetch(targetUrl);

      if (!sessionUser) return;
      const scope = { isStaff, orgId: resolvedOrg || undefined };
      const orgKey = isStaff ? resolvedOrg || "none" : "self";
      const channel = `req:${projectId}`;
      if (isStaff && !resolvedOrg) return;

      void queryClient.prefetchQuery({
        queryKey: ["workspace-messages", orgKey, channel],
        queryFn: () => workspaceService.listMessages(channel, scope, 30),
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

  const handleSelectOrg = React.useCallback(
    (orgId: string) => {
      if (onSelectOrgProp) {
        onSelectOrgProp(orgId);
        return;
      }
      setSelectedStaffOrgId(orgId);
      setActiveChannel("general");
    },
    [onSelectOrgProp, setActiveChannel, setSelectedStaffOrgId]
  );

  const handleSelectProject = React.useCallback(
    (projectId: string | null, projectOrgId?: string) => {
      const targetOrgId = projectOrgId || effectiveOrgId;
      if (
        onSelectProjectProp &&
        (!isStaff || !projectOrgId || projectOrgId === effectiveOrgId)
      ) {
        onSelectProjectProp(projectId);
        return;
      }
      if (projectId) {
        if (isStaff && targetOrgId) {
          setSelectedStaffOrgId(targetOrgId);
        }
        setActiveChannel(`req:${projectId}`);
        if (isStaff && targetOrgId) {
          router.push(`/workspace?request=${projectId}&org=${targetOrgId}`);
        } else {
          router.push(`/workspace?request=${projectId}`);
        }
      } else if (isStaff && targetOrgId) {
        setActiveChannel("general");
        router.push(`/clients/${targetOrgId}`);
      } else {
        setActiveChannel("general");
        router.push("/dashboard");
      }
    },
    [effectiveOrgId, isStaff, onSelectProjectProp, router, setActiveChannel, setSelectedStaffOrgId]
  );

  const handleReorderProjects = React.useCallback(
    (orderedIds: string[]) => {
      if (onReorderProjectsProp) {
        onReorderProjectsProp(orderedIds);
        return;
      }
      void reorderRequests(orderedIds);
    },
    [onReorderProjectsProp, reorderRequests]
  );

  const handleSidebarCreateProject = React.useCallback(() => {
    if (onCreateProject) {
      onCreateProject();
    } else {
      setIsChoiceModalOpen(true);
    }
  }, [onCreateProject]);

  const resolvedUser = React.useMemo(
    () =>
      userProp ??
      (sessionUser
        ? {
            name: sessionUser.name,
            email: sessionUser.email,
            role: sessionUser.staff_role ?? organization?.name,
          }
        : undefined),
    [organization?.name, sessionUser, userProp]
  );

  const mobileBottomItems = isAdmin
    ? adminPrimaryNavItems
        .filter((it) => it.id !== "notifications")
        .concat({
          id: "account",
          label: "Pengaturan",
          href: "/account",
          icon: Settings,
        })
    : isStaff
    ? staffPrimaryNavItems.filter((it) => it.id !== "assets").concat({
        id: "account",
        label: "Pengaturan",
        href: "/account",
        icon: Settings,
      })
    : [
        ...clientPrimaryNavItems,
        ...navItems.filter((it) => it.id === "billing"),
      ];

  return (
    <div className="min-h-dvh bg-background text-foreground antialiased flex w-full">
      <Sidebar
        user={resolvedUser}
        isStaff={isStaff}
        isAdmin={isAdmin}
        orgs={orgs}
        selectedOrgId={effectiveOrgId}
        onSelectOrg={handleSelectOrg}
        projects={projects}
        selectedProjectId={selectedProjectId}
        onSelectProject={handleSelectProject}
        onReorderProjects={handleReorderProjects}
        onCreateProject={handleSidebarCreateProject}
        onLogout={logoutStub}
        staffOverviewMode={staffOverviewMode}
        activeClientName={activeClientName}
        pendingApprovalsCount={isAdmin ? 0 : resolvedPendingCount}
        unreadFeedbackCount={feedbackSummary.unread_count}
        unreadNotificationsCount={notificationSummary.unread_count}
        maintenanceBadgeCount={isAdmin ? 0 : maintenanceBadgeCount}
        sidebarProjectFilter={sidebarProjectFilter}
        onSidebarProjectFilterChange={setSidebarProjectFilter}
        onToggleStarProject={toggleStarProject}
        onRefreshData={handleRefreshData}
        isRefreshingData={activeFetches > 0}
        onPrefetchNav={handlePrefetchNav}
        onPrefetchProject={handlePrefetchProject}
      />

      <header className="fixed top-0 inset-x-0 z-40 flex md:hidden h-14 items-center justify-between px-4 bg-background/95 backdrop-blur-md border-b border-border/30">
        <Link href="/dashboard" className="flex items-center cursor-pointer">
          <ProgressiveImage
            src="/logo-gilabs.png"
            alt="GiLabs"
            width={563}
            height={138}
            decoding="async"
            wrapperClassName="inline-flex items-center"
            className="brand-logo h-5 w-auto object-contain"
          />
        </Link>

        <div className="flex items-center gap-1.5">
          <Link
            href="/notifications"
            aria-label={
              notificationSummary.unread_count > 0
                ? `Notifikasi (${notificationSummary.unread_count} belum dibaca)`
                : "Notifikasi"
            }
            className="relative min-h-[44px] min-w-11 flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {notificationSummary.unread_count > 0 && (
              <span className="absolute top-1.5 right-1.5 px-1 rounded-full bg-info text-info-foreground text-xs font-semibold leading-4 tabular-nums">
                {notificationSummary.unread_count > 99 ? "99+" : notificationSummary.unread_count}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={handleRefreshData}
            disabled={activeFetches > 0}
            aria-label="Segarkan data"
            className="min-h-[44px] min-w-11 flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={cn("h-4 w-4", activeFetches > 0 && "animate-spin")}
              aria-hidden="true"
            />
          </button>

          {!isStaff && (
            <button
              type="button"
              onClick={handleSidebarCreateProject}
              aria-label="Project Baru"
              className="min-h-[44px] min-w-11 flex items-center justify-center rounded-xl text-foreground hover:bg-muted cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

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
                {isAdmin && (
                  <>
                    <Link
                      href="/admin/activity-logs"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-foreground hover:bg-muted/60 cursor-pointer"
                    >
                      <ClipboardList className="h-4 w-4 text-muted-foreground" />
                      <span>Log Kontribusi</span>
                    </Link>
                    <Link
                      href="/admin/developers"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-foreground hover:bg-muted/60 cursor-pointer"
                    >
                      <UserCog className="h-4 w-4 text-muted-foreground" />
                      <span>Tim Developer</span>
                    </Link>
                    <Link
                      href="/admin/feedback"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs text-foreground hover:bg-muted/60 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <MessageSquareText className="h-4 w-4 text-muted-foreground" />
                        <span>Masukan Pengguna</span>
                      </span>
                      {feedbackSummary.unread_count > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-warning-subtle text-warning text-xs font-semibold tabular-nums">
                          {feedbackSummary.unread_count}
                        </span>
                      )}
                    </Link>
                  </>
                )}
                {!isAdmin && (
                  <Link
                    href="/feedback"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-foreground hover:bg-muted/60 cursor-pointer"
                  >
                    <MessageSquarePlus className="h-4 w-4 text-muted-foreground" />
                    <span>Masukan</span>
                  </Link>
                )}
                {!isStaff && (
                  <>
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
                  </>
                )}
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
              {item.id === "notifications" && notificationSummary.unread_count > 0 && (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-info" aria-hidden="true" />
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

      {!isStaff && (
        <NewProjectChoiceModal
          isOpen={isChoiceModalOpen}
          onClose={() => setIsChoiceModalOpen(false)}
          isFirstProject={projects.length === 0}
          onChooseConsult={() => {
            setIsChoiceModalOpen(false);
            router.push("/consultations/new");
          }}
          onChooseSelfService={() => {
            setIsChoiceModalOpen(false);
            router.push("/requests/new?mode=self");
          }}
        />
      )}
    </div>
  );
});
