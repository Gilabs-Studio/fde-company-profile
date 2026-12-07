"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/routing";
import { useSession } from "@/app/session";
import { useRealtimeConnectionStatus } from "@/shared/hooks/useRealtimeEvents";
import { useSubscription } from "@/features/billing";
import { assetsService } from "@/features/assets";
import { useWorkspaceUIStore } from "@/features/workspace";
import { Skeleton } from "@/components/ui/skeleton";
import { NotFoundState } from "@/components/ui/not-found-state";
import {
  BillingRequiredModal,
  ConsultationDetailView,
  DISCOVERY_SCHEMA_VERSION,
  DiscoveryConsultationForm,
  REVIEW_STEP_ID,
  WhatsAppSupportFab,
  normalizeDiscoveryStepId,
  useAdminSupportContact,
  useConsultationDetail,
  useConsultations,
  type BillingRequirementReason,
  type ConsultationItem,
  type DiscoveryAnswers,
  type DiscoveryAttachment,
  type DiscoveryStepId,
  type DraftSaveStatus,
} from "@/features/requests";

function formatClockWIB(date: Date): string {
  return date.toLocaleTimeString("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function useDiscoveryAutosave(initialDraftId?: string) {
  const { createDraft, updateDraft } = useConsultations({}, { enabled: false });
  const draftIdRef = React.useRef<string | undefined>(initialDraftId);
  const inFlightRef = React.useRef(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestPayloadRef = React.useRef<{
    answers: DiscoveryAnswers;
    step: DiscoveryStepId;
  } | null>(null);

  const [draftId, setDraftId] = React.useState<string | undefined>(initialDraftId);
  const [saveStatus, setSaveStatus] = React.useState<DraftSaveStatus>("idle");
  const [lastSavedLabel, setLastSavedLabel] = React.useState<string | null>(null);

  React.useEffect(() => {
    draftIdRef.current = initialDraftId;
    setDraftId(initialDraftId);
  }, [initialDraftId]);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const flushSave = React.useCallback(
    async (answers: DiscoveryAnswers, step: DiscoveryStepId) => {
      if (inFlightRef.current) {
        latestPayloadRef.current = { answers, step };
        return draftIdRef.current;
      }
      const hasAnyValue = Object.values(answers).some((v) => {
        if (typeof v === "string") return v.trim().length > 0;
        if (Array.isArray(v)) return v.length > 0;
        if (typeof v === "boolean") return v;
        if (v && typeof v === "object") return Object.keys(v).length > 0;
        return false;
      });
      if (!hasAnyValue && !draftIdRef.current) {
        return undefined;
      }

      inFlightRef.current = true;
      setSaveStatus("saving");
      try {
        let saved: ConsultationItem;
        if (draftIdRef.current) {
          saved = await updateDraft({
            id: draftIdRef.current,
            payload: {
              form_schema_version: DISCOVERY_SCHEMA_VERSION,
              current_step: step,
              discovery_answers: answers,
            },
          });
        } else {
          saved = await createDraft({
            form_schema_version: DISCOVERY_SCHEMA_VERSION,
            current_step: step,
            discovery_answers: answers,
          });
          draftIdRef.current = saved.id;
          setDraftId(saved.id);
          if (typeof window !== "undefined") {
            window.history.replaceState(null, "", `/consultations/${saved.id}`);
          }
        }
        setSaveStatus("saved");
        setLastSavedLabel(formatClockWIB(new Date()));
        return saved.id;
      } catch {
        setSaveStatus("error");
        return draftIdRef.current;
      } finally {
        inFlightRef.current = false;
        const pending = latestPayloadRef.current;
        if (pending) {
          latestPayloadRef.current = null;
          void flushSave(pending.answers, pending.step);
        }
      }
    },
    [createDraft, updateDraft]
  );

  const scheduleAutosave = React.useCallback(
    (answers: DiscoveryAnswers, step: DiscoveryStepId) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        void flushSave(answers, step);
      }, 2000);
    },
    [flushSave]
  );

  const cancelScheduled = React.useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  return {
    draftId,
    saveStatus,
    lastSavedLabel,
    scheduleAutosave,
    flushSave,
    cancelScheduled,
  };
}

function NewConsultationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const draftParam = searchParams.get("draft") || "";
  const { user } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const { subscription, refetch: refetchSub } = useSubscription({ enabled: !isStaff });
  const { contact: adminSupportContact } = useAdminSupportContact({ enabled: !isStaff });
  const {
    createConsultation,
    submitConsultation,
    isCreating,
    isSubmittingConsultation,
    createError,
    submitError,
  } = useConsultations({}, { enabled: false });

  const [isBillingModalOpen, setIsBillingModalOpen] = React.useState(false);
  const [submittedItem, setSubmittedItem] = React.useState<ConsultationItem | null>(null);
  const autosave = useDiscoveryAutosave(undefined);

  const initialAnswers = React.useMemo<DiscoveryAnswers>(
    () => (draftParam ? { main_problem: draftParam } : {}),
    [draftParam]
  );

  if (isStaff) {
    return (
      <main className="min-h-dvh bg-surface text-text flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-xl border border-border bg-surface-raised p-6 text-center space-y-3">
          <h1 className="text-base font-semibold text-text">Formulir Konsultasi Khusus Klien</h1>
          <p className="text-xs text-text-muted">
            Staf meninjau jawaban formulir klien dan menyusun brief dari Kotak Masuk di Dashboard.
          </p>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium cursor-pointer"
          >
            Kembali ke Dashboard
          </button>
        </div>
      </main>
    );
  }

  const billingReason: BillingRequirementReason = !subscription
    ? "none"
    : subscription.status === "pending"
    ? "pending"
    : subscription.status === "paused"
    ? "paused"
    : "cancelled";

  const ensureActiveBilling = async (): Promise<boolean> => {
    let active = subscription?.status === "active";
    if (!active) {
      const fresh = await refetchSub();
      active = (fresh.data ?? subscription)?.status === "active";
    }
    if (!active) {
      setIsBillingModalOpen(true);
      return false;
    }
    return true;
  };

  const handleUploadFile = async (file: File): Promise<DiscoveryAttachment> => {
    const asset = await assetsService.uploadAsset(
      {
        file,
        category: "client_reference",
        request_ref: autosave.draftId || "",
        request_title_snapshot: "Lampiran Konsultasi Tertulis",
        note: "Lampiran formulir discovery tertulis",
      },
      false
    );
    return {
      asset_id: asset.id,
      original_name: asset.original_name,
      mime_type: asset.mime_type,
      size_bytes: asset.size_bytes,
      expires_at: asset.expires_at,
      db_purge_at: asset.db_purge_at,
      uploaded_at: asset.created_at,
    };
  };

  const handleSubmitForm = async (answers: DiscoveryAnswers) => {
    if (!(await ensureActiveBilling())) return;
    autosave.cancelScheduled();

    let result: ConsultationItem;
    if (autosave.draftId) {
      result = await submitConsultation({
        id: autosave.draftId,
        payload: {
          form_schema_version: DISCOVERY_SCHEMA_VERSION,
          current_step: REVIEW_STEP_ID,
          discovery_answers: answers,
        },
      });
    } else {
      result = await createConsultation({
        form_schema_version: DISCOVERY_SCHEMA_VERSION,
        current_step: REVIEW_STEP_ID,
        discovery_answers: answers,
      });
    }
    setSubmittedItem(result);
  };

  return (
    <main className="min-h-dvh bg-surface text-text pt-6 pb-24 sm:py-6 px-4 sm:px-6 lg:px-8">
      <DiscoveryConsultationForm
        initialAnswers={initialAnswers}
        adminWhatsAppUrl={adminSupportContact?.wa_url}
        adminName={adminSupportContact?.admin_name}
        draftSaveStatus={autosave.saveStatus}
        lastSavedAtLabel={autosave.lastSavedLabel}
        isSubmitting={isCreating || isSubmittingConsultation}
        isSubmittedSuccess={Boolean(submittedItem)}
        submittedNumber={submittedItem?.formatted_number}
        submittedId={submittedItem?.id}
        errorMessage={submitError || createError}
        onAnswersChange={(answers, step) => autosave.scheduleAutosave(answers, step)}
        onStepChange={(step, answers) => void autosave.flushSave(answers, step)}
        onUploadFile={handleUploadFile}
        onSubmitForm={handleSubmitForm}
        onCancel={() => router.push("/dashboard")}
        onSwitchToSelfService={() => router.push("/requests/new?mode=self")}
      />

      <BillingRequiredModal
        isOpen={isBillingModalOpen}
        onClose={() => setIsBillingModalOpen(false)}
        reason={billingReason}
        onGoToBilling={() => {
          setIsBillingModalOpen(false);
          router.push(billingReason === "pending" ? "/billing?view=history" : "/billing");
        }}
      />
      <WhatsAppSupportFab context="consultation" />
    </main>
  );
}

