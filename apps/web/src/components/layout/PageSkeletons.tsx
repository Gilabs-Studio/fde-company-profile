import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export function AppShellSkeleton() {
  return (
    <div className="min-h-dvh bg-background text-foreground antialiased flex w-full" aria-busy="true" aria-label="Memuat portal">
      <aside className="hidden md:flex flex-col justify-between py-5 px-3 bg-background shrink-0 w-60 border-r border-border/30">
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <Skeleton className="h-6 w-24 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-9 w-full rounded-xl" />
            <Skeleton className="h-9 w-full rounded-xl" />
            <Skeleton className="h-9 w-full rounded-xl" />
          </div>
          <div className="pt-2 space-y-2">
            <Skeleton className="h-3 w-28 mx-2 rounded" />
            <Skeleton className="h-8 w-full rounded-xl" />
            <Skeleton className="h-8 w-full rounded-xl" />
            <Skeleton className="h-8 w-full rounded-xl" />
          </div>
        </div>
        <div className="flex items-center gap-2.5 p-2">
          <Skeleton className="h-8 w-8 rounded-full shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-24 rounded" />
            <Skeleton className="h-2.5 w-32 rounded" />
          </div>
        </div>
      </aside>
      <main className="flex-1 min-w-0 px-3 sm:px-6 lg:px-8 pt-16 pb-20 md:py-5">
        <div className="w-full mx-auto max-w-7xl">
          <DashboardPageSkeleton />
        </div>
      </main>
    </div>
  );
}

