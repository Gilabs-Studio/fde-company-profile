export type LandingPlanCode = "starter" | "growth" | "scale";

export interface ApiPublicPlan {
  id: string;
  code: string;
  name: string;
  price_idr: number;
  active_slots: number;
  description: string;
  is_active: boolean;
}

export interface LandingPlan {
  code: LandingPlanCode;
  name: string;
  priceIDR: number;
  capacityLabel: string;
  targetCustomer: string;
  description: string;
  features: string[];
  ctaLabel: string;
  ctaHref: string;
}
