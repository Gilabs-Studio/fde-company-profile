"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/routing";
import {
  BillingOverview,
  useSubscription,
  useInvoices,
  usePublicBillingPlans,
  usePayWithXendit,
  type BillingViewMode,
  type Invoice,
  type PlanCode,
} from "@/features/billing";
import { AppShell } from "@/components/layout/AppShell";
import { BillingPageSkeleton } from "@/components/layout/PageSkeletons";

const InvoiceDetailModal = dynamic(
  () => import("@/features/billing").then((m) => m.InvoiceDetailModal),
  { ssr: false }
);

function BillingPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const highlightedPlan = searchParams.get("plan") || undefined;
  const viewParam = searchParams.get("view");
  const initialView: BillingViewMode = viewParam === "history" ? "history" : "plans";
  const [activeView, setActiveView] = React.useState<BillingViewMode>(initialView);

  React.useEffect(() => {
    setActiveView(viewParam === "history" ? "history" : "plans");
  }, [viewParam]);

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
    cancelSubscription,
    clearScheduledChange,
    isMutatingSchedule,
  } = usePayWithXendit();

  const [selectedInvoice, setSelectedInvoice] = React.useState<Invoice | null>(null);

  const handleViewChange = (view: BillingViewMode) => {
    setActiveView(view);
    router.push(view === "history" ? "/billing?view=history" : "/billing");
  };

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
        activeView={activeView}
        onViewChange={handleViewChange}
        onRetry={handleRetry}
        onSubscribe={handleSubscribe}
        isSubscribing={isSubscribing}
        subscribingPlanCode={subscribingPlanCode}
        onCancelSubscription={() => void cancelSubscription()}
        onClearScheduledChange={() => void clearScheduledChange()}
        isMutatingSchedule={isMutatingSchedule}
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
          <BillingPageSkeleton />
        </AppShell>
      }
    >
      <BillingPageContent />
    </React.Suspense>
  );
}
