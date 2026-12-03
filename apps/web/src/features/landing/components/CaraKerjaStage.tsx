"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarRange,
  CheckCircle2,
  FileArchive,
  FileText,
  FolderArchive,
  GripVertical,
  LayoutGrid,
  MessageSquare,
  Plus,
  Server,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { cn } from "@/shared/lib/cn";
import type { CaraKerjaSimulationState } from "../types/landing.types";

export interface CaraKerjaStageProps {
  simulation: CaraKerjaSimulationState;
}

const STEP_TITLES: Record<string, string> = {
  form: "Isi formulir project",
  queue: "Tinjau estimasi dan atur prioritas",
  workspace: "Pantau progres di Workspace",
  delivery: "Terima kode dan rilis ke server Anda",
};

const STYLE_OPTIONS: ReadonlyArray<{ id: string; label: string }> = [
  { id: "normal", label: "Normal" },
  { id: "clean", label: "Clean" },
  { id: "modern", label: "Modern" },
];

const WORKSPACE_FEATURES: ReadonlyArray<{
  id: string;
  title: string;
  range: string;
  barClass: string;
}> = [
  { id: "auth", title: "Autentikasi Kasir", range: "H1-04", barClass: "col-start-1 col-span-3" },
  { id: "stock", title: "Sinkronisasi Stok", range: "H5-09", barClass: "col-start-3 col-span-3" },
  { id: "report", title: "Laporan Laba Rugi", range: "H10-12", barClass: "col-start-5 col-span-3" },
];

const GANTT_DAYS = ["01", "03", "05", "07", "09", "11", "12"] as const;

interface NavEntry {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ENTRIES: ReadonlyArray<NavEntry> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { id: "schedule", label: "Timeline", icon: CalendarRange },
  { id: "assets", label: "Asset", icon: FolderArchive },
  { id: "apps", label: "Aplikasi", icon: Server },
];

function pillClass(kind: "primary" | "secondary" | "done") {
  if (kind === "primary") {
    return "bg-primary text-primary-foreground";
  }
  if (kind === "done") {
    return "bg-success-subtle text-success";
  }
  return "bg-secondary text-foreground";
}

/**
 * Read-only miniature of the real GiLabs portal (sidebar + active view) that replays the four
 * client steps. Nothing inside is clickable; a measured cursor presses each target before the UI reacts.
 */
