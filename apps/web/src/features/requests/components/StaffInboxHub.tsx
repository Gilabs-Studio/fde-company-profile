import * as React from "react";
import { Check, ChevronDown, Plus, Search, Trash2, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationBar } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import type {
  ChangeRequestItem,
  ConfirmEstimatePayload,
  ConsultationItem,
  RequestItem,
  RequestKind,
  RoadmapItem,
  SubmitBriefPayload,
} from "../types/request.types";
import type { StaffPendingRequestEntry } from "./StaffPendingRequestsList";

export type StaffInboxTab = "projects" | "consultations" | "changes";

export interface StaffInboxHubProps {
  pendingProjects: StaffPendingRequestEntry[];
  pendingProjectsTotal?: number;
  consultations: ConsultationItem[];
  changeRequests: ChangeRequestItem[];
  isLoading?: boolean;
  confirmingRequestId?: string | null;
  mutatingConsultationId?: string | null;
  reviewingChangeId?: string | null;
  errorMessage?: string | null;
  onConfirmEstimate: (
    requestId: string,
    payload: ConfirmEstimatePayload
  ) => Promise<unknown> | void;
  onScheduleConsultation: (id: string, note: string) => Promise<unknown> | void;
  onSubmitBrief: (id: string, payload: SubmitBriefPayload) => Promise<unknown> | void;
  onReviewChangeRequest: (
    crId: string,
    decision: "approved" | "rejected",
    note?: string
  ) => Promise<unknown> | void;
  onOpenWorkspace?: (request: RequestItem) => void;
}

const PER_PAGE = 5;

const CHANGE_ACTION_LABELS: Record<string, string> = {
  edit: "Edit",
  remove: "Hapus",
  cancel: "Batal",
};

