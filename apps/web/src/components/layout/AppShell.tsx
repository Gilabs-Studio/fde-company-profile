"use client";

import * as React from "react";
import { Sidebar, navItems } from "./Sidebar";
import { Link, usePathname } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";

export interface AppShellProps {
  children: React.ReactNode;
  user?: {
    name?: string;
    email?: string;
    role?: string;
  };
}

export function AppShell({ children, user }: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-background text-foreground antialiased flex w-full">
      {/* 1. Desktop Borderless Sidebar */}
      <Sidebar user={user} />

      {/* 2. Mobile Header */}
      <header className="fixed top-0 inset-x-0 z-40 flex md:hidden h-14 items-center justify-between px-4 bg-background/90 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center font-bold text-primary-foreground text-xs">
            G
          </div>
          <span className="font-bold text-xs tracking-tight text-foreground">GiLabs</span>
        </div>
      </header>

      {/* 3. Mobile Bottom Navigation */}
      <nav
        className="fixed bottom-0 inset-x-0 z-40 flex md:hidden h-14 items-center justify-around bg-background/90 backdrop-blur-md px-2 select-none"
        role="navigation"
        aria-label="Mobile Navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(item.href + "/");

          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center py-1 px-2 rounded-lg transition-colors cursor-pointer",
                isActive ? "text-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn("h-4 w-4", isActive && "text-link")} />
              <span className="text-xs mt-0.5">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* 4. Main Canvas Area */}
      <main className="flex-1 flex flex-col py-0 md:py-6 px-3 sm:px-6 lg:px-8 min-w-0">
        <div className="w-full max-w-6xl mx-auto min-h-screen flex flex-col pt-16 md:pt-0 pb-16 md:pb-0">
          {children}
        </div>
      </main>
    </div>
  );
}
