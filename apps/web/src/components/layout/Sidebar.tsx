"use client";

import * as React from "react";
import {
  LayoutDashboard,
  CheckSquare,
  PackageCheck,
  CreditCard,
  Users,
  Settings,
  LogOut,
} from "lucide-react";
import { Link, usePathname } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { Avatar } from "@/components/ui/avatar";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const navItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { id: "requests", label: "Requests", href: "/requests", icon: CheckSquare },
  { id: "delivery", label: "Delivery", href: "/releases", icon: PackageCheck },
  { id: "billing", label: "Billing", href: "/billing", icon: CreditCard },
  { id: "team", label: "Team", href: "/team", icon: Users },
  { id: "account", label: "Pengaturan", href: "/account", icon: Settings },
];

export interface SidebarProps {
  user?: {
    name?: string;
    email?: string;
    role?: string;
  };
  onLogout?: () => void;
}

export function Sidebar({ user, onLogout }: SidebarProps) {
  const pathname = usePathname();

  const handleLogout = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onLogout?.();
  };

  return (
    <aside
      className="sticky top-0 h-screen z-40 hidden md:flex flex-col justify-between py-6 px-3 bg-background select-none shrink-0 w-16 lg:w-64 transition-all duration-200 border-r border-border/40"
      role="navigation"
      aria-label="Sidebar Navigation"
    >
      <div className="space-y-6">
        <Link href="/dashboard" className="flex items-center gap-3 px-2 cursor-pointer">
          <div className="h-8 w-8 rounded-xl bg-primary flex items-center justify-center font-bold text-primary-foreground text-sm tracking-tight shrink-0">
            G
          </div>
          <span className="hidden lg:block font-bold text-sm tracking-tight text-foreground">
            GiLabs
          </span>
        </Link>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/");

            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-xs font-medium transition-all duration-200 cursor-pointer select-none",
                  isActive
                    ? "bg-secondary text-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    isActive ? "text-foreground" : "text-muted-foreground"
                  )}
                />
                <span className="hidden lg:block truncate">{item.label}</span>
                {isActive && (
                  <span className="hidden lg:inline-block ml-auto h-1.5 w-1.5 rounded-full bg-link shrink-0" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between p-2 rounded-xl bg-secondary/30 hover:bg-secondary/60 transition-colors">
          <Link
            href="/account"
            className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer"
          >
            <Avatar name={user?.name || "Pengguna"} size="sm" />
            <div className="hidden lg:block min-w-0">
              <div className="text-xs font-semibold text-foreground truncate">
                {user?.name || "Memuat..."}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {user?.email || "Portal"}
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title="Keluar"
            aria-label="Keluar dari akun"
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
