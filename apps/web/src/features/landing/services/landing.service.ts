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
    capacityLabel: "1 task aktif",
    targetCustomer: "Semua jenis aplikasi, 1 task aktif",
    defaultDescription:
      "Bangun aplikasi atau fitur apa saja secara bertahap dengan 1 slot pengerjaan aktif.",
    scopeNote:
      "Semua jenis aplikasi & fitur tanpa batas cakupan. Pengerjaan berjalan 1 task aktif dalam satu waktu.",
    features: [
      "1 task aktif, unlimited request backlog",
      "Bebas request semua jenis aplikasi & fitur",
      "Estimasi progres 3-7 hari kerja per task",
      "100% source code milik klien",
    ],
    specs: [
      {
        label: "Cakupan",
        value: "Tidak terbatas - semua jenis aplikasi & fitur",
      },
      {
        label: "Kecepatan & kapasitas",
        value: "1 task aktif dalam satu waktu (3-7 hari kerja/task)",
      },
      {
        label: "Respons & support",
        value: "Portal asinkron, maks. 2 hari kerja",
      },
      {
        label: "Kepemilikan kode",
        value: "100% source code & repositori milik klien",
      },
    ],
    ctaLabel: "Pilih Starter",
    ctaHref: "/checkout?plan=starter",
  },
  growth: {
    defaultName: "Growth",
    defaultPriceIDR: 7700000,
    capacityLabel: "2 task aktif paralel",
    targetCustomer: "Semua jenis aplikasi, 2x lebih cepat",
    isRecommended: true,
    defaultDescription:
      "Kapasitas 2 task aktif paralel untuk pengembangan aplikasi dan fitur lebih cepat.",
    scopeNote:
      "Semua jenis aplikasi & fitur tanpa batas cakupan, dengan 2 slot pengerjaan paralel.",
    features: [
      "Hingga 2 task aktif paralel, unlimited request backlog",
      "Bebas request semua jenis aplikasi & fitur",
      "Update progres rutin tiap 2-4 hari kerja",
      "100% source code milik klien",
    ],
    specs: [
      {
        label: "Cakupan",
        value: "Tidak terbatas - semua jenis aplikasi & fitur",
      },
      {
        label: "Kecepatan & kapasitas",
        value: "2 task aktif paralel (update tiap 2-4 hari kerja)",
      },
      {
        label: "Respons & support",
        value: "Portal & sinkronisasi berkala, maks. 1 hari kerja",
      },
      {
        label: "Kepemilikan kode",
        value: "100% source code & repositori milik klien",
      },
    ],
    ctaLabel: "Pilih Growth",
    ctaHref: "/checkout?plan=growth",
  },
  scale: {
    defaultName: "Scale",
    defaultPriceIDR: 17000000,
    capacityLabel: "Hingga 4 task aktif paralel",
    targetCustomer: "Semua jenis aplikasi, kecepatan maksimal",
    defaultDescription:
      "Kapasitas hingga 4 task aktif paralel untuk eksekusi dan rilis fitur tercepat.",
    scopeNote:
      "Semua jenis aplikasi & fitur tanpa batas cakupan, dengan hingga 4 slot pengerjaan paralel.",
    features: [
      "Hingga 4 task aktif paralel, unlimited request backlog",
      "Bebas request semua jenis aplikasi & fitur",
      "Review arsitektur & jalur komunikasi prioritas",
      "100% source code milik klien",
    ],
    specs: [
      {
        label: "Cakupan",
        value: "Tidak terbatas - semua jenis aplikasi & fitur",
      },
      {
        label: "Kecepatan & kapasitas",
        value: "Hingga 4 task aktif paralel (rilis bertahap per sprint)",
      },
      {
        label: "Respons & support",
        value: "Jalur prioritas & review arsitektur, hari kerja sama",
      },
      {
        label: "Kepemilikan kode",
        value: "100% source code & repositori milik klien",
      },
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
    isRecommended: meta.isRecommended,
    scopeNote: meta.scopeNote,
    features: meta.features,
    specs: meta.specs,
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
        isRecommended: meta.isRecommended,
        scopeNote: meta.scopeNote,
        features: meta.features,
        specs: meta.specs,
        ctaLabel: meta.ctaLabel,
        ctaHref: meta.ctaHref,
      };
    });
  },

  async registerAccount(payload: { email: string; whatsapp: string; password: string }) {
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
