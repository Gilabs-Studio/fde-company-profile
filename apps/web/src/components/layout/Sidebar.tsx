"use client";

import * as React from "react";
import {
  CalendarRange,
  Check,
  ChevronDown,
  CreditCard,
  FolderArchive,
  GripVertical,
  LayoutGrid,
  LogOut,
  Moon,
  Package,
  Plus,
  RefreshCw,
  Settings,
  Sun,
  Users,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { Avatar } from "@/components/ui/avatar";
import { useTheme } from "@/shared/hooks/useTheme";

export interface SidebarProjectItem {
  id: string;
  request_number: number;
  title: string;
  status: string;
  unread_done_count?: number;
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
  { id: "billing", label: "Billing", href: "/billing", icon: CreditCard },
  { id: "team", label: "Team", href: "/team", icon: Users },
  { id: "account", label: "Pengaturan", href: "/account", icon: Settings },
];

export const staffPrimaryNavItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { id: "schedule", label: "Scheduler", href: "/schedule", icon: CalendarRange },
  { id: "clients", label: "Klien", href: "/clients", icon: Users },
  { id: "assets", label: "Master Asset", href: "/assets", icon: FolderArchive },
];

export const clientPrimaryNavItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { id: "schedule", label: "Timeline", href: "/schedule", icon: CalendarRange },
  { id: "assets", label: "Asset", href: "/assets", icon: FolderArchive },
];

export interface SidebarProps {
  user?: {
    name?: string;
    email?: string;
    role?: string;
  };
  isStaff?: boolean;
  orgs?: SidebarOrgItem[];
  selectedOrgId?: string;
  onSelectOrg?: (orgId: string) => void;
  projects?: SidebarProjectItem[];
  selectedProjectId?: string | null;
  onSelectProject?: (id: string | null) => void;
  onReorderProjects?: (orderedIds: string[]) => void;
  onCreateProject?: () => void;
  onLogout?: () => Promise<void> | void;
  staffOverviewMode?: boolean;
  activeClientName?: string;
  pendingApprovalsCount?: number;
  onRefreshData?: () => void;
  isRefreshingData?: boolean;
  onPrefetchNav?: (navId: string, href: string) => void;
  onPrefetchProject?: (projectId: string) => void;
}

export const Sidebar = React.memo(function Sidebar({
  user,
  isStaff = false,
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
  activeClientName,
  pendingApprovalsCount = 0,
  onRefreshData,
  isRefreshingData = false,
  onPrefetchNav,
  onPrefetchProject,
}: SidebarProps) {
  const hideProjects = isStaff && staffOverviewMode;
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [isProfileOpen, setIsProfileOpen] = React.useState(false);
  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const [dragOverId, setDragOverId] = React.useState<string | null>(null);
  const profileRef = React.useRef<HTMLDivElement>(null);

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
  const primaryItems = isStaff ? staffPrimaryNavItems : clientPrimaryNavItems;
  const showProjectsList = !hideProjects && (!isStaff || Boolean(activeClientName));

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
      {/* Top Section: Brand + Dashboard + Draggable Project List */}
      <div className="flex flex-col min-h-0 flex-1 space-y-5">
        <div className="flex items-center justify-between px-2">
          <Link href="/dashboard" className="flex items-center cursor-pointer">
            <img
              src="/logo-gilabs.png"
              alt="GiLabs"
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
            {!hideProjects && !isStaff && (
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
            const showStaffBadge = item.id === "dashboard" && isStaff && pendingApprovalsCount > 0;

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
                {showStaffBadge && (
                  <span
                    className="ml-auto px-1.5 py-0.5 rounded-full bg-warning-subtle text-warning text-xs font-semibold tabular-nums"
                    aria-label={`${pendingApprovalsCount} menunggu approve`}
                  >
                    {pendingApprovalsCount}
                  </span>
                )}
              </Link>
            );
          })}

          {showProjectsList && (
          <div className="pt-3 space-y-1">
            {isStaff && activeClientName && selectedOrgId && (
              <div className="px-2.5 pb-2 flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-medium text-foreground">{activeClientName}</span>
                <Link
                  href={`/clients/${selectedOrgId}`}
                  className="text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                >
                  Detail
                </Link>
              </div>
            )}
            <div className="px-2.5 pb-1 flex items-center justify-between text-xs text-muted-foreground">
              <span>Prioritas Project</span>
              <span className="tabular-nums">{projects.length}</span>
            </div>

            {projects.length === 0 ? (
              <div className="px-2.5 py-2 text-xs text-muted-foreground">
                Belum ada project
              </div>
            ) : (
              <ul className="space-y-0.5" aria-label="Daftar Project">
                {projects.map((proj, idx) => {
                  const isSelected = pathname === "/workspace" && selectedProjectId === proj.id;
                  const isDragTarget = dragOverId === proj.id && draggingId !== proj.id;
                  const isDone = proj.status === "done";
                  const unreadDoneCount = isStaff ? 0 : proj.unread_done_count ?? 0;
                  const hasUnreadDone = unreadDoneCount > 0;
                  const isActiveWork = proj.status === "active";
                  const canDragItem = !isStaff && Boolean(onReorderProjects) && proj.status !== "active";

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
                        "cv-auto-item group flex items-center gap-1.5 rounded-xl px-2 py-1.5 transition-colors",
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
                        onMouseEnter={() => onPrefetchProject?.(proj.id)}
                        onFocus={() => onPrefetchProject?.(proj.id)}
                        onClick={() => {
                          if (onSelectProject) {
                            onSelectProject(proj.id);
                          } else if (isStaff && selectedOrgId) {
                            router.push(`/workspace?request=${proj.id}&org=${selectedOrgId}`);
                          } else {
                            router.push(`/workspace?request=${proj.id}`);
                          }
                        }}
                        className="flex-1 min-w-0 flex items-center gap-2 text-left text-xs py-1 cursor-pointer"
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-2 w-2 rounded-full shrink-0",
                            isDone
                              ? "bg-success"
                              : hasUnreadDone
                              ? "bg-success ring-4 ring-success/20"
                              : isActiveWork
                              ? "bg-info"
                              : "bg-muted-foreground/50"
                          )}
                        />
                        <span className="truncate">{proj.title}</span>
                        {hasUnreadDone ? (
                          <span className="ml-auto px-1.5 py-0.5 rounded-full bg-success-subtle text-success text-xs font-semibold shrink-0 tabular-nums">
                            {unreadDoneCount} Baru
                          </span>
                        ) : (
                          <span className="ml-auto text-xs text-muted-foreground tabular-nums shrink-0">
                            {idx + 1}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          )}
        </div>
      </div>

      {/* Bottom Profile Popover Menu (Billing, Team, Rilis, Pengaturan, Tema, Keluar) */}
      <div className="relative pt-3" ref={profileRef}>
        {isProfileOpen && (
          <div
            role="menu"
            aria-label="Menu Profil"
            className="absolute bottom-14 left-0 w-full rounded-2xl bg-popover border border-border/60 p-1.5 shadow-xl z-50 space-y-0.5"
          >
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

            <Link
              href="/releases"
              onMouseEnter={() => onPrefetchNav?.("releases", "/releases")}
              onClick={() => setIsProfileOpen(false)}
              role="menuitem"
              className={cn(
                "flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer",
                pathname.startsWith("/releases")
                  ? "bg-muted text-foreground font-semibold"
                  : "text-foreground hover:bg-muted/60"
              )}
            >
              <Package className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span>Rilis</span>
            </Link>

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
