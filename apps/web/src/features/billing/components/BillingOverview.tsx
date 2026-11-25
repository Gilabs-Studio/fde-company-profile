import * as React from "react";
import { SubscriptionCard } from "./SubscriptionCard";
import { InvoiceList } from "./InvoiceList";
import type { Subscription, Invoice } from "../types/billing.types";

export interface BillingOverviewProps {
  subscription?: Subscription | null;
  invoices: Invoice[];
  isLoading: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onSelectInvoice?: (invoice: Invoice) => void;
  onPayXendit?: (invoice: Invoice) => void;
  isPayingXendit?: boolean;
}

export function BillingOverview({
  subscription,
  invoices,
  isLoading,
  isError = false,
  onRetry,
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

      <SubscriptionCard subscription={subscription} isLoading={isLoading} />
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
