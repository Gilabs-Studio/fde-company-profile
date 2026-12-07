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
      const action = res.data?.action;
      if (action === "downgrade_scheduled" || action === "kept_current") {
        toast({
          title:
            action === "downgrade_scheduled"
              ? "Downgrade Dijadwalkan"
              : "Perubahan Terjadwal Dibatalkan",
          description:
            res.data?.message ||
            "Perubahan paket Anda dijadwalkan pada akhir periode berjalan.",
          type: "info",
        });
        return;
      }
      const paymentURL = res.data?.payment_url;
      if (paymentURL && typeof window !== "undefined") {
        toast({
          title:
            action === "upgrade"
              ? "Tagihan Upgrade Prorata Dibuat"
              : "Mengarahkan ke Xendit",
          description:
            action === "upgrade"
              ? "Mengalihkan ke Xendit untuk membayar selisih prorata. Paket aktif Anda tetap berjalan."
              : "Invoice dibuat. Silakan selesaikan pembayaran Anda di halaman Xendit.",
          type: "success",
        });
        window.location.href = paymentURL;
        return;
      }
      toast({
        title: action === "upgrade" ? "Tagihan Upgrade Prorata Dibuat" : "Tagihan Dibuat",
        description:
          res.data?.message ||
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

  const cancelMutation = useMutation({
    mutationFn: () => billingService.cancelSubscription(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BILLING_SUBSCRIPTION_KEY });
      toast({
        title: "Pembatalan Dijadwalkan",
        description:
          "Langganan akan berakhir di akhir periode berjalan. Anda tetap dapat menggunakan paket aktif sampai tanggal tersebut.",
        type: "info",
      });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Gagal menjadwalkan pembatalan langganan.";
      toast({
        title: "Gagal Membatalkan",
        description: msg,
        type: "error",
      });
    },
  });

  const clearScheduleMutation = useMutation({
    mutationFn: () => billingService.clearScheduledChange(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BILLING_SUBSCRIPTION_KEY });
      toast({
        title: "Jadwal Perubahan Dibatalkan",
        description: "Paket langganan Anda saat ini tetap diperpanjang seperti biasa.",
        type: "success",
      });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Gagal membatalkan jadwal perubahan.";
      toast({
        title: "Gagal Memperbarui Jadwal",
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
    cancelSubscription: cancelMutation.mutateAsync,
    clearScheduledChange: clearScheduleMutation.mutateAsync,
    isMutatingSchedule: cancelMutation.isPending || clearScheduleMutation.isPending,
  };
}
