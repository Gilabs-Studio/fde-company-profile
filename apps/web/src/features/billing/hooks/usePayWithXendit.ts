"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { billingService } from "../services/billing.service";
import { BILLING_INVOICES_KEY } from "./useInvoices";
import { useToast } from "@/shared/ui/toast";

export function usePayWithXendit() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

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
      toast({
        title: "Bukti Bayar Terkirim",
        description: "Bukti pembayaran Anda akan ditinjau oleh tim keuangan GiLabs.",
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
    payWithXendit: xenditMutation.mutateAsync,
    isCreatingXendit: xenditMutation.isPending,
    uploadProof: proofMutation.mutateAsync,
    isUploadingProof: proofMutation.isPending,
  };
}
