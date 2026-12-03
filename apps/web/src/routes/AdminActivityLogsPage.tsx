"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AdminActivityLogsPageSkeleton } from "@/components/layout/PageSkeletons";
import { useSession } from "@/app/session";
import {
  StaffActivityLogsView,
  staffActivityService,
  useStaffActivity,
  useStaffActivityUIStore,
} from "@/features/staff-activity";

const EXTERNAL_AI_HANDOFF_PROMPT = [
  "Analisis berkas CSV kontribusi developer GiLabs berikut untuk menyusun rekomendasi pembagian tugas* dan porsi kompensasi yang adil.",
  "Gunakan data faktual dari setiap baris:",
  "1. Bobot utama berdasarkan fitur yang selesai (kode_aksi = FEATURE_SHIPPED, APP_TICKET_RESOLVED, APP_UPDATE_LOGGED, DEPLOY_ACTIVATED) dengan menilai kompleksitas teknis dari kolom `konteks_deskripsi_kerja`, `catatan_hasil_developer`, `jenis_item`, dan `prioritas`.",
  "2. Kurangi atau sesuaikan kredit jika terdapat `FEATURE_REOPENED` pada fitur yang sama, dan perhitungkan kerja kolaboratif jika satu project dikerjakan beberapa developer.",
  "3. Berikan kredit terpisah yang proporsional untuk peran accept/estimasi/review (`REQUEST_ESTIMATE_CONFIRMED`, `REQUEST_ACCEPTED_PLANNED`, `REQUEST_SUBMITTED_REVIEW`, `CONSULTATION_BRIEF_SUBMITTED`, `CHANGE_REQUEST_APPROVED`).",
  "Keluarkan: (a) ringkasan skor & persentase kontribusi adil per developer, (b) daftar fitur penting yang diselesaikan tiap developer, dan (c) catatan ketidakseimbangan beban kerja bila ada.",
].join("\n");

function AdminActivityLogsPageContent() {
  const { user } = useSession();
  const isAdmin = user?.staff_role === "staff_admin";

  const {
    period,
    fromDate,
    toDate,
    actorId,
    category,
    searchQuery,
    page,
    setPeriod,
    setFromDate,
    setToDate,
    setActorId,
    setCategory,
    setSearchQuery,
    setPage,
    resetFilters,
  } = useStaffActivityUIStore();

  const perPage = 25;
  const queryParams = React.useMemo(
    () => ({
      period,
      from: period === "custom" ? fromDate || undefined : undefined,
      to: period === "custom" ? toDate || undefined : undefined,
      actor_id: actorId,
      category,
      q: searchQuery.trim() || undefined,
      page,
      per_page: perPage,
    }),
    [actorId, category, fromDate, page, period, searchQuery, toDate]
  );

  const activityQuery = useStaffActivity(queryParams, { enabled: isAdmin });
  const exportCsvUrl = React.useMemo(
    () => staffActivityService.buildExportCsvUrl(queryParams),
    [queryParams]
  );

  const [copiedPrompt, setCopiedPrompt] = React.useState(false);
  const [announcement, setAnnouncement] = React.useState("");
  const copyTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyAiPrompt = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(EXTERNAL_AI_HANDOFF_PROMPT);
      }
      setCopiedPrompt(true);
      setAnnouncement("Prompt analisis AI eksternal berhasil disalin ke papan klip.");
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedPrompt(false);
      }, 2500);
    } catch {
      setAnnouncement("Gagal menyalin prompt AI ke papan klip.");
    }
  };

  return (
    <AppShell isStaff staffOverviewMode>
      <StaffActivityLogsView
        periodInfo={activityQuery.period}
        summary={activityQuery.summary}
        developers={activityQuery.developers}
        staffOptions={activityQuery.staffOptions}
        items={activityQuery.items}
        total={activityQuery.meta?.total ?? activityQuery.items.length}
        page={page}
        perPage={perPage}
        period={period}
        fromDate={fromDate}
        toDate={toDate}
        actorId={actorId}
        category={category}
        searchQuery={searchQuery}
        exportCsvUrl={exportCsvUrl}
        isLoading={activityQuery.isLoading}
        isFetching={activityQuery.isFetching}
        isError={activityQuery.isError}
        announcement={announcement}
        copiedPrompt={copiedPrompt}
        onPeriodChange={setPeriod}
        onFromDateChange={setFromDate}
        onToDateChange={setToDate}
        onActorIdChange={setActorId}
        onCategoryChange={setCategory}
        onSearchQueryChange={setSearchQuery}
        onPageChange={setPage}
        onResetFilters={resetFilters}
        onRetry={() => void activityQuery.refetch()}
        onCopyAiPrompt={() => void handleCopyAiPrompt()}
      />
    </AppShell>
  );
}

export function AdminActivityLogsPage() {
  return (
    <React.Suspense
      fallback={
        <AppShell isStaff staffOverviewMode>
          <AdminActivityLogsPageSkeleton />
        </AppShell>
      }
    >
      <AdminActivityLogsPageContent />
    </React.Suspense>
  );
}
