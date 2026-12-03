import * as React from "react";
import { ArrowRight, Compass, Layers } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/shared/lib/cn";

export interface NewProjectChoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChooseConsult: () => void;
  onChooseSelfService: () => void;
  isFirstProject?: boolean;
}

interface ChoiceOption {
  id: string;
  title: string;
  description: string;
  actionLabel: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  highlighted?: boolean;
  badge?: string;
  onSelect: () => void;
}

export function NewProjectChoiceModal({
  isOpen,
  onClose,
  onChooseConsult,
  onChooseSelfService,
  isFirstProject = false,
}: NewProjectChoiceModalProps) {
  const options: ChoiceOption[] = [
    {
      id: "consult",
      title: "Ceritakan masalahnya",
      description:
        "Isi formulir singkat bertahap (bisa disimpan draf) tanpa perlu jadwal meeting. Tim akan menyusun brief untuk Anda setujui.",
      actionLabel: "Mulai Konsultasi",
      icon: Compass,
      highlighted: isFirstProject,
      badge: isFirstProject ? "Disarankan" : undefined,
      onSelect: onChooseConsult,
    },
    {
      id: "self-service",
      title: "Saya sudah tahu yang dibutuhkan",
      description:
        "Tulis judul project dan daftar fitur yang diinginkan agar langsung masuk ke antrean backlog.",
      actionLabel: "Buat Mandiri",
      icon: Layers,
      onSelect: onChooseSelfService,
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Mulai Project Baru"
      description="Pilih jalur yang paling sesuai untuk memulai project Anda."
    >
      <div className="space-y-3 pt-1">
        {options.map((option) => {
          const Icon = option.icon;
          return (
            <button
              key={option.id}
              type="button"
              onClick={option.onSelect}
              className={cn(
                "group w-full min-h-11 rounded-lg border p-4 text-left transition-colors cursor-pointer",
                "flex items-start justify-between gap-3.5",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover",
                option.highlighted
                  ? "border-primary/50 bg-surface-raised hover:border-primary hover:bg-surface-raised"
                  : "border-border bg-surface hover:border-border-strong hover:bg-surface-raised"
              )}
            >
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className={cn(
                    "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                    option.highlighted
                      ? "bg-primary/10 text-primary"
                      : "bg-secondary text-muted-foreground group-hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden={true} />
                </span>

                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {option.title}
                    </span>
                    {option.badge && (
                      <span className="px-2 py-0.5 rounded-lg bg-success-subtle text-success text-xs font-medium">
                        {option.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {option.description}
                  </p>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 pt-1 text-xs font-medium",
                      option.highlighted
                        ? "text-primary"
                        : "text-foreground/80 group-hover:text-foreground"
                    )}
                  >
                    <span>{option.actionLabel}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden={true}
                    />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
