"use client";

import * as React from "react";
import { Plus, CheckSquare, PackageCheck, ArrowRight } from "lucide-react";
import { Link, useRouter } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { AppShell } from "@/components/layout/AppShell";
import { useRequests, useCreateRequest, CapacityMeter, CreateRequestModal, type RequestItem, type RequestKind, type RequestPriority } from "@/features/requests";
import { useReleases, type Release } from "@/features/releases";

export function HomePage() {
  const router = useRouter();
  const { requests, isLoading: isReqLoading } = useRequests();
  const { createRequest, isCreating } = useCreateRequest();
  const { releases, isLoading: isRelLoading } = useReleases();
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  const activeRequests = (requests || []).filter((r: RequestItem) => r.status === "active" || r.status === "in_review");
  const recentReleases = (releases || []).slice(0, 3);

  const handleCreate = async (values: { title: string; kind: string; priority: string; description: string }) => {
    await createRequest({
      title: values.title,
      kind: values.kind as RequestKind,
      priority: values.priority as RequestPriority,
      description: values.description,
      acceptance_criteria: values.description || "-",
    });
    setIsModalOpen(false);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-foreground tracking-tight">Dashboard</h1>
            <p className="text-xs text-muted-foreground">Ringkasan pengerjaan engineering aktif</p>
          </div>

          <Button variant="default" size="sm" onClick={() => setIsModalOpen(true)}>
            <Plus className="h-4 w-4 mr-1.5" />
            Buat Request
          </Button>
        </div>

        <CapacityMeter
          used={activeRequests.length}
          total={1}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-primary" />
                <h3 className="text-xs font-bold text-foreground">Sedang Dikerjakan</h3>
              </div>
              <Link
                href="/requests"
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
              >
                <span>Lihat Semua</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {isReqLoading ? (
              <div className="p-6 rounded-xl bg-card text-center text-xs text-muted-foreground animate-pulse">
                Memuat antrean...
              </div>
            ) : activeRequests.length === 0 ? (
              <div className="p-6 rounded-xl bg-card text-center text-xs text-muted-foreground">
                Tidak ada request aktif saat ini.
              </div>
            ) : (
              <div className="space-y-2">
                {activeRequests.map((req: RequestItem) => (
                  <div
                    key={req.id}
                    onClick={() => router.push("/requests")}
                    className="p-3.5 rounded-xl bg-card hover:bg-secondary/60 flex items-center justify-between transition-colors cursor-pointer select-none"
                  >
                    <div className="min-w-0 pr-3">
                      <h4 className="text-xs font-semibold text-foreground truncate">{req.title}</h4>
                      <span className="text-xs text-muted-foreground capitalize">
                        #{req.request_number} • {req.kind}
                      </span>
                    </div>
                    <StatusBadge status={req.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PackageCheck className="h-4 w-4 text-primary" />
                <h3 className="text-xs font-bold text-foreground">Pengiriman Terbaru</h3>
              </div>
              <Link
                href="/releases"
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
              >
                <span>Lihat Semua</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {isRelLoading ? (
              <div className="p-6 rounded-xl bg-card text-center text-xs text-muted-foreground animate-pulse">
                Memuat rilis...
              </div>
            ) : recentReleases.length === 0 ? (
              <div className="p-6 rounded-xl bg-card text-center text-xs text-muted-foreground">
                Belum ada rilis baru yang dikirimkan.
              </div>
            ) : (
              <div className="space-y-2">
                {recentReleases.map((rel: Release) => (
                  <div
                    key={rel.id}
                    onClick={() => router.push(`/releases/${rel.id}`)}
                    className="p-3.5 rounded-xl bg-card hover:bg-secondary/60 flex items-center justify-between transition-colors cursor-pointer select-none"
                  >
                    <div className="min-w-0 pr-3">
                      <h4 className="text-xs font-semibold text-foreground truncate">{rel.title}</h4>
                      <span className="text-xs text-muted-foreground">
                        {rel.period_start} – {rel.period_end}
                      </span>
                    </div>
                    <StatusBadge status="active" label="Terkirim" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <CreateRequestModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreate}
        isLoading={isCreating}
      />
    </AppShell>
  );
}
