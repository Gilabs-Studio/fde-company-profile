"use client";

import * as React from "react";
import { useMutation } from "@tanstack/react-query";
import { landingService } from "../services/landing.service";
import type {
  CheckoutGuestRequest,
  CheckoutInvoice,
  LandingPlanCode,
} from "../types/landing.types";
import { useToast } from "@/shared/ui/toast";

export interface UseCheckoutOptions {
  onAuthenticated?: () => void;
}

export function useCheckout(options: UseCheckoutOptions = {}) {
  const { toast } = useToast();
  const [createdInvoice, setCreatedInvoice] = React.useState<CheckoutInvoice | null>(null);
  const [proofSubmitted, setProofSubmitted] = React.useState(false);

  const guestCheckoutMutation = useMutation({
    mutationFn: async (payload: CheckoutGuestRequest) => {
      await landingService.registerAccount({
        email: payload.email,
        whatsapp: payload.whatsapp,
        password: payload.password,
      });
      return landingService.subscribePlan(payload.plan_code);
    },
    onSuccess: (data) => {
      options.onAuthenticated?.();
      setCreatedInvoice(data.invoice);
      if (data.payment_url && typeof window !== "undefined") {
        toast({
          title: "Mengarahkan ke Xendit",
          description: "Akun dibuat. Silakan selesaikan pembayaran di Xendit.",
          type: "success",
        });
        window.location.href = data.payment_url;
        return;
      }
      toast({
        title: "Akun & Tagihan Dibuat",
        description: "Silakan lanjutkan pembayaran lewat Xendit atau unggah bukti transfer.",
        type: "info",
      });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Gagal memproses pendaftaran.";
      toast({
        title: "Checkout Gagal",
        description: msg,
        type: "error",
      });
    },
  });

  const authenticatedCheckoutMutation = useMutation({
    mutationFn: (planCode: LandingPlanCode) => landingService.subscribePlan(planCode),
    onSuccess: (data) => {
      setCreatedInvoice(data.invoice);
      if (data.payment_url && typeof window !== "undefined") {
        toast({
          title: "Mengarahkan ke Xendit",
          description: "Tagihan siap. Silakan selesaikan pembayaran di Xendit.",
          type: "success",
        });
        window.location.href = data.payment_url;
        return;
      }
      toast({
        title: "Tagihan Dibuat",
        description: "Silakan lanjutkan pembayaran atau unggah bukti transfer manual.",
        type: "info",
      });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Gagal membuat tagihan langganan.";
      toast({
        title: "Checkout Gagal",
        description: msg,
        type: "error",
      });
    },
  });

  const retryXenditMutation = useMutation({
    mutationFn: (invoiceId: string) => landingService.createXenditPayment(invoiceId),
    onSuccess: (data) => {
      if (data.payment_url && typeof window !== "undefined") {
        window.location.href = data.payment_url;
        return;
      }
      toast({
        title: "Tautan Xendit Belum Aktif",
        description: "Pembayaran otomatis sedang tidak tersedia. Gunakan transfer manual di bawah.",
        type: "info",
      });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Gagal membuka pembayaran Xendit.";
      toast({
        title: "Pembayaran Xendit",
        description: msg,
        type: "error",
      });
    },
  });

  const uploadProofMutation = useMutation({
    mutationFn: ({ invoiceId, file, amount }: { invoiceId: string; file: File; amount: number }) =>
      landingService.uploadPaymentProof(invoiceId, file, amount),
    onSuccess: () => {
      setProofSubmitted(true);
      toast({
        title: "Bukti Pembayaran Terkirim",
        description: "Tim kami akan memverifikasi pembayaran dan mengaktifkan paket Anda.",
        type: "success",
      });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Gagal mengunggah bukti pembayaran.";
      toast({
        title: "Unggah Bukti Gagal",
        description: msg,
        type: "error",
      });
    },
  });

  const errorMessage =
    guestCheckoutMutation.error instanceof Error
      ? guestCheckoutMutation.error.message
      : authenticatedCheckoutMutation.error instanceof Error
      ? authenticatedCheckoutMutation.error.message
      : null;

  return {
    createdInvoice,
    proofSubmitted,
    errorMessage,
    isSubmitting: guestCheckoutMutation.isPending || authenticatedCheckoutMutation.isPending,
    isRetryingXendit: retryXenditMutation.isPending,
    isUploadingProof: uploadProofMutation.isPending,
    submitGuestCheckout: guestCheckoutMutation.mutateAsync,
    submitAuthenticatedCheckout: authenticatedCheckoutMutation.mutateAsync,
    retryXenditPayment: retryXenditMutation.mutateAsync,
    uploadProof: uploadProofMutation.mutateAsync,
  };
}