const CONSULT_STATUS_LABELS: Record<string, string> = {
  requested: "Diminta",
  scheduled: "Dijadwalkan",
  brief_ready: "Brief Siap",
};

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function StaffInboxHub({
  pendingProjects,
  pendingProjectsTotal,
  consultations,
  changeRequests,
  isLoading = false,
  confirmingRequestId = null,
  mutatingConsultationId = null,
  reviewingChangeId = null,
  errorMessage,
  onConfirmEstimate,
  onScheduleConsultation,
  onSubmitBrief,
  onReviewChangeRequest,
  onOpenWorkspace,
}: StaffInboxHubProps) {
  const actionableConsultations = React.useMemo(
    () =>
      consultations.filter(
        (c) =>
          c.status === "requested" ||
          c.status === "scheduled" ||
          c.status === "brief_ready"
      ),
    [consultations]
  );

  const pendingChanges = React.useMemo(
    () => changeRequests.filter((cr) => cr.status === "pending"),
    [changeRequests]
  );

  const projectCount = pendingProjectsTotal ?? pendingProjects.length;
  const totalCount = projectCount + actionableConsultations.length + pendingChanges.length;

  const [activeTab, setActiveTab] = React.useState<StaffInboxTab>("projects");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedOrgId, setSelectedOrgId] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  // Auto-switch to non-empty tab on initial data load if current tab is empty
  const hasAutoSwitchedRef = React.useRef(false);
  React.useEffect(() => {
    if (hasAutoSwitchedRef.current) return;
    if (projectCount > 0) {
      hasAutoSwitchedRef.current = true;
      return;
    }
    if (actionableConsultations.length > 0) {
      setActiveTab("consultations");
      hasAutoSwitchedRef.current = true;
    } else if (pendingChanges.length > 0) {
      setActiveTab("changes");
      hasAutoSwitchedRef.current = true;
    }
  }, [actionableConsultations.length, pendingChanges.length, projectCount]);

  React.useEffect(() => {
    setPage(1);
    setExpandedId(null);
  }, [activeTab, searchQuery, selectedOrgId]);

  const clientOptions = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const p of pendingProjects) {
      if (p.request.org_id) map.set(p.request.org_id, p.clientName || "Klien");
    }
    for (const c of actionableConsultations) {
      if (c.org_id) map.set(c.org_id, c.org_name || "Klien");
    }
    for (const cr of pendingChanges) {
      if (cr.org_id) map.set(cr.org_id, cr.org_name || "Klien");
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [actionableConsultations, pendingChanges, pendingProjects]);

  const q = searchQuery.trim().toLowerCase();

  const filteredProjects = React.useMemo(
    () =>
      pendingProjects.filter((e) => {
        if (selectedOrgId !== "all" && e.request.org_id !== selectedOrgId) return false;
        if (!q) return true;
        return (
          e.request.title.toLowerCase().includes(q) ||
          e.clientName.toLowerCase().includes(q)
        );
      }),
    [pendingProjects, q, selectedOrgId]
  );

  const filteredConsults = React.useMemo(
    () =>
      actionableConsultations.filter((c) => {
        if (selectedOrgId !== "all" && c.org_id !== selectedOrgId) return false;
        if (!q) return true;
        return (
          c.business_problem.toLowerCase().includes(q) ||
          (c.brief_title || "").toLowerCase().includes(q) ||
          (c.org_name || "").toLowerCase().includes(q)
        );
      }),
    [actionableConsultations, q, selectedOrgId]
  );

  const filteredChanges = React.useMemo(
    () =>
      pendingChanges.filter((cr) => {
        if (selectedOrgId !== "all" && cr.org_id !== selectedOrgId) return false;
        if (!q) return true;
        return (
          cr.target_title_snapshot.toLowerCase().includes(q) ||
          (cr.proposed_title || "").toLowerCase().includes(q) ||
          (cr.request_title || "").toLowerCase().includes(q) ||
          (cr.org_name || "").toLowerCase().includes(q)
        );
      }),
    [pendingChanges, q, selectedOrgId]
  );

  if (!isLoading && totalCount === 0) {
    return null;
  }

  const currentTotal =
    activeTab === "projects"
      ? filteredProjects.length
      : activeTab === "consultations"
      ? filteredConsults.length
      : filteredChanges.length;

  const pageSlice = <T,>(arr: T[]) => arr.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <section className="space-y-3" aria-labelledby="staff-inbox-hub-heading">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <h2 id="staff-inbox-hub-heading" className="text-sm font-semibold text-foreground">
            Kotak Masuk
          </h2>
          <span className="px-2 py-0.5 rounded-full bg-warning-subtle text-warning text-xs font-semibold tabular-nums">
            {totalCount}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap" role="tablist" aria-label="Kategori Kotak Masuk">
          {(
            [
              { id: "projects", label: `Project (${projectCount})` },
              { id: "consultations", label: `Konsultasi (${actionableConsultations.length})` },
              { id: "changes", label: `Perubahan (${pendingChanges.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer min-h-[44px] sm:min-h-8",
                activeTab === tab.id
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari klien atau judul..."
            aria-label="Cari kotak masuk"
            className="pl-8 h-9 text-xs"
          />
        </div>

        {clientOptions.length > 1 && (
          <select
            value={selectedOrgId}
            onChange={(e) => setSelectedOrgId(e.target.value)}
            aria-label="Filter klien"
            className="native-select h-9 text-xs sm:w-48"
          >
            <option value="all">Semua Klien</option>
            {clientOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {errorMessage && (
        <p role="alert" className="text-xs text-destructive">
          {errorMessage}
        </p>
      )}

      {isLoading ? (
        <Skeleton className="h-20 w-full rounded-2xl" />
      ) : currentTotal === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
          Tidak ada item pada kategori ini.
        </div>
      ) : (
        <>
          <ul className="rounded-2xl border border-border bg-card divide-y divide-border/60 overflow-hidden">
            {activeTab === "projects" &&
              pageSlice(filteredProjects).map((entry) => (
                <ProjectInboxRow
                  key={entry.request.id}
                  entry={entry}
                  isExpanded={expandedId === entry.request.id}
                  isConfirming={confirmingRequestId === entry.request.id}
                  onToggle={() =>
                    setExpandedId((prev) => (prev === entry.request.id ? null : entry.request.id))
                  }
                  onConfirmEstimate={onConfirmEstimate}
                  onOpenWorkspace={onOpenWorkspace}
                />
              ))}

            {activeTab === "consultations" &&
              pageSlice(filteredConsults).map((item) => (
                <ConsultationInboxRow
                  key={item.id}
                  item={item}
                  isExpanded={expandedId === item.id}
                  isMutating={mutatingConsultationId === item.id}
                  onToggle={() => setExpandedId((prev) => (prev === item.id ? null : item.id))}
                  onSchedule={onScheduleConsultation}
                  onSubmitBrief={onSubmitBrief}
                />
              ))}

            {activeTab === "changes" &&
              pageSlice(filteredChanges).map((cr) => (
                <ChangeRequestInboxRow
                  key={cr.id}
                  cr={cr}
                  isExpanded={expandedId === cr.id}
                  isReviewing={reviewingChangeId === cr.id}
                  onToggle={() => setExpandedId((prev) => (prev === cr.id ? null : cr.id))}
                  onReview={onReviewChangeRequest}
                />
              ))}
          </ul>

          <PaginationBar
            page={page}
            perPage={PER_PAGE}
            total={currentTotal}
            onPageChange={setPage}
            ariaLabel="Halaman Kotak Masuk"
            itemLabel="item"
          />
        </>
      )}
    </section>
  );
}

function ProjectInboxRow({
  entry,
  isExpanded,
  isConfirming,
  onToggle,
  onConfirmEstimate,
  onOpenWorkspace,
}: {
  entry: StaffPendingRequestEntry;
  isExpanded: boolean;
  isConfirming: boolean;
  onToggle: () => void;
  onConfirmEstimate: (id: string, payload: ConfirmEstimatePayload) => Promise<unknown> | void;
  onOpenWorkspace?: (req: RequestItem) => void;
}) {
  const { request, clientName } = entry;
  const [startDate, setStartDate] = React.useState(() => request.target_start_date || todayISO());
  const [endDate, setEndDate] = React.useState(
    () => request.target_end_date || addDaysISO(todayISO(), 7)
  );
  const [devNote, setDevNote] = React.useState(request.developer_note || "");
  const [err, setErr] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate || endDate < startDate) {
      setErr("Rentang tanggal tidak valid.");
      return;
    }
    setErr(null);
    await onConfirmEstimate(request.id, {
      target_start_date: startDate,
      target_end_date: endDate,
      developer_note: devNote.trim(),
      roadmap_items: request.roadmap_items || [],
      auto_plan: true,
    });
  };

  return (
    <li>
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={onToggle}
        className="min-h-[44px] w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-muted/40 transition-colors cursor-pointer"
      >
        <div className="min-w-0 space-y-0.5">
          <div className="text-sm font-semibold text-foreground truncate">{request.title}</div>
          <div className="text-xs text-muted-foreground truncate">
            {clientName} · {(request.roadmap_items || []).length} fitur
          </div>
        </div>
        <ChevronDown
          className={cn("h-4 w-4 text-muted-foreground transition-transform shrink-0", isExpanded && "rotate-180")}
          aria-hidden="true"
        />
      </button>

      {isExpanded && (
        <form onSubmit={handleSubmit} className="px-4 pb-4 pt-3 space-y-3 bg-surface-raised/40 border-t border-border/50 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="text-muted-foreground flex-1 min-w-48">{request.description}</p>
            <Link
              href={`/workspace?request=${request.id}`}
              onClick={() => onOpenWorkspace?.(request)}
              className="font-medium text-link hover:underline shrink-0 cursor-pointer"
            >
              Workspace
            </Link>
          </div>
          {err && <p role="alert" className="text-destructive">{err}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Input
              aria-label="Tanggal mulai"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              aria-label="Target selesai"
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
            <Input
              aria-label="Catatan scope"
              placeholder="Catatan scope..."
              value={devNote}
              onChange={(e) => setDevNote(e.target.value)}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" size="sm" isLoading={isConfirming} className="min-h-[44px] sm:min-h-8">
              Setujui
            </Button>
          </div>
        </form>
      )}
    </li>
  );
}

function ConsultationInboxRow({
  item,
  isExpanded,
  isMutating,
  onToggle,
  onSchedule,
  onSubmitBrief,
}: {
  item: ConsultationItem;
  isExpanded: boolean;
  isMutating: boolean;
  onToggle: () => void;
  onSchedule: (id: string, note: string) => Promise<unknown> | void;
  onSubmitBrief: (id: string, payload: SubmitBriefPayload) => Promise<unknown> | void;
}) {
  const [schedNote, setSchedNote] = React.useState(item.scheduled_note || "");
  const [briefTitle, setBriefTitle] = React.useState(item.brief_title || "");
  const [briefSummary, setBriefSummary] = React.useState(item.brief_summary || "");
  const [openDecisions, setOpenDecisions] = React.useState(item.open_decisions || "");
  const [acceptance, setAcceptance] = React.useState(item.acceptance_criteria || "");
  const [est, setEst] = React.useState(item.preliminary_estimate || "");
  const [proposedItems, setProposedItems] = React.useState<RoadmapItem[]>(() =>
    item.proposed_roadmap && item.proposed_roadmap.length > 0
      ? item.proposed_roadmap
      : [{ id: `p-${Date.now()}`, title: "", kind: "feature", priority_order: 1, done: false }]
  );
  const [err, setErr] = React.useState<string | null>(null);

  const handleSaveBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    if (briefTitle.trim().length < 3 || briefSummary.trim().length < 10 || est.trim().length < 2) {
      setErr("Isi judul brief (min 3), ringkasan (min 10), dan perkiraan awal.");
      return;
    }
    setErr(null);
    const cleaned = proposedItems
      .filter((it) => it.title.trim().length >= 2)
      .map((it, idx) => ({ ...it, priority_order: idx + 1, done: false }));
    await onSubmitBrief(item.id, {
      brief_title: briefTitle.trim(),
      brief_summary: briefSummary.trim(),
      open_decisions: openDecisions.trim(),
      acceptance_criteria: acceptance.trim(),
      preliminary_estimate: est.trim(),
      proposed_roadmap: cleaned,
    });
  };

  return (
    <li>
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={onToggle}
        className="min-h-[44px] w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-muted/40 transition-colors cursor-pointer"
      >
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded-full bg-info-subtle text-info text-xs font-semibold">
              {item.client_revision_note ? "Revisi Brief" : CONSULT_STATUS_LABELS[item.status] || item.status}
            </span>
            <span className="text-sm font-semibold text-foreground truncate">
              {item.brief_title || item.business_problem}
            </span>
          </div>
          <div className="text-xs text-muted-foreground truncate">
            {item.org_name || "Klien"} · {item.preferred_mode === "call" ? "Bicara" : "Tertulis"}
            {item.preferred_time_note ? ` · ${item.preferred_time_note}` : ""}
          </div>
        </div>
        <ChevronDown
          className={cn("h-4 w-4 text-muted-foreground transition-transform shrink-0", isExpanded && "rotate-180")}
          aria-hidden="true"
        />
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 pt-3 space-y-3 bg-surface-raised/40 border-t border-border/50 text-xs">
          <div className="rounded-xl border border-border/60 bg-surface p-3 space-y-1.5">
            <div>
              <span className="font-semibold text-foreground">Masalah: </span>
              <span className="text-muted-foreground">{item.business_problem}</span>
            </div>
            <div>
              <span className="font-semibold text-foreground">Target Hasil: </span>
              <span className="text-muted-foreground">{item.desired_outcome}</span>
            </div>
            {item.client_revision_note && (
              <div className="text-warning font-medium">
                Revisi klien: {item.client_revision_note}
              </div>
            )}
          </div>

          {item.status !== "brief_ready" && (
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                aria-label="Catatan jadwal konsultasi"
                placeholder="Jadwal / link meeting / catatan awal..."
                value={schedNote}
                onChange={(e) => setSchedNote(e.target.value)}
                className="flex-1"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                isLoading={isMutating}
                onClick={() => void onSchedule(item.id, schedNote)}
                className="min-h-[44px] sm:min-h-8 shrink-0"
              >
                Jadwalkan
              </Button>
            </div>
          )}

          <form onSubmit={handleSaveBrief} className="space-y-2.5 pt-2 border-t border-border/40">
            <div className="font-semibold text-foreground">Susun Brief Resmi</div>
            {err && <p role="alert" className="text-destructive">{err}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input
                aria-label="Judul project brief"
                placeholder="Judul project..."
                value={briefTitle}
                onChange={(e) => setBriefTitle(e.target.value)}
              />
              <Input
                aria-label="Perkiraan awal"
                placeholder="Perkiraan awal (mis. 3 minggu)"
                value={est}
                onChange={(e) => setEst(e.target.value)}
              />
            </div>
            <textarea
              rows={2}
              aria-label="Ringkasan brief"
              placeholder="Ringkasan masalah & solusi..."
              value={briefSummary}
              onChange={(e) => setBriefSummary(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground resize-y"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input
                aria-label="Keputusan terbuka"
                placeholder="Keputusan yang perlu disepakati..."
                value={openDecisions}
                onChange={(e) => setOpenDecisions(e.target.value)}
              />
              <Input
                aria-label="Kriteria penerimaan"
                placeholder="Kriteria selesai..."
                value={acceptance}
                onChange={(e) => setAcceptance(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">Pemecahan Fitur</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setProposedItems((prev) => [
                      ...prev,
                      {
                        id: `p-${Date.now()}-${prev.length}`,
                        title: "",
                        kind: "feature",
                        priority_order: prev.length + 1,
                        done: false,
                      },
                    ])
                  }
                  className="min-h-8"
                >
                  <Plus className="h-3 w-3 mr-1" aria-hidden="true" />
                  <span>Fitur</span>
                </Button>
              </div>
              {proposedItems.map((pItem, idx) => (
                <div key={pItem.id || idx} className="flex items-center gap-1.5">
                  <Input
                    aria-label={`Fitur usulan ${idx + 1}`}
                    placeholder={`Fitur ${idx + 1}...`}
                    value={pItem.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setProposedItems((prev) =>
                        prev.map((m, i) => (i === idx ? { ...m, title: val } : m))
                      );
                    }}
                    className="flex-1"
                  />
                  <select
                    aria-label={`Jenis fitur ${idx + 1}`}
                    value={pItem.kind || "feature"}
                    onChange={(e) => {
                      const val = e.target.value as RequestKind;
                      setProposedItems((prev) =>
                        prev.map((m, i) => (i === idx ? { ...m, kind: val } : m))
                      );
                    }}
                    className="native-select h-9 text-xs"
                  >
                    <option value="feature">Fitur</option>
                    <option value="integration">Integrasi</option>
                    <option value="improvement">Peningkatan</option>
                    <option value="bug">Perbaikan</option>
                  </select>
                  <button
                    type="button"
                    aria-label={`Hapus fitur ${idx + 1}`}
                    onClick={() =>
                      setProposedItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="h-9 w-9 flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="sm" isLoading={isMutating} className="min-h-[44px] sm:min-h-8">
                Kirim Brief
              </Button>
            </div>
          </form>
        </div>
      )}
    </li>
  );
}

function ChangeRequestInboxRow({
  cr,
  isExpanded,
  isReviewing,
  onToggle,
  onReview,
}: {
  cr: ChangeRequestItem;
  isExpanded: boolean;
  isReviewing: boolean;
  onToggle: () => void;
  onReview: (crId: string, decision: "approved" | "rejected", note?: string) => Promise<unknown> | void;
}) {
  const [replyNote, setReplyNote] = React.useState("");

  return (
    <li>
      <div className="min-h-[44px] px-4 py-3 flex items-center justify-between gap-2.5">
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={onToggle}
          className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
        >
          <ChevronDown
            className={cn("h-4 w-4 text-muted-foreground transition-transform shrink-0", isExpanded && "rotate-180")}
            aria-hidden="true"
          />
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded-full bg-warning-subtle text-warning text-xs font-semibold">
                {CHANGE_ACTION_LABELS[cr.action] || cr.action}{" "}
                {cr.target_type === "feature" ? "Fitur" : "Project"}
              </span>
              <span className="text-sm font-semibold text-foreground truncate">
                {cr.target_title_snapshot}
              </span>
            </div>
            <div className="text-xs text-muted-foreground truncate">
              {cr.org_name || "Klien"} · {cr.request_title || "Project"}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={isReviewing}
            onClick={() => void onReview(cr.id, "rejected", replyNote)}
            aria-label={`Tolak perubahan ${cr.target_title_snapshot}`}
            title="Tolak"
            className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive hover:bg-danger-subtle transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={isReviewing}
            onClick={() => void onReview(cr.id, "approved", replyNote)}
            aria-label={`Terima perubahan ${cr.target_title_snapshot}`}
            title="Terima"
            className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground hover:bg-primary-hover transition-colors cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="px-4 pb-4 pt-3 space-y-2.5 bg-surface-raised/40 border-t border-border/50 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="rounded-xl border border-border/60 bg-surface p-2.5 space-y-1">
              <div className="font-semibold text-muted-foreground">Sebelum</div>
              <div className="font-medium text-foreground">{cr.target_title_snapshot}</div>
              {cr.current_description_snapshot && (
                <p className="text-muted-foreground">{cr.current_description_snapshot}</p>
              )}
            </div>
            <div className="rounded-xl border border-primary/30 bg-surface p-2.5 space-y-1">
              <div className="font-semibold text-primary">Usulan</div>
              <div className="font-medium text-foreground">
                {cr.action === "edit"
                  ? cr.proposed_title || cr.target_title_snapshot
                  : cr.action === "remove"
                  ? "Hapus fitur dari antrean"
                  : "Batalkan project"}
              </div>
              {cr.proposed_description && (
                <p className="text-muted-foreground">{cr.proposed_description}</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-surface px-3 py-2">
            <span className="font-semibold text-foreground">Alasan klien: </span>
            <span className="text-muted-foreground">{cr.reason}</span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <Input
              aria-label="Catatan balasan staf"
              placeholder="Catatan balasan untuk klien (opsional)..."
              value={replyNote}
              onChange={(e) => setReplyNote(e.target.value)}
              className="flex-1"
            />
            <div className="flex items-center justify-end gap-1.5 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isReviewing}
                onClick={() => void onReview(cr.id, "rejected", replyNote)}
                className="min-h-[44px] sm:min-h-8"
              >
                Tolak
              </Button>
              <Button
                type="button"
                size="sm"
                isLoading={isReviewing}
                onClick={() => void onReview(cr.id, "approved", replyNote)}
                className="min-h-[44px] sm:min-h-8"
              >
                Terima
              </Button>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}
