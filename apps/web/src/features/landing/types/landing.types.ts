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

export interface LandingPlanSpec {
  label: string;
  value: string;
}

export interface LandingPlan {
  code: LandingPlanCode;
  name: string;
  priceIDR: number;
  capacityLabel: string;
  targetCustomer: string;
  positioning: string;
  description: string;
  isRecommended?: boolean;
  scopeNote: string;
  features: string[];
  specs: LandingPlanSpec[];
  ctaLabel: string;
  ctaHref: string;
}

export interface CheckoutGuestRequest {
  email: string;
  whatsapp: string;
  password: string;
  plan_code: LandingPlanCode;
}

export interface CheckoutInvoice {
  id: string;
  number: string;
  total: number;
  status: string;
  due_date: string;
  period_start: string;
  period_end: string;
  xendit_invoice_url?: string;
}

export interface CheckoutSubscribeResponse {
  subscription: {
    id: string;
    org_id: string;
    status: string;
    current_period_start: string;
    current_period_end: string;
  };
  invoice: CheckoutInvoice;
  payment_url?: string;
  xendit_configured: boolean;
}
