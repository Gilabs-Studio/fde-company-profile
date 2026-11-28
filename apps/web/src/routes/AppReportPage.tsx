"use client";

import * as React from "react";
import { useParams, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { useRouter } from "@/i18n/routing";
import { useSession } from "@/app/session";
import {
  ClientAppReportView,
  useAppDetail,
  useClientAppTickets,
  type AppTicketKind,
  type ClientApp,
} from "@/features/maintenance";

function AppReportPageContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const appId = typeof params?.id === "string" ? params.id : "";

  const kindParam = searchParams.get("kind");
  const initialKind: AppTicketKind = kindParam === "improvement" ? "improvement" : "bug";

  const detailQuery = useAppDetail(appId, false, { enabled: !isStaff && Boolean(appId) });
  const ticketsApi = useClientAppTickets(appId, { enabled: !isStaff && Boolean(appId) });

  React.useEffect(() => {
    if (isStaff && appId) {
      router.replace(`/apps/${appId}`);
    }
  }, [appId, isStaff, router]);

  return (
    <AppShell isStaff={isStaff} staffOverviewMode={isStaff}>
      <ClientAppReportView
        app={detailQuery.app as ClientApp | null}
        initialKind={initialKind}
        isLoading={detailQuery.isLoading}
        isError={detailQuery.isError}
        onRetry={() => void detailQuery.refetch()}
        onUploadMedia={(file) => ticketsApi.uploadMedia(file, detailQuery.app?.name)}
        onSubmit={async (payload) => {
          await ticketsApi.createTicket(payload);
          router.push(`/apps/${appId}`);
        }}
        isSubmitting={ticketsApi.isCreating}
        errorMessage={ticketsApi.createError}
      />
    </AppShell>
  );
}

export function AppReportPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-xs text-muted-foreground">
          Memuat formulir...
        </div>
      }
    >
      <AppReportPageContent />
    </React.Suspense>
  );
}