export function CaraKerjaStage({ simulation }: CaraKerjaStageProps) {
  const {
    stageRef,
    activeStep,
    reducedMotion,
    cursorClicking,
    pressedTargetId,
    typedDescription,
    isTyping,
    extraFeatureAdded,
    previewStyle,
    formSubmitted,
    fdeConfirmed,
    priorityPromoted,
    slotActive,
    workspaceTab,
    completedFeaturesCount,
    releaseApproved,
    deliveryTab,
    zipDownloaded,
    appLiveHealthy,
  } = simulation;

  const sim = (id: string) => ({
    "data-sim-target": id,
    "data-sim-pressed": pressedTargetId === id ? "true" : "false",
  });

  const activeNavId =
    activeStep === "delivery"
      ? deliveryTab === "assets"
        ? "assets"
        : "apps"
      : activeStep === "workspace"
        ? "schedule"
        : "dashboard";

  const formFeatures = extraFeatureAdded
    ? ["Autentikasi Kasir", "Sinkronisasi Stok", "Laporan Laba Rugi"]
    : ["Autentikasi Kasir", "Sinkronisasi Stok"];

  const queueRows = priorityPromoted
    ? ["REQ-104", "REQ-101", "REQ-098"]
    : ["REQ-101", "REQ-104", "REQ-098"];

  const queueMeta: Record<
    string,
    { title: string; days: string; status: string; isTarget: boolean }
  > = {
    "REQ-101": {
      title: "Portal Rekrutmen Internal",
      days: "7 hari kerja",
      status: "active",
      isTarget: false,
    },
    "REQ-104": {
      title: "Sistem Kasir & Inventori Cabang",
      days: "12 hari kerja",
      status: slotActive ? "active" : fdeConfirmed ? "planned" : "inbox",
      isTarget: true,
    },
    "REQ-098": {
      title: "Otomasi Laporan Penjualan",
      days: "5 hari kerja",
      status: "planned",
      isTarget: false,
    },
  };

  const slotsUsed = slotActive ? 2 : 1;

  return (
    <div className="ck-canvas-wrap">
      <p className="sr-only">
        Ilustrasi tampilan portal GiLabs: {STEP_TITLES[activeStep]}.
      </p>
      <div
        ref={stageRef}
        aria-hidden="true"
        data-paused={reducedMotion ? "true" : "false"}
        className="ck-canvas-card ck-dashboard-frame"
      >
        <div className="flex h-full">
          {/* Sidebar */}
          <aside className="hidden sm:flex w-40 shrink-0 flex-col justify-between border-r border-border bg-background px-3 py-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <span className="text-sm font-semibold tracking-tight text-foreground">GiLabs</span>
                <span
                  className={cn(
                    "h-6 w-6 rounded-lg flex items-center justify-center bg-secondary text-foreground transition-colors"
                  )}
                >
                  <Plus className="h-3.5 w-3.5" />
                </span>
              </div>
              <ul className="space-y-1">
                {NAV_ENTRIES.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.id === activeNavId;
                  return (
                    <li
                      key={item.id}
                      className={cn(
                        "flex items-center gap-2 h-8 rounded-lg px-2 text-xs font-medium transition-colors",
                        isActive
                          ? "bg-muted text-foreground font-semibold"
                          : "text-muted-foreground"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </li>
                  );
                })}
              </ul>
              <div className="space-y-1">
                <p className="px-2 text-xs text-muted-foreground">Project</p>
                <div
                  className={cn(
                    "flex items-center gap-2 h-8 rounded-lg px-2 text-xs transition-colors",
                    activeStep === "workspace"
                      ? "bg-muted text-foreground font-semibold"
                      : "text-muted-foreground"
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full shrink-0 bg-info" />
                  <span className="truncate">Sistem Kasir</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 px-1">
              <span className="h-6 w-6 rounded-full bg-secondary text-foreground text-xs font-semibold flex items-center justify-center">
                B
              </span>
              <span className="text-xs text-muted-foreground truncate">Budi Santoso</span>
            </div>
          </aside>

          {/* Main pane */}
          <div className="flex-1 min-w-0 bg-card px-4 py-4 sm:px-5 flex flex-col gap-3">
            {activeStep === "form" && (
              <>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-foreground">Project Baru</p>
                  <span className="text-xs text-muted-foreground">Prioritas: Normal</span>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-medium text-foreground">Nama Project</p>
                  <div className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-foreground truncate">
                    Sistem Kasir & Inventori Cabang
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-medium text-foreground">Deskripsi Project</p>
                  <div
                    {...sim("form-desc")}
                    className={cn(
                      "rounded-md border bg-surface px-3 py-2 text-xs leading-relaxed text-foreground h-16 overflow-hidden transition-colors",
                      isTyping ? "border-primary" : "border-border"
                    )}
                  >
                    {typedDescription ? (
                      <>
                        <span>{typedDescription}</span>
                        {isTyping && <span className="ck-typing-caret ml-0.5" />}
                      </>
                    ) : (
                      <span className="text-muted-foreground">
                        Ceritakan aplikasi apa yang ingin dibuat...
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-border bg-surface p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      Daftar Fitur ({formFeatures.length})
                    </span>
                    <span
                      {...sim("form-add-feature")}
                      className="ck-sim-press inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-xs font-medium text-foreground"
                    >
                      <Plus className="h-3 w-3" />
                      Tambah Fitur
                    </span>
                  </div>
                  <ol className="space-y-1">
                    {formFeatures.map((feat, idx) => (
                      <motion.li
                        key={feat}
                        initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28 }}
                        className="flex items-center justify-between gap-2 rounded-md border border-border bg-surface-raised px-2 py-1 text-xs"
                      >
                        <span className="flex items-center gap-1.5 min-w-0 text-foreground">
                          <GripVertical className="h-3 w-3 shrink-0 text-muted-foreground" />
                          <span className="truncate">
                            {idx + 1}. {feat}
                          </span>
                        </span>
                        <span className="text-muted-foreground shrink-0">Fitur Baru</span>
                      </motion.li>
                    ))}
                  </ol>
                </div>

                <div className="mt-auto flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {STYLE_OPTIONS.map((opt) => {
                      const selected = previewStyle === opt.id;
                      return (
                        <span
                          key={opt.id}
                          {...(opt.id === "modern" ? sim("form-style-modern") : {})}
                          className={cn(
                            "ck-sim-press rounded-md border px-2 py-1 text-xs font-medium transition-colors",
                            selected
                              ? "border-primary bg-primary/10 text-foreground"
                              : "border-border bg-surface text-muted-foreground"
                          )}
                        >
                          {opt.label}
                        </span>
                      );
                    })}
                  </div>
                  <span
                    {...sim("form-submit")}
                    className={cn(
                      "ck-sim-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                      formSubmitted ? pillClass("done") : pillClass("primary")
                    )}
                  >
                    {formSubmitted && <CheckCircle2 className="h-3.5 w-3.5" />}
                    {formSubmitted ? "Terkirim" : "Kirim Project"}
                  </span>
                </div>
              </>
            )}

            {activeStep === "queue" && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-border bg-surface p-2.5 space-y-1.5">
                    <p className="text-xs text-muted-foreground">Slot Pengerjaan</p>
                    <p className="text-sm font-semibold text-foreground tabular-nums">
                      {slotsUsed} / 2 slot
                    </p>
                    <div className="grid grid-cols-2 gap-1">
                      <span className="h-1.5 rounded-full bg-info" />
                      <span
                        className={cn(
                          "h-1.5 rounded-full transition-colors",
                          slotActive ? "bg-info" : "bg-secondary"
                        )}
                      />
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-surface p-2.5 space-y-1.5">
                    <p className="text-xs text-muted-foreground">Paket Langganan</p>
                    <p className="text-sm font-semibold text-foreground">Growth</p>
                    <StatusBadge status="done" label="Aktif" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-muted-foreground">Project (3)</p>
                  <ol className="divide-y divide-border/60 border-t border-b border-border/60">
                    {queueRows.map((code, idx) => {
                      const meta = queueMeta[code];
                      return (
                        <motion.li
                          key={code}
                          layout={reducedMotion ? false : "position"}
                          transition={{ type: "spring", stiffness: 320, damping: 32 }}
                          className="flex items-center justify-between gap-2 py-2"
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <GripVertical className="h-3.5 w-3.5 mt-0.5 shrink-0 text-muted-foreground" />
                            <span className="h-5 w-5 mt-0.5 rounded-full bg-secondary text-foreground text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                              {idx + 1}
                            </span>
                            <div className="min-w-0 space-y-1">
                              <span className="block text-xs font-semibold text-foreground truncate">
                                {meta.title}
                              </span>
                              <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge status={meta.status} />
                                <span
                                  className={cn(
                                    "inline-block rounded-full px-2 py-0.5 text-xs",
                                    meta.isTarget && !fdeConfirmed
                                      ? "bg-warning-subtle text-warning"
                                      : "bg-success-subtle text-success"
                                  )}
                                >
                                  {meta.isTarget && !fdeConfirmed
                                    ? "Menunggu perkiraan FDE"
                                    : meta.days}
                                </span>
                              </div>
                            </div>
                          </div>
                          {meta.isTarget && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                {...sim("queue-promote")}
                                className={cn(
                                  "ck-sim-press rounded-lg px-2 py-1 text-xs font-medium transition-colors",
                                  priorityPromoted ? pillClass("done") : pillClass("secondary")
                                )}
                              >
                                {priorityPromoted ? "Prioritas 1" : "Naikkan"}
                              </span>
                              <span
                                {...sim("queue-open")}
                                className="ck-sim-press inline-flex items-center gap-1 rounded-lg bg-secondary px-2 py-1 text-xs font-medium text-foreground"
                              >
                                Buka
                                <ArrowRight className="h-3 w-3" />
                              </span>
                            </div>
                          )}
                        </motion.li>
                      );
                    })}
                  </ol>
                </div>
              </>
            )}

            {activeStep === "workspace" && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-semibold text-foreground truncate">
                      REQ-104 · Sistem Kasir & Inventori
                    </p>
                    <StatusBadge status={releaseApproved ? "done" : "active"} />
                  </div>
                  <div className="flex items-center gap-0.5 rounded-lg bg-secondary p-0.5 shrink-0">
                    <span
                      className={cn(
                        "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                        workspaceTab === "list"
                          ? "bg-card text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      Daftar
                    </span>
                    <span
                      {...sim("ws-tab-gantt")}
                      className={cn(
                        "ck-sim-press rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                        workspaceTab === "gantt"
                          ? "bg-card text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      Gantt
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <div className="grid grid-cols-3 gap-1 flex-1">
                    {[1, 2, 3].map((n) => (
                      <span
                        key={n}
                        className={cn(
                          "h-1.5 rounded-full transition-colors",
                          n <= completedFeaturesCount ? "bg-success" : "bg-secondary"
                        )}
                      />
                    ))}
                  </div>
                  <span className="tabular-nums shrink-0">{completedFeaturesCount}/3 fitur selesai</span>
                </div>

                {workspaceTab === "list" ? (
                  <ol className="rounded-lg border border-border bg-surface divide-y divide-border/60">
                    {WORKSPACE_FEATURES.map((feat, idx) => {
                      const isDone = idx < completedFeaturesCount;
                      return (
                        <li
                          key={feat.id}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <CheckCircle2
                              className={cn(
                                "h-4 w-4 shrink-0 transition-colors",
                                isDone ? "text-success" : "text-muted-foreground"
                              )}
                            />
                            <span className="text-foreground truncate">
                              {idx + 1}. {feat.title}
                            </span>
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 font-medium shrink-0",
                              isDone ? pillClass("done") : "bg-info-subtle text-info"
                            )}
                          >
                            {isDone ? "Selesai" : "Dikerjakan"}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <div className="rounded-lg border border-border bg-surface p-2.5 space-y-2">
                    <div className="grid grid-cols-12 text-xs text-muted-foreground pb-1.5 border-b border-border/60">
                      <span className="col-span-5">Fitur</span>
                      <div className="col-span-7 grid grid-cols-7 text-center font-mono">
                        {GANTT_DAYS.map((day) => (
                          <span key={day}>{day}</span>
                        ))}
                      </div>
                    </div>
                    {WORKSPACE_FEATURES.map((feat, idx) => {
                      const isDone = idx < completedFeaturesCount;
                      return (
                        <div key={feat.id} className="grid grid-cols-12 items-center gap-2 text-xs">
                          <span className="col-span-5 truncate text-foreground">{feat.title}</span>
                          <div className="col-span-7 grid grid-cols-7 rounded-md bg-surface-sunken p-0.5">
                            <div
                              className={cn(
                                "h-5 rounded px-1.5 flex items-center justify-between gap-1 font-medium transition-colors",
                                feat.barClass,
                                isDone
                                  ? "bg-success text-primary-foreground"
                                  : "bg-accent-blue text-accent-blue-foreground"
                              )}
                            >
                              <span className="font-mono truncate">{feat.range}</span>
                              {isDone && <CheckCircle2 className="h-3 w-3 shrink-0" />}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="mt-auto rounded-lg border border-border bg-surface px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 min-w-0 text-muted-foreground">
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {completedFeaturesCount >= 2
                        ? "FDE: bukti uji stok dan laporan siap ditinjau."
                        : "FDE: modul kasir sedang diuji."}
                    </span>
                  </span>
                  <span
                    {...sim("ws-approve")}
                    className={cn(
                      "ck-sim-press rounded-lg px-2.5 py-1 font-medium shrink-0 transition-colors",
                      releaseApproved ? pillClass("done") : pillClass("primary")
                    )}
                  >
                    {releaseApproved ? "Disetujui" : "Setujui Rilis"}
                  </span>
                </div>
              </>
            )}

            {activeStep === "delivery" && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-foreground">
                      {deliveryTab === "assets" ? "Asset" : "Aplikasi"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {deliveryTab === "assets"
                        ? "Arsip source code dan panduan project Anda"
                        : "Status aplikasi di server milik perusahaan Anda"}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 rounded-lg bg-secondary p-0.5 shrink-0">
                    <span
                      className={cn(
                        "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                        deliveryTab === "assets"
                          ? "bg-card text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      Asset
                    </span>
                    <span
                      {...sim("deliv-tab-apps")}
                      className={cn(
                        "ck-sim-press rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                        deliveryTab === "apps"
                          ? "bg-card text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      Aplikasi
                    </span>
                  </div>
                </div>

                {deliveryTab === "assets" ? (
                  <div className="rounded-lg border border-border bg-surface divide-y divide-border/60">
                    <div className="flex items-center justify-between gap-2 px-3 py-3">
                      <span className="flex items-center gap-2.5 min-w-0">
                        <FileArchive className="h-5 w-5 shrink-0 text-info" />
                        <span className="min-w-0">
                          <span className="block text-xs font-medium text-foreground font-mono truncate">
                            kasir-inventori-v1.0.0.zip
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            Source code · 18,4 MB
                          </span>
                        </span>
                      </span>
                      <span
                        {...sim("deliv-download")}
                        className={cn(
                          "ck-sim-press rounded-lg px-2.5 py-1 text-xs font-medium shrink-0 transition-colors",
                          zipDownloaded ? pillClass("done") : pillClass("primary")
                        )}
                      >
                        {zipDownloaded ? "Terunduh" : "Unduh ZIP"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3 py-3">
                      <span className="flex items-center gap-2.5 min-w-0">
                        <FileText className="h-5 w-5 shrink-0 text-muted-foreground" />
                        <span className="min-w-0">
                          <span className="block text-xs font-medium text-foreground font-mono truncate">
                            skema-db-dan-panduan.pdf
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            Dokumentasi · 2,1 MB
                          </span>
                        </span>
                      </span>
                      <span className="text-xs text-muted-foreground shrink-0">Tersedia</span>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-border bg-surface p-3 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs font-semibold text-foreground truncate">
                          Sistem Kasir & Inventori Cabang
                        </p>
                        <p className="text-xs text-muted-foreground font-mono truncate">
                          kasir.nusantararetail.id · v1.0.0
                        </p>
                      </div>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium shrink-0 transition-colors",
                          appLiveHealthy ? "bg-success-subtle text-success" : "bg-info-subtle text-info"
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            appLiveHealthy ? "bg-success" : "bg-info"
                          )}
                        />
                        {appLiveHealthy ? "Sehat" : "Siap tayang"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs">
                      <span className="text-muted-foreground">Server: VPS perusahaan Anda</span>
                      <span
                        {...sim("deliv-verify")}
                        className={cn(
                          "ck-sim-press rounded-lg px-2.5 py-1 font-medium shrink-0 transition-colors",
                          appLiveHealthy ? pillClass("done") : pillClass("primary")
                        )}
                      >
                        {appLiveHealthy ? "Respons normal" : "Cek Kesehatan"}
                      </span>
                    </div>
                  </div>
                )}

                <p className="mt-auto text-xs text-muted-foreground">
                  Source code, repositori Git, dan database berjalan di server perusahaan Anda.
                </p>
              </>
            )}
          </div>
        </div>

        {/* Pointer arrow */}
        <div className="ck-pointer-layer" aria-hidden="true">
          <div className="ck-pointer-track">
            <div className="ck-pointer" data-clicking={cursorClicking ? "true" : "false"}>
              <span className="ck-pointer-ring" />
              <svg width="16" height="18" viewBox="0 0 18 20" fill="none" aria-hidden="true">
                <path
                  d="M2 1.5L15.5 10.2L8.8 11.4L5.6 17.8L2 1.5Z"
                  fill="currentColor"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
