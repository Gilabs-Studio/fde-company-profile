import * as React from "react";
import { Check } from "lucide-react";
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

const FALLBACK_PLANS: Array<{
  code: PlanCode;
  name: string;
  price_idr: number;
  active_slots: number;
  description: string;
}> = [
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

const PLAN_FEATURES: Record<PlanCode, string[]> = {
  starter: [
    "Unlimited request backlog",
    "1 task aktif dalam satu waktu",
    "Website, landing page & internal tools",
    "Estimasi 3–7 hari kerja per task",
    "100% kepemilikan source code",
    "Respons portal maks. 2 hari kerja",
  ],
  growth: [
    "Semua fitur Starter +",
    "Hingga 2 task aktif paralel",
    "Custom apps, CRM, inventory & integrasi API",
    "Dibantu deployment ke server / cloud klien",
    "Perawatan rutin & update dependensi",
    "Respons portal maks. 1 hari kerja",
  ],
  scale: [
    "Semua fitur Growth +",
    "Hingga 4 task aktif paralel",
    "Pengembangan modul ERP & multi-sistem",
    "Setup staging & produksi multi-environment",
    "Jalur komunikasi prioritas & review arsitektur",
    "Respons hari kerja yang sama",
  ],
};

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
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border/50 pt-2">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="flex flex-col py-6 md:py-2 md:px-8 first:md:pl-0 last:md:pr-0 space-y-5"
          >
            <div className="space-y-2">
              <Skeleton className="h-7 w-28" />
              <Skeleton className="h-5 w-36" />
            </div>
            <div className="border-t border-border/50" />
            <Skeleton className="h-4 w-44" />
            <div className="border-t border-border/50" />
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-full" />
            </div>
            <Skeleton className="h-10 w-full rounded-full mt-4" />
          </div>
        ))}
      </div>
    );
  }

  const catalog = plans.length > 0 ? plans : FALLBACK_PLANS;
  const hasActiveSubscription = subscription?.status === "active";

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border/50 pt-2">
      {catalog.map((plan) => {
        const code = plan.code as PlanCode;
        const features = PLAN_FEATURES[code] ?? [plan.description];
        const isCurrentPlan =
          Boolean(subscription) &&
          (subscription?.plan?.code === code ||
            ("id" in plan && subscription?.plan_id === plan.id));
        const isActiveCurrentPlan = isCurrentPlan && subscription?.status === "active";
        const isPendingCurrentPlan = isCurrentPlan && subscription?.status === "pending";
        const isHighlighted = highlightedPlan
          ? highlightedPlan === code
          : code === "growth";
        const isBusy = isSubscribing && subscribingPlanCode === code;

        const ctaLabel = isActiveCurrentPlan
          ? "Paket Aktif"
          : isPendingCurrentPlan
          ? "Lanjutkan Pembayaran"
          : hasActiveSubscription
          ? `Pindah ke ${plan.name}`
          : `Pilih ${plan.name}`;

        const usePrimaryStyle =
          isPendingCurrentPlan || (!isActiveCurrentPlan && isHighlighted);

        return (
          <div
            key={code}
            className="flex flex-col py-6 md:py-2 md:px-8 first:md:pl-0 last:md:pr-0"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                {plan.name}
              </h2>
              {isCurrentPlan && subscription && (
                <StatusBadge status={subscription.status} />
              )}
            </div>

            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-base font-medium text-foreground tabular-nums">
                {formatIDR(plan.price_idr)}
              </span>
              <span className="text-sm text-muted-foreground">/ bulan</span>
            </div>

            <div className="border-t border-border/50 my-5" />

            <div className="min-h-10 flex flex-col justify-center gap-1">
              <span className="text-xs text-muted-foreground">
                {plan.active_slots} task aktif paralel • Ditagih bulanan
              </span>
              {isCurrentPlan && subscription && (
                <span className="text-xs text-text-subtle">
                  Periode: {formatDateID(subscription.current_period_start)} –{" "}
                  {formatDateID(subscription.current_period_end)}
                </span>
              )}
            </div>

            <div className="border-t border-border/50 my-5" />

            <ul className="space-y-3 flex-1">
              {features.map((feature) => (
                <li
                  key={feature}
                  className="flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed"
                >
                  <span className="mt-0.5 h-4 w-4 rounded-full bg-success text-background inline-flex items-center justify-center shrink-0">
                    <Check className="text-foreground font-bold h-2.5 w-2.5" aria-hidden="true" />
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            {onSubscribe && (
              <div className="mt-8">
                <Button
                  type="button"
                  variant={usePrimaryStyle ? "default" : "secondary"}
                  size="default"
                  disabled={isSubscribing || isActiveCurrentPlan}
                  isLoading={isBusy}
                  onClick={() => onSubscribe(code)}
                  className={cn(
                    "w-full rounded-full min-h-[44px] sm:min-h-10",
                    isActiveCurrentPlan && "opacity-70"
                  )}
                >
                  {ctaLabel}
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
