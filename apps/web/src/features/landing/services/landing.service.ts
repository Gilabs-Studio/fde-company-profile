import { apiClient } from "@/shared/lib/apiClient";
import type { ApiPublicPlan, LandingPlan, LandingPlanCode } from "../types/landing.types";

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
    defaultDescription: "Untuk UMKM dan bisnis kecil yang membutuhkan pengembangan aplikasi bertahap.",
    capacityLabel: "1 task aktif",
    targetCustomer: "UMKM dan bisnis kecil",
    features: [
      "Unlimited request backlog",
      "Satu task aktif pada satu waktu",
      "Feature development dan bug fixing",
      "Dukungan frontend dan backend sesuai scope",
      "Deployment untuk aplikasi yang dikerjakan",
      "Security dan production checklist dasar",
    ],
    ctaLabel: "Mulai Starter",
    ctaHref: "/login?plan=starter",
  },
  growth: {
    defaultName: "Growth",
    defaultPriceIDR: 7700000,
    defaultDescription: "Untuk bisnis berkembang dan startup dengan kebutuhan integrasi dan iterasi cepat.",
    capacityLabel: "2 task aktif",
    targetCustomer: "Bisnis berkembang dan startup",
    features: [
      "Unlimited request backlog",
      "Hingga dua task aktif sesuai kapasitas tim",
      "Frontend dan backend development",
      "API dan third-party integration",
      "Dukungan UI/UX sesuai kapasitas",
      "Deployment, maintenance, dan prioritas SLA lebih tinggi",
    ],
    ctaLabel: "Mulai Growth",
    ctaHref: "/login?plan=growth",
  },
  scale: {
    defaultName: "Scale",
    defaultPriceIDR: 17000000,
    defaultDescription: "Untuk perusahaan dan startup dengan kebutuhan engineering berkelanjutan.",
    capacityLabel: "Engineering pod",
    targetCustomer: "Perusahaan & startup berkelanjutan",
    features: [
      "Unlimited request backlog",
      "Kapasitas engineering pod sesuai kontrak",
      "Product discovery dan technical planning",
      "Pengembangan beberapa modul secara paralel",
      "Architecture, DevOps, dan security improvement",
      "Delivery planning dan koordinasi berkala",
    ],
    ctaLabel: "Konsultasi Scale",
    ctaHref: "/login?plan=scale",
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
        capacityLabel:
          code === "scale"
            ? meta.capacityLabel
            : `${live?.active_slots ?? (code === "starter" ? 1 : 2)} task aktif`,
        targetCustomer: meta.targetCustomer,
        description: live?.description || meta.defaultDescription,
        features: meta.features,
        ctaLabel: meta.ctaLabel,
        ctaHref: meta.ctaHref,
      };
    });
  },
};
