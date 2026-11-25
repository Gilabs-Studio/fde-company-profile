"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/routing";
import {
  CheckoutView,
  useCheckout,
  useLandingPlans,
  type LandingPlanCode,
} from "@/features/landing";
import { useSession } from "@/app/session";

function parsePlanParam(value: string | null): LandingPlanCode {
  if (value === "starter" || value === "growth" || value === "scale") {
    return value;
  }
  return "growth";
}

function CheckoutPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { plans } = useLandingPlans();
  const { status, user, organization, logoutStub } = useSession();

  const [selectedPlanCode, setSelectedPlanCode] = React.useState<LandingPlanCode>(() =>
    parsePlanParam(searchParams.get("plan"))
  );

  React.useEffect(() => {
    const param = searchParams.get("plan");
    if (param === "starter" || param === "growth" || param === "scale") {
      setSelectedPlanCode(param);
    }
  }, [searchParams]);

  const {
    createdInvoice,
    proofSubmitted,
    errorMessage,
    isSubmitting,
    isRetryingXendit,
    isUploadingProof,
    submitGuestCheckout,
    submitAuthenticatedCheckout,
    retryXenditPayment,
    uploadProof,
  } = useCheckout();

  const handleSelectPlan = (code: LandingPlanCode) => {
    setSelectedPlanCode(code);
    router.replace(`/checkout?plan=${encodeURIComponent(code)}`);
  };

  return (
    <CheckoutView
      plans={plans}
      selectedPlanCode={selectedPlanCode}
      onSelectPlan={handleSelectPlan}
      isAuthenticated={status === "authenticated"}
      user={user}
      organization={organization}
      onLogout={logoutStub}
      onGuestCheckout={submitGuestCheckout}
      onAuthenticatedCheckout={submitAuthenticatedCheckout}
      createdInvoice={createdInvoice}
      proofSubmitted={proofSubmitted}
      onRetryXendit={retryXenditPayment}
      onUploadProof={uploadProof}
      isSubmitting={isSubmitting}
      isRetryingXendit={isRetryingXendit}
      isUploadingProof={isUploadingProof}
      errorMessage={errorMessage}
    />
  );
}

export function CheckoutPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-background text-muted-foreground flex items-center justify-center text-xs">
          Memuat...
        </div>
      }
    >
      <CheckoutPageContent />
    </React.Suspense>
  );
}
