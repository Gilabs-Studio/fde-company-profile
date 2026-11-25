"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  BillingOverview,
  InvoiceDetailModal,
  useSubscription,
  useInvoices,
  usePublicBillingPlans,
  usePayWithXendit,
  type Invoice,
  type PlanCode,
} from "@/features/billing";
import { AppShell } from "@/components/layout/AppShell";

function BillingPageContent() {
  const searchParams = useSearchParams();
  const highlightedPlan = searchParams.get("plan") || undefined;
  const paymentParam = searchParams.get("payment");
  const paymentBanner =
    paymentParam === "success" ? "success" : paymentParam === "failed" ? "failed" : null;

  const { plans } = usePublicBillingPlans();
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
  const {
    subscribePlan,
    isSubscribing,
    subscribingPlanCode,
    payWithXendit,
    isCreatingXendit,
    uploadProof,
    isUploadingProof,
  } = usePayWithXendit();

  const [selectedInvoice, setSelectedInvoice] = React.useState<Invoice | null>(null);

  const handleSubscribe = async (planCode: PlanCode) => {
    const createdInv = await subscribePlan(planCode);
    if (createdInv && !createdInv.xendit_invoice_url) {
      setSelectedInvoice(createdInv);
    }
  };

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
        plans={plans}
        highlightedPlan={highlightedPlan}
        paymentBanner={paymentBanner}
        invoices={invoices || []}
        isLoading={isSubLoading || isInvoicesLoading}
        isError={isSubError || isInvoicesError}
        onRetry={handleRetry}
        onSubscribe={handleSubscribe}
        isSubscribing={isSubscribing}
        subscribingPlanCode={subscribingPlanCode}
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

export function BillingPage() {
  return (
    <React.Suspense
      fallback={
        <AppShell>
          <div className="p-6 text-xs text-muted-foreground">Memuat billing...</div>
        </AppShell>
      }
    >
      <BillingPageContent />
    </React.Suspense>
  );
}
