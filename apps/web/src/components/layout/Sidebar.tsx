"use client";

import * as React from "react";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import {
  Bell,
  CalendarRange,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  CreditCard,
  FolderArchive,
  GripVertical,
  LayoutGrid,
  LogOut,
  MessageSquarePlus,
  MessageSquareText,
  Moon,
  Package,
  Plus,
  RefreshCw,
  Search,
  Server,
  Settings,
  Star,
  Sun,
  UserCog,
  Users,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { Avatar } from "@/components/ui/avatar";
import { useTheme } from "@/shared/hooks/useTheme";

export type SidebarProjectFilterMode = "starred" | "all" | "client";

export interface SidebarProjectItem {
  id: string;
  request_number: number;
  title: string;
  status: string;
  unread_done_count?: number;
  unread_chat_count?: number;
  org_id?: string;
  org_name?: string;
  is_starred?: boolean;
  is_done?: boolean;
}

export interface SidebarOrgItem {
  org_id: string;
  name: string;
  message_count: number;
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const navItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { id: "schedule", label: "Timeline", href: "/schedule", icon: CalendarRange },
  { id: "assets", label: "Asset", href: "/assets", icon: FolderArchive },
  { id: "apps", label: "Deploy & Aplikasi", href: "/apps", icon: Server },
  { id: "billing", label: "Billing", href: "/billing", icon: CreditCard },
  { id: "team", label: "Team", href: "/team", icon: Users },
  { id: "account", label: "Pengaturan", href: "/account", icon: Settings },
];

export const staffPrimaryNavItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { id: "notifications", label: "Notifikasi", href: "/notifications", icon: Bell },
  { id: "schedule", label: "Scheduler", href: "/schedule", icon: CalendarRange },
  { id: "clients", label: "Klien", href: "/clients", icon: Users },
  { id: "assets", label: "Master Asset", href: "/assets", icon: FolderArchive },
  { id: "apps", label: "Deploy & Aplikasi", href: "/apps", icon: Server },
];

export const adminPrimaryNavItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { id: "notifications", label: "Notifikasi", href: "/notifications", icon: Bell },
  { id: "clients", label: "Klien", href: "/clients", icon: Users },
  { id: "admin-activity-logs", label: "Log Kontribusi", href: "/admin/activity-logs", icon: ClipboardList },
  { id: "admin-feedback", label: "Masukan", href: "/admin/feedback", icon: MessageSquareText },
  { id: "admin-developers", label: "Tim Developer", href: "/admin/developers", icon: UserCog },
];

export const clientPrimaryNavItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { id: "notifications", label: "Notifikasi", href: "/notifications", icon: Bell },
  { id: "schedule", label: "Timeline", href: "/schedule", icon: CalendarRange },
  { id: "assets", label: "Asset", href: "/assets", icon: FolderArchive },
  { id: "apps", label: "Deploy & Aplikasi", href: "/apps", icon: Server },
];

const STAFF_FILTER_OPTIONS: Array<{ id: SidebarProjectFilterMode; label: string }> = [
  { id: "starred", label: "Bintang" },
  { id: "all", label: "Semua" },
  { id: "client", label: "Klien" },
];

export interface SidebarProps {
  user?: {
    name?: string;
    email?: string;
    role?: string;
  };
  isStaff?: boolean;
  isAdmin?: boolean;
  orgs?: SidebarOrgItem[];
  selectedOrgId?: string;
  onSelectOrg?: (orgId: string) => void;
  projects?: SidebarProjectItem[];
  selectedProjectId?: string | null;
  onSelectProject?: (id: string | null, orgId?: string) => void;
  onReorderProjects?: (orderedIds: string[]) => void;
  onCreateProject?: () => void;
  onLogout?: () => Promise<void> | void;
  staffOverviewMode?: boolean;
  activeClientName?: string;
  pendingApprovalsCount?: number;
  unreadFeedbackCount?: number;
  unreadNotificationsCount?: number;
  maintenanceBadgeCount?: number;
  sidebarProjectFilter?: SidebarProjectFilterMode;
  onSidebarProjectFilterChange?: (mode: SidebarProjectFilterMode) => void;
  onToggleStarProject?: (projectId: string) => void;
  onRefreshData?: () => void;
  isRefreshingData?: boolean;
  onPrefetchNav?: (navId: string, href: string) => void;
  onPrefetchProject?: (projectId: string, orgId?: string) => void;
}

