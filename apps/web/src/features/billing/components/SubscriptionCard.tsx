import * as React from "react";
import { CreditCard, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import type { Subscription } from "../types/billing.types";

export interface SubscriptionCardProps {
  subscription?: Subscription | null;
  onUpgrade?: () => void;
}

export function SubscriptionCard({ subscription, onUpgrade }: SubscriptionCardProps) {
  const planName = subscription?.plan?.name || "Professional Plan";
  const slotCount = subscription?.plan?.active_slots || 1;
  const status = subscription?.status || "active";

  return (
    <div className="p-6 rounded-2xl bg-card space-y-4 select-none">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/20 text-primary">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">{planName}</h3>
            <p className="text-xs text-muted-foreground">{slotCount} Slot Aktif Pengerjaan</p>
          </div>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-border/40 text-xs text-muted-foreground">
        <span>Siklus Pembayaran Bulanan</span>
        {onUpgrade && (
          <Button variant="outline" size="sm" onClick={onUpgrade}>
            Kelola Paket
          </Button>
        )}
      </div>
    </div>
  );
}
