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

export type IndustrySlug =
  | "fnb"
  | "retail"
  | "distribusi-logistik"
  | "jasa-profesional"
  | "manufaktur"
  | "pendidikan-kesehatan"
  | "properti-konstruksi";

export type IndustryPinPosition =
  | "top-left"
  | "center-left"
  | "center-right"
  | "top-right"
  | "bottom-right";

export type IndustryMetricTone = "default" | "success" | "warning" | "danger";

export interface IndustryTelemetryRow {
  label: string;
  value: string;
  tone?: IndustryMetricTone;
}

export interface IndustryApproachPillar {
  number: "01" | "02" | "03";
  icon: "plug" | "layers" | "shield";
  title: string;
  description: string;
}

export interface IndustryScenarioCase {
  id: string;
  tabLabel: string;
  pinTitle: string;
  pinSubtitle: string;
  pinPosition: IndustryPinPosition;
  cardTitle: string;
  cardAmount: string;
  leftLabel: string;
  leftValue: string;
  rightLabel: string;
  rightValue: string;
  rightTone?: IndustryMetricTone;
  resultLabel: string;
  resultTone: "success" | "warning" | "info";
  note: string;
}

export interface IndustryScenarioRow {
  id: string;
  moduleTag: string;
  title: string;
  description: string;
  proofNote: string;
  imageSrc: string;
  imageAlt: string;
  cases: ReadonlyArray<IndustryScenarioCase>;
}

export interface IndustryFaqItem {
  question: string;
  answer: string;
}

export interface IndustryDetailData {
  id: IndustrySlug;
  name: string;
  shortSubtitle: string;
  showcaseCaption: string;
  showcaseImageSrc: string;
  showcaseImageAlt: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroLede: string;
  heroImageSrc: string;
  heroImageAlt: string;
  heroPinPosition: IndustryPinPosition;
  heroPeekTitle: string;
  heroPeekRows: ReadonlyArray<IndustryTelemetryRow>;
  heroPeekBadge: string;
  approachHeading: string;
  approachPillars: ReadonlyArray<IndustryApproachPillar>;
  scenariosHeading: string;
  scenariosSubheading: string;
  scenarios: ReadonlyArray<IndustryScenarioRow>;
  extraCapabilitiesTitle: string;
  extraCapabilities: ReadonlyArray<string>;
  faqs: ReadonlyArray<IndustryFaqItem>;
  marqueeTagline: string;
  ctaHeadline: string;
  ctaDescription: string;
  metaTitle: string;
  metaDescription: string;
}

export type IndustryMediaStage = 0 | 1 | 2 | 3 | 4 | 5;

export interface IndustryMediaSlotState {
  stage: IndustryMediaStage;
  caseIndex: number;
  /** 0..1 eased count progress for hero row 0 or scenario cardAmount */
  countA: number;
  /** 0..1 eased count progress for hero row 1 or scenario leftValue */
  countB: number;
  /** 0..1 eased count progress for hero row 2 or scenario rightValue */
  countC: number;
}

export interface IndustryPageState {
  lightSectionRef: React.RefObject<HTMLElement | null>;
  scenariosStageRef: React.RefObject<HTMLDivElement | null>;
  headerSurface: LandingHeaderSurface;
  reducedMotion: boolean;
  activeScenarioIndex: number;
  activeScenarioSlot: IndustryMediaSlotState;
  setScenarioStepRef: (index: number) => (el: HTMLElement | null) => void;
  setCurtainLayerRef: (index: number) => (el: HTMLDivElement | null) => void;
  openFaqIndex: number | null;
  hoveredOtherIndustry: IndustrySlug | null;
  toggleFaq: (index: number) => void;
  setHoveredOtherIndustry: (slug: IndustrySlug | null) => void;
  scrollToApproach: () => void;
}

