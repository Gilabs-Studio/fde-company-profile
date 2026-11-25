import * as React from "react";
import { CreditCard } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateID, formatIDR } from "@/shared/lib/format";
import type { Subscription } from "../types/billing.types";

export interface SubscriptionCardProps {
  subscription?: Subscription | null;
  isLoading?: boolean;
  onUpgrade?: () => void;
}

export function SubscriptionCard({
  subscription,
  isLoading = false,
  onUpgrade,
}: SubscriptionCardProps) {
  if (isLoading) {
    return (
      <div className="threads-container p-6 space-y-3">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-5 w-1/3" />
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="threads-container p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-foreground">Belum ada paket langganan aktif</h2>
          <p className="text-xs text-muted-foreground">
            Hubungi tim GiLabs atau tinjau pilihan paket untuk mengaktifkan kapasitas engineering Anda.
          </p>
        </div>
        <Link
          href="/#harga"
          className="inline-flex items-center justify-center min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-accent transition-colors shrink-0 cursor-pointer"
        >
          Lihat Paket
        </Link>
      </div>
    );
  }

  const planName = subscription.plan?.name || "Paket Langganan";
  const slotCount = subscription.plan?.active_slots || 1;
  const priceIDR = subscription.plan?.price_idr;

  return (
    <div className="threads-container p-6 space-y-4 select-none">
      <div className="flex items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-foreground shrink-0">
            <CreditCard className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-foreground">{planName}</h2>
            <p className="text-xs text-muted-foreground">
              {slotCount} Slot Aktif
              {typeof priceIDR === "number" ? ` • ${formatIDR(priceIDR)} / bulan` : ""}
            </p>
          </div>
        </div>
        <StatusBadge status={subscription.status} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border/40 text-xs text-muted-foreground">
        <span>
          Periode: {formatDateID(subscription.current_period_start)} s/d{" "}
          {formatDateID(subscription.current_period_end)}
        </span>
        {onUpgrade && (
          <Button variant="outline" size="sm" onClick={onUpgrade}>
            Kelola Paket
          </Button>
        )}
      </div>
    </div>
  );
}
