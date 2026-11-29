import * as React from "react";
import { ArrowRight, Compass, Layers } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { cn } from "@/shared/lib/cn";
import type { ConsultationQuota } from "../types/request.types";

export interface NewProjectChoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChooseConsult: () => void;
  onChooseSelfService: () => void;
  isFirstProject?: boolean;
  quota?: ConsultationQuota | null;
  isQuotaLoading?: boolean;
}

export function NewProjectChoiceModal({
  isOpen,
  onClose,
  onChooseConsult,
  onChooseSelfService,
  isFirstProject = false,
  quota,
  isQuotaLoading = false,
}: NewProjectChoiceModalProps) {
  const available = quota?.available ?? 1;
  const limit = quota?.limit ?? 1;
  const isQuotaFull = !isQuotaLoading && quota != null && available <= 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Mulai Project Baru"
      description="Pilih jalur yang paling nyaman untuk kebutuhan Anda."
    >
      <div className="space-y-3 pt-1">
        <div
          className={cn(
            "rounded-xl border p-4 space-y-3 transition-colors",
            isFirstProject
              ? "border-primary/50 bg-surface-raised"
              : "border-border bg-surface-raised"
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Compass className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-foreground">
                    Ceritakan masalahnya
                  </h2>
                  {isFirstProject && (
                    <span className="px-2 py-0.5 rounded-full bg-success-subtle text-success text-xs font-semibold">
                      Disarankan
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Isi formulir singkat bertahap (bisa disimpan draf) - tanpa perlu jadwal meeting. Tim menyusun brief untuk Anda setujui.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/50">
            <div className="text-xs text-muted-foreground tabular-nums">
              {isQuotaLoading ? (
                <span>Memuat kuota sesi...</span>
              ) : isQuotaFull ? (
                <span className="text-warning font-medium">
                  Kuota sesi bulan ini habis (0/{limit} tersisa) · termasuk kapasitas paket
                </span>
              ) : (
                <span>
                  Sisa {available}/{limit} sesi bulan ini · termasuk kapasitas paket
                </span>
              )}
            </div>

            <Button
              type="button"
              size="sm"
              variant="default"
              disabled={isQuotaFull}
              onClick={onChooseConsult}
              className="min-h-[44px] sm:min-h-9 shrink-0"
            >
              <span>Mulai Konsultasi</span>
              <ArrowRight className="h-3.5 w-3.5 ml-1" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="space-y-1 min-w-0">
              <h2 className="text-sm font-semibold text-foreground">
                Saya sudah tahu yang dibutuhkan
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Isi judul dan fitur, langsung masuk antrean.
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-1 border-t border-border/40">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onChooseSelfService}
              className="min-h-[44px] sm:min-h-9"
            >
              <span>Buat Mandiri</span>
              <ArrowRight className="h-3.5 w-3.5 ml-1" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
