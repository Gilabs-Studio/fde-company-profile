"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { FeedbackPageSkeleton } from "@/components/layout/PageSkeletons";
import { useSession } from "@/app/session";
import {
  FeedbackFormView,
  useCreateFeedback,
  useMyFeedbacks,
} from "@/features/feedback";

function FeedbackPageContent() {
  const { user } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const isAdmin = user?.staff_role === "staff_admin";

  const { submitFeedback, isSubmitting, errorMessage } = useCreateFeedback();
  const { feedbacks, isLoading } = useMyFeedbacks(1, { enabled: Boolean(user) });

  return (
    <AppShell isStaff={isStaff}>
      <FeedbackFormView
        onSubmit={submitFeedback}
        isSubmitting={isSubmitting}
        submitError={errorMessage}
        myFeedbacks={feedbacks}
        isLoadingHistory={isLoading}
        isAdmin={isAdmin}
      />
    </AppShell>
  );
}

export function FeedbackPage() {
  return (
    <React.Suspense
      fallback={
        <AppShell>
          <FeedbackPageSkeleton />
        </AppShell>
      }
    >
      <FeedbackPageContent />
    </React.Suspense>
  );
}
