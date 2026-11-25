import * as React from "react";
import { SubscriptionCard } from "./SubscriptionCard";
import { InvoiceList } from "./InvoiceList";
import type { Subscription, Invoice } from "../types/billing.types";

export interface BillingOverviewProps {
  subscription?: Subscription | null;
  invoices: Invoice[];
  isLoading: boolean;
}

export function BillingOverview({ subscription, invoices, isLoading }: BillingOverviewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-foreground tracking-tight">Billing</h1>
        <p className="text-xs text-muted-foreground">Status paket langganan dan faktur pembayaran</p>
      </div>

      <SubscriptionCard subscription={subscription} />
      <InvoiceList invoices={invoices} isLoading={isLoading} />
    </div>
  );
}
