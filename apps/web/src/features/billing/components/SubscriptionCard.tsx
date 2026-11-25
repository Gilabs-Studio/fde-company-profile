import * as React from "react";
import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import { formatDateID, formatIDR } from "@/shared/lib/format";
import type { Plan, PlanCode, Subscription } from "../types/billing.types";

export interface SubscriptionCardProps {
  subscription?: Subscription | null;
  plans?: Plan[];
  highlightedPlan?: string;
  isLoading?: boolean;
  onSubscribe?: (planCode: PlanCode) => void;
  isSubscribing?: boolean;
  subscribingPlanCode?: PlanCode | null;
}

const FALLBACK_PLANS: Array<{ code: PlanCode; name: string; price_idr: number; active_slots: number; description: string }> = [
  {
    code: "starter",
    name: "Starter",
    price_idr: 1700000,
    active_slots: 1,
    description: "1 task aktif, unlimited backlog",
  },
  {
    code: "growth",
    name: "Growth",
    price_idr: 7700000,
    active_slots: 2,
    description: "2 task aktif, API & integrasi",
  },
  {
    code: "scale",
    name: "Scale",
    price_idr: 17000000,
    active_slots: 4,
    description: "Engineering pod paralel",
  },
];

export function SubscriptionCard({
  subscription,
  plans = [],
  highlightedPlan,
  isLoading = false,
  onSubscribe,
  isSubscribing = false,
  subscribingPlanCode = null,
}: SubscriptionCardProps) {
  if (isLoading) {
    return (
      <div className="threads-container p-6 space-y-3">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-5 w-1/3" />
      </div>
    );
  }

  const catalog = plans.length > 0 ? plans : FALLBACK_PLANS;
  const needsPlanSelection = !subscription || subscription.status === "pending" || subscription.status === "cancelled";

  return (
    <div className="space-y-4">
      {subscription && (
        <div className="threads-container p-6 space-y-4 select-none">
          <div className="flex items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-foreground shrink-0">
                <CreditCard className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  {subscription.plan?.name || "Paket Langganan"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {subscription.plan?.active_slots || 1} Slot Aktif
                  {typeof subscription.plan?.price_idr === "number"
                    ? ` • ${formatIDR(subscription.plan.price_idr)} / bulan`
                    : ""}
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
          </div>
        </div>
      )}

      {needsPlanSelection && (
        <div className="threads-container p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-foreground">
              {subscription ? "Selesaikan Pembayaran Paket" : "Pilih Paket Langganan"}
            </h2>
            <p className="text-xs text-muted-foreground">
              Pilih paket untuk membuat tagihan dan melanjutkan pembayaran via Xendit.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {catalog.map((plan) => {
              const code = plan.code as PlanCode;
              const isHighlighted = highlightedPlan === code;
              const isBusy = isSubscribing && subscribingPlanCode === code;

              return (
                <div
                  key={code}
                  className={cn(
                    "rounded-2xl p-4 border flex flex-col justify-between gap-4 transition-colors",
                    isHighlighted
                      ? "bg-secondary/70 border-foreground/60"
                      : "bg-surface-raised border-border"
                  )}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-foreground">{plan.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {code === "scale" ? "Pod" : `${plan.active_slots} slot`}
                      </span>
                    </div>
                    <div className="text-lg font-bold font-mono text-foreground">
                      {formatIDR(plan.price_idr)}
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {plan.description}
                    </p>
                  </div>

                  {onSubscribe && (
                    <Button
                      type="button"
                      variant={isHighlighted ? "default" : "secondary"}
                      size="sm"
                      disabled={isSubscribing}
                      isLoading={isBusy}
                      onClick={() => onSubscribe(code)}
                      className="w-full min-h-[44px] sm:min-h-0"
                    >
                      Bayar via Xendit
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
