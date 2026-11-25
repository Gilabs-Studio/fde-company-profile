"use client";

import * as React from "react";
import { BillingOverview, useSubscription, useInvoices } from "@/features/billing";
import { AppShell } from "@/components/layout/AppShell";

export function BillingPage() {
  const { subscription, isLoading: isSubLoading } = useSubscription();
  const { invoices, isLoading: isInvoicesLoading } = useInvoices();

  return (
    <AppShell>
      <BillingOverview
        subscription={subscription}
        invoices={invoices || []}
        isLoading={isSubLoading || isInvoicesLoading}
      />
    </AppShell>
  );
}
