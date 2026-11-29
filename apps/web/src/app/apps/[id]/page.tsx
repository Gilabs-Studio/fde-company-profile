"use client";

import * as React from "react";
import { Link } from "@/i18n/routing";
import { RequireAuth, RequireRole } from "@/app/session";
import { AppShell } from "@/components/layout/AppShell";
import { AppDetailPage } from "@/routes/AppDetailPage";

export default function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = React.use(params);
  return (
    <RequireAuth>
      <RequireRole
        roles={["client_owner", "client_member", "staff_engineer"]}
        fallback={
          <AppShell isStaff staffOverviewMode>
            <div className="max-w-lg mx-auto my-12 rounded-2xl border border-border bg-card p-6 text-center space-y-3">
              <h1 className="text-base font-bold text-foreground">Halaman Khusus Tim Developer</h1>
              <p className="text-xs text-muted-foreground">
                Detail infrastruktur aplikasi hanya tersedia untuk tim developer dan klien.
              </p>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-medium min-h-[44px] sm:min-h-9 cursor-pointer"
              >
                Kembali ke Dashboard
              </Link>
            </div>
          </AppShell>
        }
      >
        <AppDetailPage id={id} />
      </RequireRole>
    </RequireAuth>
  );
}
