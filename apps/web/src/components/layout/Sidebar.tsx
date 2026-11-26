"use client";

import * as React from "react";
import {
  LayoutDashboard,
  MessageSquare,
  CreditCard,
  Users,
  Settings,
} from "lucide-react";
import { Link, usePathname } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { Avatar } from "@/components/ui/avatar";
import { ThemeToggle } from "./ThemeToggle";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const navItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { id: "workspace", label: "Workspace", href: "/workspace", icon: MessageSquare },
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
}

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className="sticky top-0 h-dvh z-40 hidden md:flex flex-col justify-between py-6 px-2.5 lg:px-3.5 bg-background select-none shrink-0 w-16 lg:w-60 transition-all duration-200"
      role="navigation"
      aria-label="Sidebar Navigation"
    >
      <div className="space-y-6">
        <Link href="/dashboard" className="flex items-center justify-center lg:justify-start px-2 cursor-pointer">
          <img
            src="/logo-gilabs.png"
            alt="GiLabs"
            className="brand-logo h-6 w-auto max-w-full object-contain"
          />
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
                title={item.label}
                className={cn(
                  "flex items-center justify-center lg:justify-start gap-3 h-10 rounded-xl px-2.5 lg:px-3 text-sm font-medium transition-colors cursor-pointer select-none",
                  isActive
                    ? "bg-muted text-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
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
              </Link>
            );
          })}
        </nav>
      </div>

      <div>
        <div className="flex flex-col lg:flex-row items-center justify-center lg:justify-between gap-2 p-2 rounded-xl hover:bg-muted/40 transition-colors">
          <Link
            href="/account"
            className="flex items-center gap-2.5 min-w-0 lg:flex-1 cursor-pointer"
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
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}
