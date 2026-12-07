import * as React from "react";
import { Receipt } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { SubscriptionCard } from "./SubscriptionCard";
import { InvoiceList } from "./InvoiceList";
import { getEffectiveInvoiceStatus } from "../utils/invoiceStatus";
import type { Subscription, Invoice, Plan, PlanCode } from "../types/billing.types";

export type BillingViewMode = "plans" | "history";

export interface BillingOverviewProps {
  subscription?: Subscription | null;
  plans?: Plan[];
  highlightedPlan?: string;
  paymentBanner?: "success" | "failed" | null;
  invoices: Invoice[];
  isLoading: boolean;
  isError?: boolean;
  activeView: BillingViewMode;
  onViewChange: (view: BillingViewMode) => void;
  onRetry?: () => void;
  onSubscribe?: (planCode: PlanCode) => void;
  isSubscribing?: boolean;
  subscribingPlanCode?: PlanCode | null;
  onCancelSubscription?: () => void;
  onClearScheduledChange?: () => void;
  isMutatingSchedule?: boolean;
  onSelectInvoice?: (invoice: Invoice) => void;
  onPayXendit?: (invoice: Invoice) => void;
  isPayingXendit?: boolean;
}

export function BillingOverview({
  subscription,
  plans,
  highlightedPlan,
  paymentBanner,
  invoices,
  isLoading,
  isError = false,
  activeView,
  onViewChange,
  onRetry,
  onSubscribe,
  isSubscribing = false,
  subscribingPlanCode = null,
  onCancelSubscription,
  onClearScheduledChange,
  isMutatingSchedule = false,
  onSelectInvoice,
  onPayXendit,
  isPayingXendit = false,
}: BillingOverviewProps) {
  const unpaidCount = invoices.filter((inv) => getEffectiveInvoiceStatus(inv) === "sent").length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-foreground tracking-tight">Billing</h1>

        <div
          role="tablist"
          aria-label="Navigasi Billing"
          className="inline-flex items-center gap-1 rounded-full bg-secondary/70 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeView === "plans"}
            onClick={() => onViewChange("plans")}
            className={cn(
              "inline-flex items-center justify-center rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer min-h-[44px] sm:min-h-0",
              activeView === "plans"
                ? "bg-primary text-primary-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Paket
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeView === "history"}
            onClick={() => onViewChange("history")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer min-h-[44px] sm:min-h-0",
              activeView === "history"
                ? "bg-primary text-primary-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Riwayat</span>
            {unpaidCount > 0 && (
              <span
                className={cn(
                  "inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold leading-none",
                  activeView === "history"
                    ? "bg-primary-foreground/15 text-primary-foreground"
                    : "bg-warning/20 text-warning"
                )}
              >
                {unpaidCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {paymentBanner === "success" && (
        <div
          role="status"
          className="p-4 rounded-xl bg-success/10 border border-success/30 text-xs text-foreground"
        >
          {subscription?.status === "active"
            ? "Pembayaran berhasil dikonfirmasi. Paket langganan Anda sudah aktif."
            : "Pembayaran Xendit diterima. Status langganan sedang disinkronkan secara otomatis."}
        </div>
      )}

      {paymentBanner === "failed" && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-destructive/10 border border-destructive/30 text-xs text-destructive flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            Pembayaran Xendit belum selesai atau dibatalkan. Anda dapat mencoba kembali dari riwayat tagihan.
          </span>
          {activeView !== "history" && (
            <button
              type="button"
              onClick={() => onViewChange("history")}
              className="underline font-semibold text-foreground hover:opacity-80 cursor-pointer"
            >
              Lihat Riwayat Tagihan
            </button>
          )}
        </div>
      )}

      {activeView === "plans" ? (
        <SubscriptionCard
          subscription={subscription}
          plans={plans}
          highlightedPlan={highlightedPlan}
          isLoading={isLoading}
          onSubscribe={onSubscribe}
          isSubscribing={isSubscribing}
          subscribingPlanCode={subscribingPlanCode}
          onCancelSubscription={onCancelSubscription}
          onClearScheduledChange={onClearScheduledChange}
          isMutatingSchedule={isMutatingSchedule}
        />
      ) : (
        <InvoiceList
          invoices={invoices}
          isLoading={isLoading}
          isError={isError}
          showHeading={false}
          onRetry={onRetry}
          onSelectInvoice={onSelectInvoice}
          onPayXendit={onPayXendit}
          isPayingXendit={isPayingXendit}
        />
      )}
    </div>
  );
}