export interface LandingIndustriesState {
  activeIndex: number;
  previousIndex: number | null;
  selectIndustry: (index: number) => void;
  cardRef: React.RefObject<HTMLAnchorElement | null>;
  parallaxStageRef: React.RefObject<HTMLDivElement | null>;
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

export type CaraKerjaStepId = "form" | "queue" | "workspace" | "delivery";

export type CaraKerjaPreviewStyle = "clean" | "modern";

export type CaraKerjaWorkspaceTab = "list" | "gantt";

export type CaraKerjaDeliveryTab = "assets" | "apps";

export type CaraKerjaSubBeat = 0 | 1 | 2 | 3;

export type CaraKerjaHeroSlot = "center" | "top" | "bottom";

export interface CaraKerjaSimulationState {
  stageRef: React.RefObject<HTMLDivElement | null>;
  lightSectionRef: React.RefObject<HTMLElement | null>;
  walkthroughTrackRef: React.RefObject<HTMLDivElement | null>;
  heroStackRef: React.RefObject<HTMLDivElement | null>;
  heroCueWrapRef: React.RefObject<HTMLDivElement | null>;
  setHeroVideoRef: (index: number) => (el: HTMLVideoElement | null) => void;
  headerSurface: LandingHeaderSurface;
  heroStackIndex: number;
  getHeroSlot: (index: number) => CaraKerjaHeroSlot;
  selectHeroCard: (index: number) => void;
  setHeroHovered: (hovered: boolean) => void;
  activeStepIndex: number;
  activeStep: CaraKerjaStepId;
  subBeat: CaraKerjaSubBeat;
  reducedMotion: boolean;
  cursorClicking: boolean;
  pressedTargetId: string | null;
  typedDescription: string;
  isTyping: boolean;
  extraFeatureAdded: boolean;
  previewStyle: CaraKerjaPreviewStyle;
  formSubmitted: boolean;
  fdeConfirmed: boolean;
  priorityPromoted: boolean;
  slotActive: boolean;
  workspaceTab: CaraKerjaWorkspaceTab;
  completedFeaturesCount: 1 | 2 | 3;
  releaseApproved: boolean;
  deliveryTab: CaraKerjaDeliveryTab;
  zipDownloaded: boolean;
  appLiveHealthy: boolean;
  openFaqIndex: number | null;
  toggleFaq: (index: number) => void;
  selectStep: (index: number, scrollToStep?: boolean) => void;
  scrollToTheater: () => void;
}

export interface AboutUsPageState {
  storyTrackRef: React.RefObject<HTMLDivElement | null>;
  storyFrameRef: React.RefObject<HTMLDivElement | null>;
  storyImgWrapRef: React.RefObject<HTMLDivElement | null>;
  storyScrimRef: React.RefObject<HTMLDivElement | null>;
  setBeatRef: (index: number) => (el: HTMLElement | null) => void;
  headerSurface: LandingHeaderSurface;
  reducedMotion: boolean;
  activeBeatIndex: number;
}

export type MahasiswaProjectType = "crud-web" | "dynamic-landing";

export type MahasiswaAddonId = "walkthrough" | "extra-module";

export interface MahasiswaAddonOption {
  id: MahasiswaAddonId;
  title: string;
  priceIDR: number;
}

export interface MahasiswaBriefFormValues {
  name: string;
  campus: string;
  projectType: MahasiswaProjectType;
  summary: string;
  addons: MahasiswaAddonId[];
}

export interface MahasiswaBriefFieldErrors {
  name?: string;
  campus?: string;
  summary?: string;
}

export interface MahasiswaPageState {
  headerSurface: LandingHeaderSurface;
  values: MahasiswaBriefFormValues;
  errors: MahasiswaBriefFieldErrors;
  totalEstimateIDR: number;
  whatsappUrl: string;
  quickWhatsappUrl: string;
  lastSubmittedUrl: string | null;
  nameRef: React.RefObject<HTMLInputElement | null>;
  campusRef: React.RefObject<HTMLInputElement | null>;
  summaryRef: React.RefObject<HTMLTextAreaElement | null>;
  setField: <K extends keyof MahasiswaBriefFormValues>(
    field: K,
    value: MahasiswaBriefFormValues[K]
  ) => void;
  toggleAddon: (addonId: MahasiswaAddonId) => void;
  validateField: (field: keyof MahasiswaBriefFieldErrors) => void;
  handleSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}

export type LinktreeIconKind =
  | "whatsapp"
  | "growgi"
  | "salesview"
  | "gilabs"
  | "instagram"
  | "tiktok"
  | "linkedin";

export interface LinktreeLinkItem {
  id: string;
  title: string;
  subtitle?: string;
  href: string;
  external: boolean;
  icon: LinktreeIconKind;
  featured?: boolean;
  imageSrc?: string;
  imageAlt?: string;
}

export interface LinktreeSocialItem {
  id: string;
  label: string;
  href: string;
  external: boolean;
  icon: LinktreeIconKind;
}

export interface LinktreePageState {
  copied: boolean;
  shareStatusText: string;
  handleShare: () => Promise<void>;
}

export type CaseStudySlug =
  | "salesview-erp-distributor-pos-crm"
  | "crm-pharmaceutical-healthcare-ai"
  | "fiber-monitoring-proyek-lapangan"
  | "sitama-manajemen-magang-polines"
  | "erp-distribusi-multi-gudang-referensi"
  | "pos-hpp-multi-outlet-fnb-referensi";

export type CaseStudyKind = "real" | "reference";

export type CaseStudyCategory =
  | "all"
  | "erp-inventory"
  | "crm-ai"
  | "operations-pos"
  | "education-portal";

export interface CaseStudyScreenshot {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
}

export interface CaseStudyModuleGroup {
  title: string;
  items: ReadonlyArray<string>;
}

export interface CaseStudyDeliveredScope {
  label: string;
  value: string;
  detail: string;
}

export interface CaseStudyFaqItem {
  question: string;
  answer: string;
}

export interface CaseStudyData {
  slug: CaseStudySlug;
  kind: CaseStudyKind;
  kindLabel: "Implementasi Nyata" | "Skenario Referensi";
  category: Exclude<CaseStudyCategory, "all">;
  categoryLabel: string;
  industrySlug: IndustrySlug;
  industryName: string;
  clientLabel: string;
  title: string;
  shortTitle: string;
  summary: string;
  metaTitle: string;
  metaDescription: string;
  publishedAt: string;
  updatedAt: string;
  keywords: ReadonlyArray<string>;
  referenceDisclaimer?: string;
  businessContext: string;
  challenges: ReadonlyArray<string>;
  solutionOverview: string;
  modules: ReadonlyArray<CaseStudyModuleGroup>;
  deliveredScope: ReadonlyArray<CaseStudyDeliveredScope>;
  technologies: ReadonlyArray<string>;
  screenshots: ReadonlyArray<CaseStudyScreenshot>;
  faqs: ReadonlyArray<CaseStudyFaqItem>;
}

export interface CaseStudiesPageState {
  headerSurface: LandingHeaderSurface;
  selectedCategory: CaseStudyCategory;
  setSelectedCategory: (category: CaseStudyCategory) => void;
  filteredStudies: ReadonlyArray<CaseStudyData>;
  openFaqIndex: number | null;
  toggleFaq: (index: number) => void;
}

export interface CaseStudyDetailPageState {
  headerSurface: LandingHeaderSurface;
  activeImageIndex: number;
  selectImage: (index: number) => void;
  openFaqIndex: number | null;
  toggleFaq: (index: number) => void;
}
