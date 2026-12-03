import type * as React from "react";

export type LandingHeaderSurface = "hero" | "dark" | "light";

export interface HeroScrollRefs {
  shellRef: React.RefObject<HTMLDivElement | null>;
  stickyStageRef: React.RefObject<HTMLDivElement | null>;
  pinZoneRef: React.RefObject<HTMLDivElement | null>;
  showcaseBoxRef: React.RefObject<HTMLDivElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  heroInitialRef: React.RefObject<HTMLDivElement | null>;
  cueRef: React.RefObject<HTMLButtonElement | null>;
  desc0Ref: React.RefObject<HTMLParagraphElement | null>;
}

export interface LandingHeroSequenceState {
  refs: HeroScrollRefs;
  headerSurface: LandingHeaderSurface;
  reducedMotion: boolean;
  heroActive: boolean;
  showcaseInteractive: boolean;
  scrollToStoryStart: () => void;
}

export interface LandingWorkShowcaseState {
  trackRef: React.RefObject<HTMLDivElement | null>;
  stageRef: React.RefObject<HTMLDivElement | null>;
  setOrbitItemRef: (index: number) => (el: HTMLDivElement | null) => void;
  setVideoRef: (index: number) => (el: HTMLVideoElement | null) => void;
  activeIndex: number;
  reducedMotion: boolean;
  selectItem: (index: number) => void;
}

export interface LandingIndustriesState {
  activeIndex: number;
  previousIndex: number | null;
  selectIndustry: (index: number) => void;
}

export interface LandingStatementRevealState {
  trackRef: React.RefObject<HTMLDivElement | null>;
  setWordRef: (index: number) => (el: HTMLSpanElement | null) => void;
  reducedMotion: boolean;
}

export interface LandingHumanAiParallaxState {
  sectionRef: React.RefObject<HTMLElement | null>;
}

export interface LandingPricingParallaxState {
  industriesRef: React.RefObject<HTMLElement | null>;
  pricingRef: React.RefObject<HTMLElement | null>;
}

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