export function DashboardPageSkeleton() {
  return (
    <div className="w-full max-w-3xl mx-auto py-4 space-y-6" aria-busy="true" aria-label="Memuat dashboard">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-7 w-36 rounded-lg" />
          <Skeleton className="h-3.5 w-64 rounded" />
        </div>
        <Skeleton className="h-9 w-32 rounded-xl" />
      </div>

      <div className="space-y-2.5">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="threads-container p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <Skeleton className="h-6 w-6 rounded-full shrink-0 mt-0.5" />
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-48 rounded" />
                  <Skeleton className="h-4 w-20 rounded-full" />
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-28 rounded-full" />
                  <Skeleton className="h-3 w-16 rounded" />
                </div>
              </div>
            </div>
            <Skeleton className="h-8 w-20 rounded-lg shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function WorkspacePageSkeleton() {
  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-4" aria-busy="true" aria-label="Memuat ruang kerja project">
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-40 rounded" />
          <Skeleton className="h-7 w-64 rounded-lg" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-xl" />
          <Skeleton className="h-9 w-36 rounded-xl" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
        <div className="lg:col-span-7 xl:col-span-8 threads-container p-5 space-y-4">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <div className="space-y-2 pt-2 border-t border-border/50">
            <Skeleton className="h-4 w-32 rounded" />
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>

        <div className="lg:col-span-5 xl:col-span-4 threads-container flex flex-col justify-between p-4 min-h-96">
          <div className="flex items-center justify-between pb-3 border-b border-border/50">
            <Skeleton className="h-4 w-44 rounded" />
            <Skeleton className="h-4 w-16 rounded-full" />
          </div>
          <div className="flex-1 py-6 space-y-5 max-w-3xl mx-auto w-full">
            <div className="flex items-start gap-3">
              <Skeleton className="h-7 w-7 rounded-full shrink-0" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-3 w-28 rounded" />
                <Skeleton className="h-14 w-3/4 rounded-2xl" />
              </div>
            </div>
            <div className="flex justify-end">
              <Skeleton className="h-11 w-2/3 rounded-2xl" />
            </div>
            <div className="flex items-start gap-3">
              <Skeleton className="h-7 w-7 rounded-full shrink-0" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-3 w-32 rounded" />
                <Skeleton className="h-20 w-4/5 rounded-2xl" />
              </div>
            </div>
          </div>
          <div className="max-w-3xl mx-auto w-full">
            <Skeleton className="h-14 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SchedulePageSkeleton() {
  return (
    <div className="w-full max-w-7xl mx-auto py-3 space-y-4" aria-busy="true" aria-label="Memuat timeline">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-36 rounded-lg" />
          <Skeleton className="h-3.5 w-60 rounded" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-48 rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      </div>

      <div className="threads-container overflow-hidden">
        <div className="p-3 border-b border-border flex items-center justify-between gap-3">
          <Skeleton className="h-8 w-52 rounded-lg" />
          <Skeleton className="h-8 w-36 rounded-lg" />
        </div>
        <div className="divide-y divide-border/40">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="grid grid-cols-12 gap-3 p-3.5 items-center">
              <div className="col-span-4 space-y-1.5">
                <Skeleton className="h-4 w-40 rounded" />
                <Skeleton className="h-3 w-24 rounded" />
              </div>
              <div className="col-span-8">
                <Skeleton className="h-7 w-3/4 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AssetsPageSkeleton() {
  return (
    <div className="w-full max-w-7xl mx-auto py-3" aria-busy="true" aria-label="Memuat asset">
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-32 rounded" />
            <Skeleton className="h-3 w-48 rounded" />
          </div>
          <Skeleton className="h-9 w-36 rounded-lg" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border border-b border-border">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="px-5 py-3.5 space-y-1.5">
              <Skeleton className="h-3 w-20 rounded" />
              <Skeleton className="h-6 w-24 rounded" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-border p-3.5 space-y-2">
            <Skeleton className="h-8 w-full rounded-lg" />
            <Skeleton className="h-8 w-full rounded-lg" />
            <Skeleton className="h-8 w-full rounded-lg" />
          </div>
          <div className="lg:col-span-9 p-4 space-y-2.5">
            {[0, 1, 2, 3, 4].map((r) => (
              <Skeleton key={r} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ClientsPageSkeleton() {
  return (
    <div className="w-full max-w-7xl mx-auto py-3" aria-busy="true" aria-label="Memuat daftar klien">
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border space-y-1.5">
          <Skeleton className="h-5 w-24 rounded" />
          <Skeleton className="h-3 w-36 rounded" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border border-b border-border">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="px-5 py-3.5 space-y-1.5">
              <Skeleton className="h-3 w-24 rounded" />
              <Skeleton className="h-6 w-14 rounded" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-border p-3.5 space-y-2">
            <Skeleton className="h-8 w-full rounded-lg" />
            <Skeleton className="h-8 w-full rounded-lg" />
            <Skeleton className="h-8 w-full rounded-lg" />
          </div>
          <div className="lg:col-span-9 p-4 space-y-2.5">
            {[0, 1, 2, 3, 4].map((r) => (
              <Skeleton key={r} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ClientDetailPageSkeleton() {
  return (
    <div className="w-full max-w-7xl mx-auto py-3 space-y-5" aria-busy="true" aria-label="Memuat detail klien">
      <div className="pb-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded-lg" />
          <div className="space-y-1.5">
            <Skeleton className="h-6 w-48 rounded" />
            <Skeleton className="h-3 w-32 rounded" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-36 rounded-lg" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 space-y-4">
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
        <div className="lg:col-span-4 space-y-4">
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function BillingPageSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Memuat billing">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Skeleton className="h-7 w-28 rounded-lg" />
        <Skeleton className="h-9 w-40 rounded-full" />
      </div>
      <Skeleton className="h-44 w-full rounded-2xl" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export function TeamPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat daftar tim">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-7 w-24 rounded-lg" />
        <Skeleton className="h-9 w-36 rounded-xl" />
      </div>
      <div className="threads-container divide-y divide-border/40 overflow-hidden">
        {[0, 1, 2].map((i) => (
          <div key={i} className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-full shrink-0" />
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-36 rounded" />
                <Skeleton className="h-3 w-48 rounded" />
              </div>
            </div>
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReleasesPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat daftar rilis">
      <div className="flex items-center gap-2.5">
        <Skeleton className="h-8 w-8 rounded-xl" />
        <Skeleton className="h-7 w-32 rounded-lg" />
      </div>
      <div className="threads-container divide-y divide-border/40 overflow-hidden">
        {[0, 1, 2].map((i) => (
          <div key={i} className="p-4 flex items-center justify-between gap-3">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-48 rounded" />
              <Skeleton className="h-3 w-64 rounded" />
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AccountPageSkeleton() {
  return (
    <div className="w-full max-w-2xl mx-auto space-y-4" aria-busy="true" aria-label="Memuat pengaturan">
      <Skeleton className="h-7 w-36 rounded-lg" />
      <div className="threads-container divide-y divide-border/40 overflow-hidden">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="p-5 flex items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <Skeleton className="h-4 w-40 rounded" />
              <Skeleton className="h-3 w-64 rounded" />
            </div>
            <Skeleton className="h-4 w-4 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function RequestFormPageSkeleton() {
  return (
    <div className="w-full max-w-3xl mx-auto space-y-5" aria-busy="true" aria-label="Memuat formulir project">
      <div className="space-y-2">
        <Skeleton className="h-4 w-32 rounded" />
        <Skeleton className="h-7 w-48 rounded-lg" />
      </div>
      <div className="threads-container p-6 space-y-4">
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-28 w-full rounded-lg" />
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function FeedbackPageSkeleton() {
  return (
    <div className="w-full max-w-lg mx-auto py-6 sm:py-10 space-y-6" aria-busy="true" aria-label="Memuat halaman masukan">
      <div className="space-y-2">
        <Skeleton className="h-7 w-40 rounded-lg" />
        <Skeleton className="h-3.5 w-72 rounded" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-9 w-24 rounded-xl" />
        <Skeleton className="h-9 w-28 rounded-xl" />
        <Skeleton className="h-9 w-36 rounded-xl" />
      </div>
      <Skeleton className="h-32 w-full rounded-xl" />
      <div className="flex justify-end">
        <Skeleton className="h-9 w-32 rounded-xl" />
      </div>
    </div>
  );
}

export function AdminFeedbackPageSkeleton() {
  return (
    <div className="w-full max-w-4xl mx-auto py-4 space-y-6" aria-busy="true" aria-label="Memuat masukan pengguna">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48 rounded-lg" />
        <Skeleton className="h-3.5 w-80 rounded" />
      </div>
      <div className="space-y-2.5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="threads-container p-4 space-y-2.5">
            <Skeleton className="h-4 w-56 rounded" />
            <Skeleton className="h-3.5 w-full rounded" />
            <Skeleton className="h-3.5 w-3/4 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function NotificationsPageSkeleton() {
  return (
    <div className="w-full max-w-4xl mx-auto py-4 space-y-5" aria-busy="true" aria-label="Memuat notifikasi">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-7 w-36 rounded-lg" />
          <Skeleton className="h-3.5 w-72 rounded" />
        </div>
        <Skeleton className="h-9 w-40 rounded-xl" />
      </div>
      <div className="space-y-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="threads-container p-4 flex items-start gap-3">
            <Skeleton className="h-9 w-9 rounded-xl shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-44 rounded" />
              <Skeleton className="h-3.5 w-3/4 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AppsPageSkeleton() {
  return (
    <div className="w-full max-w-4xl mx-auto py-4 space-y-5" aria-busy="true" aria-label="Memuat halaman aplikasi">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-7 w-36 rounded-lg" />
          <Skeleton className="h-3.5 w-72 rounded" />
        </div>
        <Skeleton className="h-9 w-32 rounded-xl" />
      </div>
      <div className="space-y-3">
        {[0, 1].map((i) => (
          <div key={i} className="threads-container p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-5 w-48 rounded" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminDevelopersPageSkeleton() {
  return (
    <div className="w-full max-w-7xl mx-auto py-3" aria-busy="true" aria-label="Memuat tim developer">
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-44 rounded" />
            <Skeleton className="h-3 w-72 rounded" />
          </div>
          <Skeleton className="h-9 w-36 rounded-lg" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border border-b border-border">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="px-5 py-3.5 space-y-1.5">
              <Skeleton className="h-3 w-24 rounded" />
              <Skeleton className="h-6 w-14 rounded" />
            </div>
          ))}
        </div>
        <div className="p-4 space-y-2.5">
          {[0, 1, 2].map((r) => (
            <Skeleton key={r} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminActivityLogsPageSkeleton() {
  return (
    <div className="w-full max-w-7xl mx-auto py-3" aria-busy="true" aria-label="Memuat log kontribusi developer">
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-52 rounded" />
            <Skeleton className="h-3 w-80 rounded" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-32 rounded-lg" />
            <Skeleton className="h-9 w-40 rounded-lg" />
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border border-b border-border">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="px-5 py-3.5 space-y-1.5">
              <Skeleton className="h-3 w-28 rounded" />
              <Skeleton className="h-6 w-14 rounded" />
            </div>
          ))}
        </div>
        <div className="p-5 space-y-2.5">
          {[0, 1, 2, 3].map((r) => (
            <Skeleton key={r} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
