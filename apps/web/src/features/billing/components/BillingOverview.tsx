import * as React from "react";
import { SubscriptionCard } from "./SubscriptionCard";
import { InvoiceList } from "./InvoiceList";
import type { Subscription, Invoice, Plan, PlanCode } from "../types/billing.types";

export interface BillingOverviewProps {
  subscription?: Subscription | null;
  plans?: Plan[];
  highlightedPlan?: string;
  paymentBanner?: "success" | "failed" | null;
  invoices: Invoice[];
  isLoading: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onSubscribe?: (planCode: PlanCode) => void;
  isSubscribing?: boolean;
  subscribingPlanCode?: PlanCode | null;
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
  onRetry,
  onSubscribe,
  isSubscribing = false,
  subscribingPlanCode = null,
  onSelectInvoice,
  onPayXendit,
  isPayingXendit = false,
}: BillingOverviewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-foreground tracking-tight">Billing</h1>
        <p className="text-xs text-muted-foreground">Status paket langganan dan faktur pembayaran</p>
      </div>

      {paymentBanner === "success" && (
        <div
          role="status"
          className="p-4 rounded-xl bg-success/10 border border-success/30 text-xs text-foreground"
        >
          Pembayaran Xendit diterima. Status langganan dan slot aktif akan diperbarui otomatis setelah konfirmasi webhook.
        </div>
      )}

      {paymentBanner === "failed" && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-destructive/10 border border-destructive/30 text-xs text-destructive"
        >
          Pembayaran Xendit belum selesai atau dibatalkan. Anda dapat mencoba kembali dari daftar faktur di bawah.
        </div>
      )}

      <SubscriptionCard
        subscription={subscription}
        plans={plans}
        highlightedPlan={highlightedPlan}
        isLoading={isLoading}
        onSubscribe={onSubscribe}
        isSubscribing={isSubscribing}
        subscribingPlanCode={subscribingPlanCode}
      />

      <InvoiceList
        invoices={invoices}
        isLoading={isLoading}
        isError={isError}
        onRetry={onRetry}
        onSelectInvoice={onSelectInvoice}
        onPayXendit={onPayXendit}
        isPayingXendit={isPayingXendit}
      />
    </div>
  );
}