export const Sidebar = React.memo(function Sidebar({
  user,
  isStaff = false,
  isAdmin = false,
  orgs,
  selectedOrgId,
  onSelectOrg,
  projects = [],
  selectedProjectId,
  onSelectProject,
  onReorderProjects,
  onCreateProject,
  onLogout,
  staffOverviewMode = false,
  pendingApprovalsCount = 0,
  unreadFeedbackCount = 0,
  unreadNotificationsCount = 0,
  maintenanceBadgeCount = 0,
  sidebarProjectFilter = "all",
  onSidebarProjectFilterChange,
  onToggleStarProject,
  onRefreshData,
  isRefreshingData = false,
  onPrefetchNav,
  onPrefetchProject,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [isProfileOpen, setIsProfileOpen] = React.useState(false);
  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const [dragOverId, setDragOverId] = React.useState<string | null>(null);
  const [staffSearch, setStaffSearch] = React.useState("");
  const profileRef = React.useRef<HTMLDivElement>(null);
  const orgSelectId = React.useId();
  const staffSearchId = React.useId();

  React.useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsProfileOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const isDashboardActive = pathname === "/dashboard";
  const primaryItems = isStaff
    ? isAdmin
      ? adminPrimaryNavItems
      : staffPrimaryNavItems
    : clientPrimaryNavItems;

  // Engineers see cross-org projects; Admin focuses on system management without project details
  const showProjectsList = (isStaff && !isAdmin) || (!isStaff && !staffOverviewMode);

  const staffClientOrgs = React.useMemo(() => {
    if (!isStaff) return [];
    const byId = new Map<string, { org_id: string; name: string }>();
    for (const o of orgs ?? []) {
      byId.set(o.org_id, { org_id: o.org_id, name: o.name });
    }
    for (const p of projects) {
      if (p.org_id && !byId.has(p.org_id)) {
        byId.set(p.org_id, { org_id: p.org_id, name: p.org_name || "Klien" });
      }
    }
    return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name, "id"));
  }, [isStaff, orgs, projects]);

  const effectiveClientFilterOrgId =
    selectedOrgId || staffClientOrgs[0]?.org_id || "";

  const visibleProjects = React.useMemo(() => {
    if (!isStaff) return projects;
    let base = projects;
    if (sidebarProjectFilter === "starred") {
      base = projects.filter((p) => p.is_starred);
    } else if (sidebarProjectFilter === "client" && effectiveClientFilterOrgId) {
      base = projects.filter((p) => p.org_id === effectiveClientFilterOrgId);
    }

    const q = staffSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.org_name || "").toLowerCase().includes(q)
    );
  }, [effectiveClientFilterOrgId, isStaff, projects, sidebarProjectFilter, staffSearch]);

  const starredCount = React.useMemo(
    () => (isStaff ? projects.filter((p) => p.is_starred).length : 0),
    [isStaff, projects]
  );

  const handleDropProject = (targetId: string) => {
    if (!draggingId || draggingId === targetId || !onReorderProjects) {
      setDraggingId(null);
      setDragOverId(null);
      return;
    }
    const ids = projects.map((p) => p.id);
    const fromIdx = ids.indexOf(draggingId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) {
      setDraggingId(null);
      setDragOverId(null);
      return;
    }
    const next = [...ids];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onReorderProjects(next);
    setDraggingId(null);
    setDragOverId(null);
  };

  return (
    <aside
      className="sticky top-0 h-dvh z-40 hidden md:flex flex-col justify-between py-5 px-3 bg-background select-none shrink-0 w-60 transition-all duration-200"
      role="navigation"
      aria-label="Sidebar Navigation"
    >
      {/* Top Section: Brand + Primary Nav + Project List */}
      <div className="flex flex-col min-h-0 flex-1 space-y-5">
        <div className="flex items-center justify-between px-2">
          <Link href="/dashboard" className="flex items-center cursor-pointer">
            <ProgressiveImage
              src="/logo-gilabs.png"
              alt="GiLabs"
              width={563}
              height={138}
              decoding="async"
              wrapperClassName="inline-flex items-center"
              className="brand-logo h-6 w-auto max-w-full object-contain"
            />
          </Link>
          <div className="flex items-center gap-1">
            {onRefreshData && (
              <button
                type="button"
                onClick={onRefreshData}
                disabled={isRefreshingData}
                title="Segarkan data terbaru"
                aria-label="Segarkan data"
                className="h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", isRefreshingData && "animate-spin")}
                  aria-hidden="true"
                />
              </button>
            )}
            {!isStaff && (
              <button
                type="button"
                onClick={() => {
                  if (onCreateProject) {
                    onCreateProject();
                  } else {
                    router.push("/requests/new");
                  }
                }}
                title="Project Baru"
                aria-label="Project Baru"
                className="h-8 w-8 rounded-xl bg-secondary hover:bg-secondary-hover text-foreground flex items-center justify-center transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col space-y-1 overflow-y-auto pr-0.5">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/dashboard"
                ? isDashboardActive
                : item.id === "clients"
                ? pathname === "/clients" ||
                  pathname.startsWith("/clients/") ||
                  (isStaff && pathname === "/workspace")
                : pathname === item.href || pathname.startsWith(item.href + "/");
            const showStaffBadge = item.id === "dashboard" && isStaff && !isAdmin && pendingApprovalsCount > 0;
            const showFeedbackBadge = item.id === "admin-feedback" && isAdmin && unreadFeedbackCount > 0;
            const showNotifBadge = item.id === "notifications" && unreadNotificationsCount > 0;
            const showAppsBadge = item.id === "apps" && !isAdmin && maintenanceBadgeCount > 0;

            return (
              <Link
                key={item.id}
                href={item.href}
                onMouseEnter={() => onPrefetchNav?.(item.id, item.href)}
                onFocus={() => onPrefetchNav?.(item.id, item.href)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 h-9 rounded-xl px-2.5 text-sm font-medium transition-colors cursor-pointer",
                  isActive
                    ? "bg-muted text-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
                {showAppsBadge && (
                  <span
                    className="ml-auto px-1.5 py-0.5 rounded-full bg-info-subtle text-info text-xs font-semibold tabular-nums"
                    aria-label={`${maintenanceBadgeCount} pembaruan aplikasi`}
                  >
                    {maintenanceBadgeCount}
                  </span>
                )}
                {showNotifBadge && (
                  <span
                    className="ml-auto px-1.5 py-0.5 rounded-full bg-info-subtle text-info text-xs font-semibold tabular-nums"
                    aria-label={`${unreadNotificationsCount} notifikasi belum dibaca`}
                  >
                    {unreadNotificationsCount > 99 ? "99+" : unreadNotificationsCount}
                  </span>
                )}
                {showStaffBadge && (
                  <span
                    className="ml-auto px-1.5 py-0.5 rounded-full bg-warning-subtle text-warning text-xs font-semibold tabular-nums"
                    aria-label={`${pendingApprovalsCount} menunggu approve`}
                  >
                    {pendingApprovalsCount}
                  </span>
                )}
                {showFeedbackBadge && (
                  <span
                    className="ml-auto px-1.5 py-0.5 rounded-full bg-warning-subtle text-warning text-xs font-semibold tabular-nums"
                    aria-label={`${unreadFeedbackCount} masukan belum dibaca`}
                  >
                    {unreadFeedbackCount}
                  </span>
                )}
              </Link>
            );
          })}

          {showProjectsList && (
            <div className="pt-3 space-y-2">
              <div className="px-2.5 flex items-center justify-between text-xs text-muted-foreground">
                <span>{isStaff ? "Project" : "Prioritas Project"}</span>
                <span className="tabular-nums">{visibleProjects.length}</span>
              </div>

              {isStaff && (
                <div className="space-y-1.5 px-1">
                  <div
                    className="grid grid-cols-3 gap-1 rounded-xl bg-secondary/70 p-0.5"
                    role="group"
                    aria-label="Filter project sidebar"
                  >
                    {STAFF_FILTER_OPTIONS.map((opt) => {
                      const active = sidebarProjectFilter === opt.id;
                      const label =
                        opt.id === "starred" && starredCount > 0
                          ? `${opt.label} ${starredCount}`
                          : opt.label;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          aria-label={
                            opt.id === "starred"
                              ? `Project dibintangi (${starredCount})`
                              : opt.label
                          }
                          onClick={() => onSidebarProjectFilterChange?.(opt.id)}
                          className={cn(
                            "rounded-lg px-1.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                            active
                              ? "bg-background text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {sidebarProjectFilter === "client" && staffClientOrgs.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <label htmlFor={orgSelectId} className="sr-only">
                        Pilih organisasi klien
                      </label>
                      <select
                        id={orgSelectId}
                        value={effectiveClientFilterOrgId}
                        onChange={(e) => onSelectOrg?.(e.target.value)}
                        className="native-select w-full h-8 text-xs min-h-8"
                      >
                        {staffClientOrgs.map((org) => (
                          <option key={org.org_id} value={org.org_id}>
                            {org.name}
                          </option>
                        ))}
                      </select>
                      {effectiveClientFilterOrgId && (
                        <Link
                          href={`/clients/${effectiveClientFilterOrgId}`}
                          className="text-xs text-muted-foreground hover:text-foreground shrink-0 px-1 cursor-pointer"
                          title="Lihat detail klien"
                        >
                          Detail
                        </Link>
                      )}
                    </div>
                  )}

                  {(sidebarProjectFilter === "all" || projects.length > 5) && (
                    <div className="relative">
                      <label htmlFor={staffSearchId} className="sr-only">
                        Cari project di sidebar
                      </label>
                      <Search
                        className="h-3 w-3 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id={staffSearchId}
                        type="search"
                        value={staffSearch}
                        onChange={(e) => setStaffSearch(e.target.value)}
                        placeholder="Cari project..."
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        className="w-full h-8 rounded-lg border border-border bg-secondary/40 pl-7 pr-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      />
                    </div>
                  )}
                </div>
              )}

              {visibleProjects.length === 0 ? (
                <div className="px-2.5 py-2 space-y-1.5 text-xs text-muted-foreground">
                  <p>
                    {isStaff && sidebarProjectFilter === "starred"
                      ? "Belum ada project dibintangi."
                      : "Belum ada project."}
                  </p>
                  {isStaff && sidebarProjectFilter === "starred" && projects.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onSidebarProjectFilterChange?.("all")}
                      className="text-xs font-medium text-foreground underline underline-offset-2 cursor-pointer"
                    >
                      Lihat semua project
                    </button>
                  )}
                </div>
              ) : (
                <ul className="space-y-0.5" aria-label="Daftar Project">
                  {visibleProjects.map((proj, idx) => {
                    const isSelected = pathname === "/workspace" && selectedProjectId === proj.id;
                    const isDragTarget = dragOverId === proj.id && draggingId !== proj.id;
                    const isDone = proj.status === "done" || Boolean(proj.is_done);
                    const unreadDoneCount = isStaff ? 0 : proj.unread_done_count ?? 0;
                    const unreadChatCount = proj.unread_chat_count ?? 0;
                    const hasUnreadDone = unreadDoneCount > 0;
                    const isActiveWork = proj.status === "active";
                    const canDragItem = !isStaff && Boolean(onReorderProjects) && proj.status !== "active";
                    const targetOrgId = proj.org_id || selectedOrgId;

                    return (
                      <li
                        key={proj.id}
                        draggable={canDragItem}
                        onDragStart={() => {
                          if (canDragItem) setDraggingId(proj.id);
                        }}
                        onDragOver={(e) => {
                          if (!canDragItem) return;
                          e.preventDefault();
                          if (dragOverId !== proj.id) setDragOverId(proj.id);
                        }}
                        onDragLeave={() => {
                          if (dragOverId === proj.id) setDragOverId(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (canDragItem) handleDropProject(proj.id);
                        }}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDragOverId(null);
                        }}
                        className={cn(
                          "cv-auto-item group flex items-center gap-1 rounded-xl px-2 py-1 transition-colors",
                          isSelected
                            ? "bg-muted text-foreground font-semibold"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/40",
                          isDragTarget && "bg-secondary ring-1 ring-focus-ring"
                        )}
                      >
                        {canDragItem && (
                          <span
                            title="Geser urutan prioritas"
                            className="text-muted-foreground/50 group-hover:text-muted-foreground cursor-grab active:cursor-grabbing shrink-0"
                          >
                            <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        )}

                        <button
                          type="button"
                          onMouseEnter={() => onPrefetchProject?.(proj.id, targetOrgId)}
                          onFocus={() => onPrefetchProject?.(proj.id, targetOrgId)}
                          onClick={() => {
                            if (onSelectProject) {
                              onSelectProject(proj.id, targetOrgId);
                            } else if (isStaff && targetOrgId) {
                              router.push(`/workspace?request=${proj.id}&org=${targetOrgId}`);
                            } else {
                              router.push(`/workspace?request=${proj.id}`);
                            }
                          }}
                          className="flex-1 min-w-0 flex items-center gap-2 text-left text-xs py-1 cursor-pointer"
                        >
                          {isDone ? (
                            <CheckCircle2
                              className="h-3.5 w-3.5 text-success shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              className={cn(
                                "h-2 w-2 rounded-full shrink-0",
                                hasUnreadDone
                                  ? "bg-success ring-4 ring-success/20"
                                  : isActiveWork
                                  ? "bg-info"
                                  : "bg-muted-foreground/50"
                              )}
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="truncate">{proj.title}</div>
                            {isStaff && sidebarProjectFilter !== "client" && proj.org_name && (
                              <div className="truncate text-xs text-muted-foreground/80 font-normal">
                                {proj.org_name}
                              </div>
                            )}
                          </div>
                          {unreadChatCount > 0 ? (
                            <span
                              className="ml-auto px-1.5 py-0.5 rounded-full bg-info-subtle text-info text-xs font-semibold shrink-0 tabular-nums"
                              aria-label={`${unreadChatCount} chat belum dibaca`}
                            >
                              {unreadChatCount > 99 ? "99+" : unreadChatCount}
                            </span>
                          ) : !isStaff && hasUnreadDone ? (
                            <span className="ml-auto px-1.5 py-0.5 rounded-full bg-success-subtle text-success text-xs font-semibold shrink-0 tabular-nums">
                              {unreadDoneCount} Baru
                            </span>
                          ) : !isStaff ? (
                            <span className="ml-auto text-xs text-muted-foreground tabular-nums shrink-0">
                              {idx + 1}
                            </span>
                          ) : null}
                        </button>

                        {isStaff && onToggleStarProject && (
                          <button
                            type="button"
                            onClick={() => onToggleStarProject(proj.id)}
                            aria-pressed={Boolean(proj.is_starred)}
                            aria-label={
                              proj.is_starred
                                ? `Hapus bintang ${proj.title}`
                                : `Bintangi ${proj.title}`
                            }
                            title={proj.is_starred ? "Hapus bintang" : "Bintangi project"}
                            className={cn(
                              "p-1 rounded-lg transition-colors cursor-pointer shrink-0",
                              proj.is_starred
                                ? "text-warning"
                                : "text-muted-foreground/40 hover:text-foreground opacity-60 group-hover:opacity-100 focus-visible:opacity-100"
                            )}
                          >
                            <Star
                              className={cn("h-3.5 w-3.5", proj.is_starred && "fill-current")}
                              aria-hidden="true"
                            />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom: Masukan link directly above Profile button + Popover Menu */}
      <div className="relative pt-3 space-y-1" ref={profileRef}>
        {!isAdmin && (
          <Link
            href="/feedback"
            onMouseEnter={() => onPrefetchNav?.("feedback", "/feedback")}
            onFocus={() => onPrefetchNav?.("feedback", "/feedback")}
            aria-current={pathname === "/feedback" || pathname.startsWith("/feedback/") ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 h-9 rounded-xl px-2.5 text-xs font-medium transition-colors cursor-pointer",
              pathname === "/feedback" || pathname.startsWith("/feedback/")
                ? "bg-muted text-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
            )}
          >
            <MessageSquarePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Masukan</span>
          </Link>
        )}

        {isProfileOpen && (
          <div
            role="menu"
            aria-label="Menu Profil"
            className="absolute bottom-14 left-0 w-full rounded-2xl bg-popover border border-border/60 p-1.5 shadow-xl z-50 space-y-0.5"
          >
            {!isStaff && (
              <>
                <Link
                  href="/billing"
                  onMouseEnter={() => onPrefetchNav?.("billing", "/billing")}
                  onClick={() => setIsProfileOpen(false)}
                  role="menuitem"
                  className={cn(
                    "flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer",
                    pathname.startsWith("/billing")
                      ? "bg-muted text-foreground font-semibold"
                      : "text-foreground hover:bg-muted/60"
                  )}
                >
                  <CreditCard className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span>Billing</span>
                </Link>

                <Link
                  href="/team"
                  onMouseEnter={() => onPrefetchNav?.("team", "/team")}
                  onClick={() => setIsProfileOpen(false)}
                  role="menuitem"
                  className={cn(
                    "flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer",
                    pathname.startsWith("/team")
                      ? "bg-muted text-foreground font-semibold"
                      : "text-foreground hover:bg-muted/60"
                  )}
                >
                  <Users className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span>Team</span>
                </Link>
              </>
            )}

            {isAdmin && (
              <>
                <Link
                  href="/admin/activity-logs"
                  onMouseEnter={() => onPrefetchNav?.("admin-activity-logs", "/admin/activity-logs")}
                  onClick={() => setIsProfileOpen(false)}
                  role="menuitem"
                  className={cn(
                    "flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer",
                    pathname.startsWith("/admin/activity-logs")
                      ? "bg-muted text-foreground font-semibold"
                      : "text-foreground hover:bg-muted/60"
                  )}
                >
                  <ClipboardList className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span>Log Kontribusi</span>
                </Link>

                <Link
                  href="/admin/developers"
                  onMouseEnter={() => onPrefetchNav?.("admin-developers", "/admin/developers")}
                  onClick={() => setIsProfileOpen(false)}
                  role="menuitem"
                  className={cn(
                    "flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer",
                    pathname.startsWith("/admin/developers")
                      ? "bg-muted text-foreground font-semibold"
                      : "text-foreground hover:bg-muted/60"
                  )}
                >
                  <UserCog className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span>Tim Developer</span>
                </Link>

                <Link
                  href="/admin/feedback"
                  onMouseEnter={() => onPrefetchNav?.("admin-feedback", "/admin/feedback")}
                  onClick={() => setIsProfileOpen(false)}
                  role="menuitem"
                  className={cn(
                    "flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer",
                    pathname.startsWith("/admin/feedback")
                      ? "bg-muted text-foreground font-semibold"
                      : "text-foreground hover:bg-muted/60"
                  )}
                >
                  <MessageSquareText className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span>Masukan Pengguna</span>
                </Link>
              </>
            )}

            <Link
              href="/account"
              onClick={() => setIsProfileOpen(false)}
              role="menuitem"
              className={cn(
                "flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer",
                pathname.startsWith("/account")
                  ? "bg-muted text-foreground font-semibold"
                  : "text-foreground hover:bg-muted/60"
              )}
            >
              <Settings className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span>Pengaturan</span>
            </Link>

            <div className="my-1 border-t border-border/50" />

            <button
              type="button"
              role="menuitem"
              onClick={() => toggleTheme()}
              className="flex w-full items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs text-foreground hover:bg-muted/60 transition-colors cursor-pointer text-left"
            >
              <span className="flex items-center gap-2.5">
                {theme === "light" ? (
                  <Moon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                ) : (
                  <Sun className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                )}
                <span>{theme === "light" ? "Mode Gelap" : "Mode Terang"}</span>
              </span>
              <Check className="h-3.5 w-3.5 text-muted-foreground opacity-60" aria-hidden="true" />
            </button>

            {onLogout && (
              <button
                type="button"
                role="menuitem"
                onClick={async () => {
                  setIsProfileOpen(false);
                  await onLogout();
                  router.push("/login");
                }}
                className="flex w-full items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs text-destructive hover:bg-danger-subtle transition-colors cursor-pointer text-left"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          aria-label="Menu Profil"
          aria-expanded={isProfileOpen}
          aria-haspopup="menu"
          onClick={() => setIsProfileOpen((prev) => !prev)}
          className="w-full flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar name={user?.name || "Pengguna"} size="sm" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-foreground truncate">
                {user?.name || "Memuat..."}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {user?.email || "Portal"}
              </div>
            </div>
          </div>
          <ChevronDown
            className={cn(
              "h-4 w-4 text-muted-foreground shrink-0 transition-transform",
              isProfileOpen && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>
      </div>
    </aside>
  );
});
