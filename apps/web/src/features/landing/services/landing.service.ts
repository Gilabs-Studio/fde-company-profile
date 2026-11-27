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
    positioning: "Website, internal tools, dan pengembangan sederhana",
    capacityLabel: "1 task aktif",
    targetCustomer: "Website & internal tools ringan",
    defaultDescription:
      "Untuk website bisnis, landing page, internal tools ringan, dan penyesuaian bertahap dengan 1 slot pengerjaan aktif.",
    scopeNote:
      "Batasan scope: Khusus website, landing page, dan internal tools ringan. Tidak mencakup sistem bisnis custom kompleks, backup terkelola, atau maintenance operasional penuh.",
    features: [
      "Unlimited request backlog (1 task aktif dalam satu waktu)",
      "Website bisnis, landing page, dan internal tools ringan",
      "Estimasi 3 sampai 7 hari kerja per task ringan",
      "Repositori siap deploy, 100% code ownership milik klien",
    ],
    specs: [
      {
        label: "Request backlog",
        value: "Unlimited request backlog (antre sesuai prioritas)",
      },
      {
        label: "Batas pengerjaan aktif",
        value: "1 task aktif dalam satu waktu",
      },
      {
        label: "Estimasi pengerjaan",
        value: "3 sampai 7 hari kerja per task ringan",
      },
      {
        label: "Deployment",
        value: "Repositori siap deploy dan panduan pemasangan mandiri",
      },
      {
        label: "Code ownership",
        value: "100% source code dan repositori milik klien",
      },
      {
        label: "Infrastruktur & pihak ke-3",
        value: "Server, domain, dan API berbayar ditanggung klien",
      },
      {
        label: "Maintenance",
        value: "Perbaikan bug lewat antrean task aktif (tanpa backup/maintenance rutin)",
      },
      {
        label: "SLA & support",
        value: "Komunikasi portal asinkron, respons maks. 2 hari kerja",
      },
    ],
    ctaLabel: "Pilih Starter",
    ctaHref: "/checkout?plan=starter",
  },
  growth: {
    defaultName: "Growth",
    defaultPriceIDR: 7700000,
    positioning: "Custom applications, integrasi, dan business systems",
    capacityLabel: "2 task aktif paralel",
    targetCustomer: "Dashboard, CRM, inventory & integrasi API",
    isRecommended: true,
    defaultDescription:
      "Paket utama untuk bisnis yang membangun dashboard operasional, CRM, inventory, aplikasi internal, dan integrasi API.",
    scopeNote:
      "Cocok untuk: Dashboard manajemen, CRM, sistem inventory, aplikasi internal, serta integrasi payment gateway dan WhatsApp.",
    features: [
      "Unlimited request backlog (hingga 2 task aktif paralel)",
      "Dashboard, CRM, inventory, dan integrasi API pihak ketiga",
      "Dibantu deployment ke server atau cloud milik klien",
      "Perawatan rutin aplikasi berjalan, 100% code ownership",
    ],
    specs: [
      {
        label: "Request backlog",
        value: "Unlimited request backlog (antre sesuai prioritas)",
      },
      {
        label: "Batas pengerjaan aktif",
        value: "Hingga 2 task aktif secara paralel",
      },
      {
        label: "Estimasi pengerjaan",
        value: "Update progres rutin tiap 2 sampai 4 hari kerja",
      },
      {
        label: "Deployment",
        value: "Dibantu deployment ke server atau akun cloud milik klien",
      },
      {
        label: "Code ownership",
        value: "100% source code dan repositori milik klien",
      },
      {
        label: "Infrastruktur & pihak ke-3",
        value: "Server, domain, payment gateway, dan API pihak ke-3 ditanggung klien",
      },
      {
        label: "Maintenance",
        value: "Perawatan rutin, update dependensi, dan perbaikan bug aplikasi berjalan",
      },
      {
        label: "SLA & support",
        value: "Portal dan sinkronisasi berkala, respons maks. 1 hari kerja",
      },
    ],
    ctaLabel: "Pilih Growth",
    ctaHref: "/checkout?plan=growth",
  },
  scale: {
    defaultName: "Scale",
    defaultPriceIDR: 17000000,
    positioning: "ERP, multi-system development, dan kebutuhan engineering lebih besar",
    capacityLabel: "Hingga 4 task aktif paralel",
    targetCustomer: "ERP bertahap & multi-system",
    defaultDescription:
      "Kapasitas engineering lebih besar untuk pengembangan modul ERP bertahap, sinkronisasi multi-sistem, dan operasional kompleks.",
    scopeNote:
      "Catatan kapasitas: Menyediakan kapasitas paralel lebih tinggi (hingga 4 task aktif), bukan tim penuh waktu eksklusif untuk satu klien.",
    features: [
      "Unlimited request backlog (hingga 4 task aktif paralel)",
      "Pengembangan modul ERP bertahap dan integrasi multi-sistem",
      "Setup staging & produksi di infrastruktur milik klien",
      "Pemeliharaan berkelanjutan & jalur komunikasi prioritas",
    ],
    specs: [
      {
        label: "Request backlog",
        value: "Unlimited request backlog (antre sesuai prioritas)",
      },
      {
        label: "Batas pengerjaan aktif",
        value: "Hingga 4 task aktif paralel dengan kapasitas engineering lebih besar",
      },
      {
        label: "Estimasi pengerjaan",
        value: "Progres paralel dan rilis bertahap per sprint atau modul",
      },
      {
        label: "Deployment",
        value: "Setup staging dan produksi multi-environment di infrastruktur klien",
      },
      {
        label: "Code ownership",
        value: "100% source code dan repositori milik klien",
      },
      {
        label: "Infrastruktur & pihak ke-3",
        value: "Cloud, server, layanan API, dan perangkat pendukung ditanggung klien",
      },
      {
        label: "Maintenance",
        value: "Pemeliharaan berkelanjutan, optimasi performa, dan dukungan lintas modul",
      },
      {
        label: "SLA & support",
        value: "Jalur komunikasi prioritas & review arsitektur, respons hari kerja yang sama",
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
    positioning: meta.positioning,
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
        positioning: meta.positioning,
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
