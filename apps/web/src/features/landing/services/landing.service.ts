import { apiClient } from "@/shared/lib/apiClient";
import type {
  ApiPublicPlan,
  CheckoutSubscribeResponse,
  LandingPlan,
  LandingPlanCode,
} from "../types/landing.types";

const PLAN_METADATA: Record<
  LandingPlanCode,
  Omit<LandingPlan, "code" | "name" | "priceIDR" | "description"> & {
    defaultName: string;
    defaultPriceIDR: number;
    defaultDescription: string;
  }
> = {
  starter: {
    defaultName: "Starter",
    defaultPriceIDR: 1700000,
    defaultDescription: "Untuk website dan aplikasi sederhana dengan pengembangan bertahap.",
    capacityLabel: "1 pengerjaan aktif",
    targetCustomer: "Aplikasi sederhana",
    features: [
      "∞ Unlimited request",
      "1 pengerjaan aktif",
      "Aplikasi sederhana, web & perbaikan bug",
      "Deploy siap pakai, data & kode milik klien",
    ],
    ctaLabel: "Pilih Starter",
    ctaHref: "/checkout?plan=starter",
  },
  growth: {
    defaultName: "Growth",
    defaultPriceIDR: 7700000,
    defaultDescription: "Untuk aplikasi kompleks dengan integrasi layanan pihak ketiga.",
    capacityLabel: "2 pengerjaan aktif",
    targetCustomer: "Aplikasi kompleks",
    features: [
      "∞ Unlimited request",
      "2 pengerjaan aktif paralel",
      "Aplikasi kompleks & integrasi pihak ke-3",
      "Payment gateway, WhatsApp & perawatan rutin",
    ],
    ctaLabel: "Pilih Growth",
    ctaHref: "/checkout?plan=growth",
  },
  scale: {
    defaultName: "Scale",
    defaultPriceIDR: 17000000,
    defaultDescription: "Untuk sistem besar, ERP, dan integrasi perangkat keras (hardware).",
    capacityLabel: "Tim khusus",
    targetCustomer: "Sistem besar & hardware",
    features: [
      "∞ Unlimited request",
      "Tim khusus sesuai kapasitas",
      "ERP, multi-sistem & integrasi hardware",
      "Printer, barcode, IoT & keamanan penuh",
    ],
    ctaLabel: "Pilih Scale",
    ctaHref: "/checkout?plan=scale",
  },
};

export const DEFAULT_LANDING_PLANS: LandingPlan[] = (["starter", "growth", "scale"] as const).map((code) => {
  const meta = PLAN_METADATA[code];
  return {
    code,
    name: meta.defaultName,
    priceIDR: meta.defaultPriceIDR,
    capacityLabel: meta.capacityLabel,
    targetCustomer: meta.targetCustomer,
    description: meta.defaultDescription,
    features: meta.features,
    ctaLabel: meta.ctaLabel,
    ctaHref: meta.ctaHref,
  };
});

export const landingService = {
  async getPublicPlans(): Promise<LandingPlan[]> {
    const res = await apiClient<ApiPublicPlan[]>("/api/v1/billing/plans");
    const apiPlans = res.data || [];
    if (apiPlans.length === 0) {
      return DEFAULT_LANDING_PLANS;
    }

    const byCode = new Map(apiPlans.map((p) => [p.code.toLowerCase(), p]));
    return (["starter", "growth", "scale"] as const).map((code) => {
      const meta = PLAN_METADATA[code];
      const live = byCode.get(code);
      return {
        code,
        name: live?.name || meta.defaultName,
        priceIDR: live?.price_idr ?? meta.defaultPriceIDR,
        capacityLabel: meta.capacityLabel,
        targetCustomer: meta.targetCustomer,
        description: meta.defaultDescription,
        features: meta.features,
        ctaLabel: meta.ctaLabel,
        ctaHref: meta.ctaHref,
      };
    });
  },

  async registerAccount(payload: { email: string; password: string }) {
    const res = await apiClient<unknown>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async subscribePlan(planCode: LandingPlanCode): Promise<CheckoutSubscribeResponse> {
    const res = await apiClient<CheckoutSubscribeResponse>("/api/v1/billing/subscribe", {
      method: "POST",
      body: JSON.stringify({ plan_code: planCode }),
    });
    return res.data;
  },

  async createXenditPayment(invoiceId: string): Promise<{ payment_url?: string }> {
    const res = await apiClient<{ payment_url?: string }>(`/api/v1/billing/invoices/${invoiceId}/pay`, {
      method: "POST",
    });
    return res.data;
  },

  async uploadPaymentProof(invoiceId: string, file: File, amount: number) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("amount", String(amount));
    const res = await apiClient<unknown>(`/api/v1/billing/invoices/${invoiceId}/proof`, {
      method: "POST",
      body: formData,
    });
    return res.data;
  },
};
