"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { billingService } from "../services/billing.service";
import { BILLING_INVOICES_KEY } from "./useInvoices";
import { BILLING_SUBSCRIPTION_KEY } from "./useSubscription";
import type { Invoice, Plan, PlanCode } from "../types/billing.types";
import { useToast } from "@/shared/ui/toast";

export function usePublicBillingPlans() {
  const query = useQuery({
    queryKey: ["billing", "plans", "public"],
    queryFn: async () => {
      const res = await billingService.getPublicPlans();
      return (res.data ?? []) as Plan[];
    },
    staleTime: 1000 * 60 * 5,
  });

  return {
    plans: query.data ?? [],
    isLoading: query.isLoading,
  };
}

export function usePayWithXendit() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [subscribingPlanCode, setSubscribingPlanCode] = React.useState<PlanCode | null>(null);

  const subscribeMutation = useMutation({
    mutationFn: (planCode: PlanCode) => {
      setSubscribingPlanCode(planCode);
      return billingService.subscribe(planCode);
    },
    onSuccess: (res) => {
      setSubscribingPlanCode(null);
      queryClient.invalidateQueries({ queryKey: BILLING_SUBSCRIPTION_KEY });
      queryClient.invalidateQueries({ queryKey: BILLING_INVOICES_KEY });
      const paymentURL = res.data?.payment_url;
      if (paymentURL && typeof window !== "undefined") {
        toast({
          title: "Mengarahkan ke Xendit",
          description: "Invoice dibuat. Silakan selesaikan pembayaran Anda di halaman Xendit.",
          type: "success",
        });
        window.location.href = paymentURL;
        return;
      }
      toast({
        title: "Tagihan Dibuat",
        description:
          "Invoice berhasil dibuat. Pembayaran otomatis Xendit belum dikonfigurasi, silakan unggah bukti transfer manual.",
        type: "info",
      });
    },
    onError: (err: unknown) => {
      setSubscribingPlanCode(null);
      const msg = err instanceof Error ? err.message : "Gagal memproses langganan.";
      toast({
        title: "Gagal Memulai Langganan",
        description: msg,
        type: "error",
      });
    },
  });

  const xenditMutation = useMutation({
    mutationFn: (invoiceId: string) => billingService.createXenditPayment(invoiceId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: BILLING_INVOICES_KEY });
      const url = res.data?.payment_url;
      if (url && typeof window !== "undefined") {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Gagal membuat tautan pembayaran Xendit.";
      toast({
        title: "Pembayaran Xendit",
        description: msg,
        type: "error",
      });
    },
  });

  const proofMutation = useMutation({
    mutationFn: ({
      invoiceId,
      file,
      amount,
    }: {
      invoiceId: string;
      file: File;
      amount: number;
    }) => billingService.uploadPaymentProof(invoiceId, file, amount),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BILLING_INVOICES_KEY });
      queryClient.invalidateQueries({ queryKey: BILLING_SUBSCRIPTION_KEY });
      queryClient.invalidateQueries({ queryKey: ['staff', 'billing'] });
      toast({
        title: "Bukti Bayar Diterima",
        description: "Pembayaran diterima dan status langganan diperbarui otomatis.",
        type: "success",
      });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Gagal mengunggah bukti pembayaran.";
      toast({
        title: "Gagal Mengunggah",
        description: msg,
        type: "error",
      });
    },
  });

  return {
    subscribePlan: async (planCode: PlanCode): Promise<Invoice | null> => {
      const res = await subscribeMutation.mutateAsync(planCode);
      return res.data?.invoice ?? null;
    },
    isSubscribing: subscribeMutation.isPending,
    subscribingPlanCode,
    payWithXendit: xenditMutation.mutateAsync,
    isCreatingXendit: xenditMutation.isPending,
    uploadProof: proofMutation.mutateAsync,
    isUploadingProof: proofMutation.isPending,
  };
}
