"use client";

import * as React from "react";
import {
  BillingOverview,
  InvoiceDetailModal,
  useSubscription,
  useInvoices,
  usePayWithXendit,
  type Invoice,
} from "@/features/billing";
import { AppShell } from "@/components/layout/AppShell";

export function BillingPage() {
  const {
    subscription,
    isLoading: isSubLoading,
    isError: isSubError,
    refetch: refetchSub,
  } = useSubscription();
  const {
    invoices,
    isLoading: isInvoicesLoading,
    isError: isInvoicesError,
    refetch: refetchInvoices,
  } = useInvoices();
  const { payWithXendit, isCreatingXendit, uploadProof, isUploadingProof } =
    usePayWithXendit();

  const [selectedInvoice, setSelectedInvoice] = React.useState<Invoice | null>(null);

  const handlePayXendit = async (invoice: Invoice) => {
    await payWithXendit(invoice.id);
  };

  const handleRetry = () => {
    refetchSub();
    refetchInvoices();
  };

  return (
    <AppShell>
      <BillingOverview
        subscription={subscription}
        invoices={invoices || []}
        isLoading={isSubLoading || isInvoicesLoading}
        isError={isSubError || isInvoicesError}
        onRetry={handleRetry}
        onSelectInvoice={setSelectedInvoice}
        onPayXendit={handlePayXendit}
        isPayingXendit={isCreatingXendit}
      />

      <InvoiceDetailModal
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        onPayXendit={handlePayXendit}
        isPayingXendit={isCreatingXendit}
        onUploadProof={(invoiceId, file, amount) =>
          uploadProof({ invoiceId, file, amount })
        }
        isUploadingProof={isUploadingProof}
      />
    </AppShell>
  );
}