export function NewConsultationPage() {
  return (
    <React.Suspense fallback={<main className="min-h-dvh bg-surface" />}>
      <NewConsultationContent />
    </React.Suspense>
  );
}

export function ConsultationDetailPage({ id }: { id: string }) {
  const router = useRouter();
  const { user } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const realtimeStatus = useRealtimeConnectionStatus();
  const { setActiveChannel } = useWorkspaceUIStore();
  const { subscription, refetch: refetchSub } = useSubscription({ enabled: !isStaff });
  const { contact: adminSupportContact } = useAdminSupportContact({ enabled: !isStaff });
  const {
    consultation,
    isLoading,
    isError,
    refetch,
  } = useConsultationDetail(id, { staff: isStaff });

  const {
    submitConsultation,
    requestClarification,
    submitBrief,
    answerClarification,
    approveBrief,
    reviseBrief,
    isSubmittingConsultation,
    isRequestingClarification,
    isSubmittingBrief,
    isAnsweringClarification,
    isApproving,
    isRevising,
    submitError,
    requestClarificationError,
    submitBriefError,
    answerClarificationError,
    approveError,
  } = useConsultations({}, { enabled: false });

  const [isBillingModalOpen, setIsBillingModalOpen] = React.useState(false);
  const [submittedItem, setSubmittedItem] = React.useState<ConsultationItem | null>(null);
  const autosave = useDiscoveryAutosave(id);

  const billingReason: BillingRequirementReason = !subscription
    ? "none"
    : subscription.status === "pending"
    ? "pending"
    : subscription.status === "paused"
    ? "paused"
    : "cancelled";

  if (isLoading) {
    return (
      <main className="min-h-dvh bg-surface text-text py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-4">
          <Skeleton className="h-10 w-64 rounded-xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      </main>
    );
  }

  if (isError || !consultation) {
    return (
      <NotFoundState
        code="404"
        title="Konsultasi tidak ditemukan"
        description="Data konsultasi tidak tersedia atau tidak dapat diakses dari akun ini."
        backHref="/dashboard"
        backLabel="Ke Dashboard"
        onRetry={() => void refetch()}
      />
    );
  }

  if (!isStaff && consultation.status === "draft") {
    const initialStep = normalizeDiscoveryStepId(consultation.current_step);

    const ensureActiveBilling = async (): Promise<boolean> => {
      let active = subscription?.status === "active";
      if (!active) {
        const fresh = await refetchSub();
        active = (fresh.data ?? subscription)?.status === "active";
      }
      if (!active) {
        setIsBillingModalOpen(true);
        return false;
      }
      return true;
    };

    const handleUploadFile = async (file: File): Promise<DiscoveryAttachment> => {
      const asset = await assetsService.uploadAsset(
        {
          file,
          category: "client_reference",
          request_ref: consultation.id,
          request_title_snapshot:
            consultation.discovery_answers?.business_name || "Lampiran Konsultasi",
          note: "Lampiran formulir discovery tertulis",
        },
        false
      );
      return {
        asset_id: asset.id,
        original_name: asset.original_name,
        mime_type: asset.mime_type,
        size_bytes: asset.size_bytes,
        expires_at: asset.expires_at,
        db_purge_at: asset.db_purge_at,
        uploaded_at: asset.created_at,
      };
    };

    return (
      <main className="min-h-dvh bg-surface text-text pt-6 pb-24 sm:py-6 px-4 sm:px-6 lg:px-8">
        <DiscoveryConsultationForm
          initialAnswers={consultation.discovery_answers}
          initialStep={initialStep}
          adminWhatsAppUrl={adminSupportContact?.wa_url}
          adminName={adminSupportContact?.admin_name}
          draftSaveStatus={autosave.saveStatus}
          lastSavedAtLabel={autosave.lastSavedLabel}
          isSubmitting={isSubmittingConsultation}
          isSubmittedSuccess={Boolean(submittedItem)}
          submittedNumber={submittedItem?.formatted_number}
          submittedId={submittedItem?.id}
          errorMessage={submitError}
          onAnswersChange={(answers, step) => autosave.scheduleAutosave(answers, step)}
          onStepChange={(step, answers) => void autosave.flushSave(answers, step)}
          onUploadFile={handleUploadFile}
          onSubmitForm={async (answers) => {
            if (!(await ensureActiveBilling())) return;
            autosave.cancelScheduled();
            const res = await submitConsultation({
              id: consultation.id,
              payload: {
                form_schema_version: DISCOVERY_SCHEMA_VERSION,
                current_step: REVIEW_STEP_ID,
                discovery_answers: answers,
              },
            });
            setSubmittedItem(res);
          }}
          onCancel={() => router.push("/dashboard")}
          onSwitchToSelfService={() => router.push("/requests/new?mode=self")}
        />

        <BillingRequiredModal
          isOpen={isBillingModalOpen}
          onClose={() => setIsBillingModalOpen(false)}
          reason={billingReason}
          onGoToBilling={() => {
            setIsBillingModalOpen(false);
            router.push(billingReason === "pending" ? "/billing?view=history" : "/billing");
          }}
        />
        <WhatsAppSupportFab context="consultation" />
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-surface text-text pt-6 pb-24 sm:py-6 px-4 sm:px-6 lg:px-8">
      <ConsultationDetailView
        consultation={consultation}
        isStaff={isStaff}
        streamStatus={realtimeStatus}
        isAnsweringClarification={isAnsweringClarification}
        isApprovingBrief={isApproving}
        isRevisingBrief={isRevising}
        isMutatingStaff={isRequestingClarification || isSubmittingBrief}
        errorMessage={
          requestClarificationError || submitBriefError || answerClarificationError || approveError
        }
        onRequestClarification={
          isStaff
            ? async (payload) => {
                await requestClarification({ id: consultation.id, payload });
                await refetch();
              }
            : undefined
        }
        onSubmitBrief={
          isStaff
            ? async (payload) => {
                await submitBrief({ id: consultation.id, payload });
                await refetch();
              }
            : undefined
        }
        onAnswerClarification={async (payload) => {
          await answerClarification({ id: consultation.id, payload });
          await refetch();
        }}
        onApproveBrief={async () => {
          const res = await approveBrief(consultation.id);
          if (res?.request?.id) {
            setActiveChannel(`req:${res.request.id}`);
            router.push(`/workspace?request=${res.request.id}`);
          }
        }}
        onReviseBrief={async (note) => {
          await reviseBrief({ id: consultation.id, note });
          await refetch();
        }}
      />
      {!isStaff && <WhatsAppSupportFab context="consultation" />}
    </main>
  );
}
