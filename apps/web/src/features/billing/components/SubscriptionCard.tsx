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
  onCancelSubscription?: () => void;
  onClearScheduledChange?: () => void;
  isMutatingSchedule?: boolean;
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
    price_idr: 4500000,
    active_slots: 1,
    description: "1 tugas* aktif, unlimited backlog",
  },
  {
    code: "growth",
    name: "Growth",
    price_idr: 8000000,
    active_slots: 2,
    description: "2 tugas* aktif, API & integrasi",
  },
  {
    code: "scale",
    name: "Scale",
    price_idr: 14000000,
    active_slots: 4,
    description: "4 tugas* aktif paralel, Engineering pod paralel",
  },
];

const PLAN_FEATURES: Record<PlanCode, string[]> = {
  starter: [
    "Unlimited request backlog",
    "1 tugas* aktif dalam satu waktu",
    "Website, landing page & internal tools",
    "Estimasi 3-7 hari kerja per tugas*",
    "100% kepemilikan source code",
    "Respons portal maks. 2 hari kerja",
  ],
  growth: [
    "Semua fitur Starter +",
    "Hingga 2 tugas* aktif paralel",
    "Custom apps, CRM, inventory & integrasi API",
    "Dibantu deployment ke server / cloud klien",
    "Perawatan rutin & update dependensi",
    "Respons portal maks. 1 hari kerja",
  ],
  scale: [
    "Semua fitur Growth +",
    "Hingga 4 tugas* aktif paralel",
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
  onCancelSubscription,
  onClearScheduledChange,
  isMutatingSchedule = false,
}: SubscriptionCardProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-border bg-card p-6 flex flex-col space-y-5"
          >
            <div className="space-y-2">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-7 w-36" />
              <Skeleton className="h-4 w-40" />
            </div>
            <div className="pt-5 border-t border-border/50 space-y-2.5 flex-1">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-full" />
            </div>
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        ))}
      </div>
    );
  }

  const catalog = plans.length > 0 ? plans : FALLBACK_PLANS;
  const hasActiveSubscription = subscription?.status === "active";
  const currentPlanPrice =
    subscription?.plan?.price_idr ??
    catalog.find(
      (p) => p.code === subscription?.plan?.code || ("id" in p && p.id === subscription?.plan_id)
    )?.price_idr ??
    0;

  return (
    <div className="space-y-4 pt-2">
      {subscription && (subscription.scheduled_plan || subscription.cancel_at_period_end) && (
        <div
          role="status"
          className="rounded-xl border border-warning/30 bg-warning-subtle px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <div className="space-y-0.5">
            <p className="font-semibold text-foreground">
              {subscription.cancel_at_period_end
                ? "Langganan dijadwalkan berhenti di akhir periode"
                : `Downgrade ke paket ${subscription.scheduled_plan?.name ?? "baru"} dijadwalkan`}
            </p>
            <p className="text-muted-foreground">
              Paket {subscription.plan?.name ?? "saat ini"} tetap aktif hingga{" "}
              {formatDateID(subscription.current_period_end)}.
              {subscription.scheduled_plan
                ? ` Perubahan ke ${subscription.scheduled_plan.name} berlaku otomatis setelah periode berakhir.`
                : " Tidak ada tagihan otomatis pada siklus berikutnya."}
            </p>
          </div>
          {onClearScheduledChange && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              isLoading={isMutatingSchedule}
              onClick={onClearScheduledChange}
            >
              Batalkan Jadwal
            </Button>
          )}
        </div>
      )}

      {subscription?.status === "past_due" && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-danger-subtle px-4 py-3 text-xs text-destructive"
        >
          Langganan Anda berstatus menunggak. Segera lunasi tagihan perpanjangan di tab Riwayat
          {subscription.grace_period_end
            ? ` sebelum ${formatDateID(subscription.grace_period_end)}`
            : ""}{" "}
          agar akses tidak terhenti.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {catalog.map((plan) => {
        const code = plan.code as PlanCode;
        const features = PLAN_FEATURES[code] ?? [plan.description];
        const isCurrentPlan =
          Boolean(subscription) &&
          (subscription?.plan?.code === code ||
            ("id" in plan && subscription?.plan_id === plan.id));
        const isActiveCurrentPlan = isCurrentPlan && subscription?.status === "active";
        const isPendingCurrentPlan = isCurrentPlan && subscription?.status === "pending";
        const isScheduledTarget =
          hasActiveSubscription &&
          Boolean(subscription?.scheduled_plan_id) &&
          ("id" in plan
            ? subscription?.scheduled_plan_id === plan.id
            : subscription?.scheduled_plan?.code === code);
        const isUpgrade =
          hasActiveSubscription && !isCurrentPlan && plan.price_idr > currentPlanPrice;
        const isDowngrade =
          hasActiveSubscription && !isCurrentPlan && plan.price_idr <= currentPlanPrice;
        const isHighlighted = highlightedPlan
          ? highlightedPlan === code
          : code === "growth";
        const isBusy = isSubscribing && subscribingPlanCode === code;

        const ctaLabel = isActiveCurrentPlan
          ? "Paket Aktif"
          : isPendingCurrentPlan
          ? "Lanjutkan Pembayaran"
          : isScheduledTarget
          ? "Dijadwalkan Akhir Periode"
          : isUpgrade
          ? `Upgrade ke ${plan.name}`
          : isDowngrade
          ? `Downgrade ke ${plan.name}`
          : `Pilih ${plan.name}`;

        const helperCaption = isUpgrade
          ? "Aktif instan · bayar selisih prorata"
          : isDowngrade
          ? "Berlaku akhir periode · tanpa kehilangan akses"
          : null;

        const usePrimaryStyle =
          isPendingCurrentPlan ||
          (!isActiveCurrentPlan && !isScheduledTarget && (isUpgrade || isHighlighted));

        return (
          <div
            key={code}
            className={cn(
              "rounded-2xl border p-6 flex flex-col",
              isHighlighted
                ? "border-border-strong bg-surface-raised"
                : "border-border bg-card"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                {plan.name}
              </h2>
              {isCurrentPlan && subscription ? (
                <StatusBadge status={subscription.status} />
              ) : isScheduledTarget ? (
                <StatusBadge status="pending" label="Dijadwalkan" />
              ) : isHighlighted ? (
                <span className="text-xs text-muted-foreground">Populer</span>
              ) : null}
            </div>

            <div className="mt-3 space-y-1">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                  {formatIDR(plan.price_idr)}
                </span>
                <span className="text-xs text-muted-foreground">/ bulan</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {plan.active_slots} tugas* aktif paralel
              </p>
              {isCurrentPlan && subscription && (
                <p className="text-xs text-text-subtle">
                  Periode: {formatDateID(subscription.current_period_start)} -{" "}
                  {formatDateID(subscription.current_period_end)}
                </p>
              )}
            </div>

            <ul className="mt-5 pt-5 border-t border-border/50 space-y-2.5 flex-1">
              {features.map((feature) => (
                <li
                  key={feature}
                  className="flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed"
                >
                  <Check
                    className="h-4 w-4 text-success shrink-0 mt-0.5"
                    strokeWidth={2.25}
                    aria-hidden="true"
                  />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            {onSubscribe && (
              <div className="mt-6 space-y-2">
                <Button
                  type="button"
                  variant={usePrimaryStyle ? "default" : "secondary"}
                  size="default"
                  disabled={isSubscribing || isActiveCurrentPlan || isScheduledTarget}
                  isLoading={isBusy}
                  onClick={() => onSubscribe(code)}
                  className={cn(
                    "w-full rounded-xl min-h-[44px] sm:min-h-10",
                    (isActiveCurrentPlan || isScheduledTarget) && "opacity-70"
                  )}
                >
                  {ctaLabel}
                </Button>
                {helperCaption && (
                  <p className="text-xs text-center text-muted-foreground">
                    {helperCaption}
                  </p>
                )}
                {isActiveCurrentPlan &&
                  !subscription?.cancel_at_period_end &&
                  onCancelSubscription && (
                    <button
                      type="button"
                      disabled={isMutatingSchedule}
                      onClick={onCancelSubscription}
                      className="w-full text-center text-xs text-muted-foreground hover:text-destructive transition-colors cursor-pointer py-1"
                    >
                      Batalkan di Akhir Periode
                    </button>
                  )}
              </div>
            )}
          </div>
        );
      })}
      </div>
    </div>
  );
}
