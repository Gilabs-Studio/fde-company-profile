import * as React from "react";
import { Lock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/shared/lib/cn";
import type { NotificationPreference } from "../types/account.types";

export interface NotificationSettingsProps {
  preferences: NotificationPreference[];
  isLoading: boolean;
  isError: boolean;
  isUpdating: boolean;
  onRetry: () => void;
  onToggle: (key: string, enabled: boolean) => void;
}

const PREF_LABELS: Record<string, { label: string; description: string }> = {
  feedback_received: {
    label: "Masukan & Keluhan Pengguna",
    description: "Notifikasi email saat klien atau tim mengirim masukan atau keluhan portal.",
  },
  request_status: {
    label: "Project, Konsultasi & Perubahan",
    description: "Email saat ada project baru, pembaruan jadwal/fitur, brief konsultasi, atau change request.",
  },
  workspace_chat: {
    label: "Diskusi & Berkas Workspace",
    description: "Email saat ada pesan diskusi baru belum terbaca atau berkas project diunggah.",
  },
  invoice_created: {
    label: "Tagihan Baru",
    description: "Pemberitahuan saat invoice bulanan diterbitkan.",
  },
  payment_reviewed: {
    label: "Konfirmasi Pembayaran",
    description: "Status verifikasi bukti bayar atau pembayaran otomatis.",
  },
  auth_invite: {
    label: "Undangan Tim",
    description: "Email keamanan untuk tautan undangan anggota baru.",
  },
  password_reset: {
    label: "Pengaturan Ulang Kata Sandi",
    description: "Email keamanan untuk permintaan reset kata sandi.",
  },
};

export function NotificationSettings({
  preferences,
  isLoading,
  isError,
  isUpdating,
  onRetry,
  onToggle,
}: NotificationSettingsProps) {
  if (isLoading) {
    return (
      <div className="p-6 space-y-3">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-xs text-destructive">Gagal memuat preferensi notifikasi.</p>
        <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
          Coba Lagi
        </Button>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border/40">
      {preferences.map((pref) => {
        const meta = PREF_LABELS[pref.key];
        const isLocked =
          Boolean(pref.locked || pref.is_security) ||
          pref.key === "auth_invite" ||
          pref.key === "password_reset";

        return (
          <div key={pref.key} className="px-6 py-4 flex items-center justify-between gap-4">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <span>{meta?.label || pref.label || pref.key}</span>
                {isLocked && (
                  <span className="inline-flex items-center gap-1 text-xs font-normal text-muted-foreground">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Wajib
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {meta?.description || pref.description || "Notifikasi email portal."}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={pref.enabled}
              aria-label={meta?.label || pref.key}
              disabled={isLocked || isUpdating}
              onClick={() => onToggle(pref.key, !pref.enabled)}
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors border border-border",
                pref.enabled ? "bg-primary" : "bg-secondary",
                isLocked ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
              )}
            >
              <span
                className={cn(
                  "inline-block h-4 w-4 rounded-full transition-transform",
                  pref.enabled
                    ? "translate-x-6 bg-primary-foreground"
                    : "translate-x-1 bg-muted-foreground"
                )}
              />
            </button>
          </div>
        );
      })}
    </div>
  );
}
