import * as React from "react";
import { ArrowRight, Check, CreditCard } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

export type BillingRequirementReason = "none" | "pending" | "paused" | "cancelled";

export interface BillingRequiredModalProps {
  isOpen: boolean;
  onClose: () => void;
  reason: BillingRequirementReason;
  onGoToBilling: () => void;
}

const MODAL_COPY: Record<
  BillingRequirementReason,
  { title: string; description: string; ctaLabel: string }
> = {
  none: {
    title: "Langganan Aktif Diperlukan",
    description:
      "Anda belum memiliki paket langganan aktif. Pilih dan aktifkan paket terlebih dahulu agar tim engineer GiLabs dapat mulai mengerjakan request Anda.",
    ctaLabel: "Lihat Paket Billing",
  },
  pending: {
    title: "Selesaikan Pembayaran Terlebih Dahulu",
    description:
      "Paket langganan Anda masih menunggu pembayaran. Selesaikan tagihan di halaman Billing untuk mengaktifkan slot pengerjaan dan membuat request.",
    ctaLabel: "Selesaikan Pembayaran",
  },
  paused: {
    title: "Langganan Anda Tidak Aktif",
    description:
      "Langganan organisasi saat ini sedang dijeda. Aktifkan kembali paket Anda di halaman Billing untuk melanjutkan pengiriman request.",
    ctaLabel: "Kelola Billing",
  },
  cancelled: {
    title: "Langganan Anda Tidak Aktif",
    description:
      "Langganan organisasi saat ini tidak aktif. Pilih paket baru di halaman Billing untuk melanjutkan pengiriman request.",
    ctaLabel: "Kelola Billing",
  },
};

const BENEFITS = [
  "Unlimited request backlog sesuai prioritas",
  "Slot pengerjaan aktif sesuai kapasitas paket",
  "100% kepemilikan source code milik perusahaan Anda",
];

export function BillingRequiredModal({
  isOpen,
  onClose,
  reason,
  onGoToBilling,
}: BillingRequiredModalProps) {
  const copy = MODAL_COPY[reason];

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="space-y-5">
        <div className="flex items-start gap-3.5 pr-8">
          <div className="h-11 w-11 rounded-2xl bg-secondary border border-border/60 flex items-center justify-center shrink-0">
            <CreditCard className="h-5 w-5 text-foreground" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-foreground tracking-tight">
              {copy.title}
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {copy.description}
            </p>
          </div>
        </div>

        <ul className="space-y-2.5 border-y border-border/40 py-4">
          {BENEFITS.map((benefit) => (
            <li
              key={benefit}
              className="flex items-center gap-2.5 text-xs text-muted-foreground"
            >
              <span className="h-4 w-4 rounded-full bg-foreground text-background inline-flex items-center justify-center shrink-0">
                <Check className="h-2.5 w-2.5" aria-hidden="true" />
              </span>
              <span>{benefit}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onClose}
            className="min-h-[44px] sm:min-h-0"
          >
            Nanti Saja
          </Button>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={onGoToBilling}
            className="rounded-full min-h-[44px] sm:min-h-0"
          >
            <span>{copy.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </Modal>
  );
}
