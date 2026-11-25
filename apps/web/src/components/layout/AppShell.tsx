"use client";

import * as React from "react";
import { LogOut } from "lucide-react";
import { Sidebar, navItems } from "./Sidebar";
import { Link, usePathname } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { useSession } from "@/app/session";

export interface AppShellProps {
  children: React.ReactNode;
  user?: {
    name?: string;
    email?: string;
    role?: string;
  };
}

export function AppShell({ children, user: userProp }: AppShellProps) {
  const pathname = usePathname();
  const { user: sessionUser, organization, logoutStub } = useSession();

  const resolvedUser = userProp ?? (sessionUser
    ? {
        name: sessionUser.name,
        email: sessionUser.email,
        role: sessionUser.staff_role ?? organization?.name,
      }
    : undefined);

  const handleLogout = React.useCallback(async () => {
    await logoutStub();
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  }, [logoutStub]);

  return (
    <div className="min-h-screen bg-background text-foreground antialiased flex w-full">
      <Sidebar user={resolvedUser} onLogout={handleLogout} />

      <header className="fixed top-0 inset-x-0 z-40 flex md:hidden h-14 items-center justify-between px-4 bg-background/90 backdrop-blur-md border-b border-border/40">
        <Link href="/dashboard" className="flex items-center gap-2 cursor-pointer">
          <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center font-bold text-primary-foreground text-xs">
            G
          </div>
          <span className="font-bold text-xs tracking-tight text-foreground">GiLabs</span>
        </Link>

        <div className="flex items-center gap-2">
          {resolvedUser?.name && (
            <span className="text-xs text-muted-foreground truncate max-w-36">
              {resolvedUser.name}
            </span>
          )}
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar dari akun"
            className="flex min-h-[44px] min-w-11 items-center justify-center rounded-lg text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <nav
        className="fixed bottom-0 inset-x-0 z-40 flex md:hidden h-16 items-center justify-around bg-background/95 backdrop-blur-md border-t border-border/40 px-1 select-none"
        role="navigation"
        aria-label="Mobile Navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");

          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center min-h-[44px] py-1 px-2 rounded-lg transition-colors cursor-pointer",
                isActive ? "text-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn("h-4 w-4", isActive && "text-link")} aria-hidden="true" />
              <span className="text-xs mt-0.5">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <main className="flex-1 flex flex-col py-4 md:py-8 px-4 sm:px-6 lg:px-8 min-w-0">
        <div className="w-full max-w-5xl mx-auto min-h-screen flex flex-col pt-14 md:pt-0 pb-20 md:pb-0">
          {children}
        </div>
      </main>
    </div>
  );
}
