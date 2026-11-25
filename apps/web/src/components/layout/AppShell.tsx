"use client";

import * as React from "react";
import { Sidebar, navItems } from "./Sidebar";
import { ThemeToggle } from "./ThemeToggle";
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
  const { user: sessionUser, organization } = useSession();

  const resolvedUser = userProp ?? (sessionUser
    ? {
        name: sessionUser.name,
        email: sessionUser.email,
        role: sessionUser.staff_role ?? organization?.name,
      }
    : undefined);

  return (
    <div className="min-h-dvh bg-background text-foreground antialiased flex w-full">
      <Sidebar user={resolvedUser} />

      <header className="fixed top-0 inset-x-0 z-40 flex md:hidden h-14 items-center justify-between px-4 bg-background/90 backdrop-blur-md border-b border-border/40">
        <Link href="/dashboard" className="flex items-center cursor-pointer">
          <img
            src="/logo-gilabs.png"
            alt="GiLabs"
            className="brand-logo h-5 w-auto object-contain"
          />
        </Link>

        <div className="flex items-center gap-2">
          {resolvedUser?.name && (
            <span className="text-xs text-muted-foreground truncate max-w-36">
              {resolvedUser.name}
            </span>
          )}
          <ThemeToggle className="min-h-[44px] min-w-11" />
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

      <main className="flex-1 flex flex-col min-w-0 px-4 sm:px-6 lg:px-8 pt-20 pb-24 md:py-8">
        <div className="w-full max-w-6xl mx-auto flex-1 flex flex-col">
          {children}
        </div>
      </main>
    </div>
  );
}
