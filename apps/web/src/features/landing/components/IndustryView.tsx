"use client";

import * as React from "react";
import {
  ArrowDown,
  Award,
  BarChart3,
  Building2,
  CalendarCheck,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  Layers,
  Monitor,
  Package,
  ScanBarcode,
  ShieldCheck,
  Truck,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import type {
  IndustryDetailData,
  IndustryMediaSlotState,
  IndustryPageState,
  IndustryScenarioCase,
} from "../types/landing.types";
import { formatAnimatedMetric } from "../utils/numberCount.utils";
import { EditorialFaqSection } from "./EditorialFaqSection";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { LANDING_NAV_LINKS, LandingHeader } from "./LandingHeader";

export interface IndustryViewProps {
  industry: IndustryDetailData;
  state: IndustryPageState;
  isAuthenticated: boolean;
  user?: { name: string; email: string } | null;
  onLogout?: () => Promise<void> | void;
}

const FALLBACK_CAPABILITY_ICONS: ReadonlyArray<LucideIcon> = [
  Clock,
  Award,
  Monitor,
  ClipboardCheck,
  FileSpreadsheet,
  BarChart3,
  Layers,
  ShieldCheck,
];

function updateButtonFillOrigin(e: React.PointerEvent<HTMLButtonElement>) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const maxX = Math.max(x, rect.width - x);
  const maxY = Math.max(y, rect.height - y);
  const radius = Math.hypot(maxX, maxY) + 2;

  el.style.setProperty("--fill-x", `${x}px`);
  el.style.setProperty("--fill-y", `${y}px`);
  el.style.setProperty("--fill-r", `${radius}px`);
}

function getCapabilityIcon(label: string, index: number): LucideIcon {
  const lower = label.toLowerCase();
  if (/shift|jadwal|absensi|waktu|durasi|timesheet/.test(lower)) return Clock;
  if (/loyalty|member|promo|voucher|poin/.test(lower)) return Award;
  if (/display|kds|dashboard|portal|monitor/.test(lower)) return Monitor;
  if (/audit|checklist|inspeksi|qc|kualitas|kebersihan|kepatuhan/.test(lower)) {
    return ClipboardCheck;
  }
  if (/faktur|jurnal|akuntansi|invoice|tagihan|biaya|kalkulator|harga|rab/.test(lower)) {
    return FileSpreadsheet;
  }
  if (/performa|laporan|analitik|margin|perbandingan/.test(lower)) return BarChart3;
  if (/kirim|armada|rute|ekspedisi|logistik|distribusi|fleet/.test(lower)) return Truck;
  if (/barcode|qr|sku|stok|gudang|inventori|batch|lot/.test(lower)) return ScanBarcode;
  if (/cabang|proyek|properti|unit|outlet|gedung|konstruksi/.test(lower)) return Building2;
  if (/mesin|maintenance|perawatan|bengkel|alat|produksi/.test(lower)) return Wrench;
  if (/tim|kru|karyawan|pasien|siswa|dokter|klien|pelanggan/.test(lower)) return Users;
  if (/katering|event|booking|reservasi|janji|penjadwalan/.test(lower)) {
    return CalendarCheck;
  }
  if (/paket|bundling|supplier|pembelian|pengadaan/.test(lower)) return Package;
  return FALLBACK_CAPABILITY_ICONS[index % FALLBACK_CAPABILITY_ICONS.length];
}

function ScenarioCaseCardContent({
  activeCase,
  cases,
  activeCaseIndex,
  slot,
  valueSizeClass,
}: {
  activeCase: IndustryScenarioCase;
  cases: ReadonlyArray<IndustryScenarioCase>;
  activeCaseIndex: number;
  slot: IndustryMediaSlotState;
  valueSizeClass: "text-lg" | "text-base";
}) {
  return (
    <>
      <div className="flex items-baseline justify-between gap-3 pb-2.5 border-b border-border/70">
        <p className="text-xs font-medium text-foreground truncate">
          {activeCase.cardTitle}
        </p>
        <span className="ind-metric-val text-xs text-muted-foreground shrink-0">
          {formatAnimatedMetric(activeCase.cardAmount, slot.countA)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 py-3">
        <div data-reveal-at="2" className="ind-anim-slot space-y-1 min-w-0">
          <p className="text-xs text-muted-foreground truncate">
            {activeCase.leftLabel}
          </p>
          <p className={`ind-metric-val ${valueSizeClass} font-medium text-foreground`}>
            {formatAnimatedMetric(activeCase.leftValue, slot.countB)}
          </p>
        </div>
        <div data-reveal-at="3" className="ind-anim-slot space-y-1 min-w-0">
          <p className="text-xs text-muted-foreground truncate">
            {activeCase.rightLabel}
          </p>
          <p
            data-tone={activeCase.rightTone ?? "default"}
            className={`ind-metric-val ${valueSizeClass} font-medium text-foreground`}
          >
            {formatAnimatedMetric(activeCase.rightValue, slot.countC)}
          </p>
        </div>
      </div>

      <div data-reveal-at="5" className="ind-anim-slot space-y-1 pt-2 border-t border-border/70">
        <div className="flex items-center justify-between gap-2">
          <p className="ind-result-status" data-tone={activeCase.resultTone}>
            {activeCase.resultLabel}
          </p>
          {cases.length > 1 && (
            <span className="ind-case-dots" aria-hidden="true">
              {cases.map((caseItem, caseIdx) => (
                <span
                  key={caseItem.id}
                  className="ind-case-dot"
                  data-active={caseIdx === activeCaseIndex ? "true" : "false"}
                />
              ))}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {activeCase.note}
        </p>
      </div>
    </>
  );
}

/**
 * Minimalist editorial `/industry` and `/industry/[slug]` page view:
 * full-bleed parallax hero without overlay animations, sticky left-centered
 * blur-crossfade showcase with stepped scenario choreography, and a hairline
 * boxed icon grid for extra capabilities.
 */
export function IndustryView({
  industry,
  state,
  isAuthenticated,
  user,
  onLogout,
}: IndustryViewProps) {
  const activeScenario =
    industry.scenarios[state.activeScenarioIndex] ?? industry.scenarios[0];
  const activeCaseIndex =
    state.activeScenarioSlot.caseIndex % activeScenario.cases.length;
  const activeCase =
    activeScenario.cases[activeCaseIndex] ?? activeScenario.cases[0];
  return (
    <div className="landing-root relative min-h-svh bg-background text-foreground flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      <LandingHeader
        headerSurface={state.headerSurface}
        positionMode="fixed"
        activePath="/industry"
        activeIndustrySlug={industry.id}
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={onLogout}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col">
        {/* SECTION 1: Full-Bleed Parallax Hero (No Animated Overlay Elements) */}
        <section
          aria-labelledby="industry-hero-heading"
          className="ind-hero-full ind-parallax-frame relative z-10"
        >
          <div className="ind-parallax-inner" aria-hidden="true">
            <ProgressiveImage
              src={industry.heroImageSrc}
              alt={industry.heroImageAlt}
              width={1600}
              height={900}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              wrapperClassName="w-full h-full"
              className="ind-parallax-img"
            />
          </div>
          <div className="ind-hero-full-scrim" aria-hidden="true" />

          <div className="ind-hero-full-content">
            <div className="ind-hero-full-top space-y-2">
              <p className="text-sm font-medium tracking-wide text-foreground/75">
                {industry.name}
              </p>
              <h1
                id="industry-hero-heading"
                className="ind-hero-display text-foreground"
              >
                {industry.heroHeadline}
              </h1>
            </div>

            <div className="ind-hero-full-bottom">
              <p className="text-sm sm:text-base text-foreground/85 leading-relaxed">
                {industry.heroLede}
              </p>
              <button
                type="button"
                onClick={state.scrollToApproach}
                onPointerEnter={updateButtonFillOrigin}
                onPointerLeave={updateButtonFillOrigin}
                className="landing-btn-curtain inline-flex items-center justify-center min-h-11 px-7 py-3 rounded-full text-sm font-normal cursor-pointer"
              >
                <span className="landing-fill-base">
                  <span>Lihat apa yang kami bangun</span>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="landing-fill-ink" aria-hidden="true">
                  <span>Lihat apa yang kami bangun</span>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 2: Light Editorial Sheet */}
        <section
          ref={state.lightSectionRef}
          data-light-section="true"
          className="landing-surface-white faq-curtain-upper relative z-20 w-full py-16 sm:py-24"
        >
          <div className="w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 space-y-20 sm:space-y-24">
            {/* Minimalist 3-Column Approach */}
            <div className="space-y-10">
              <h2 className="landing-title-grid2 text-3xl sm:text-4xl text-foreground max-w-3xl">
                {industry.approachHeading}
              </h2>

              <ol className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-border pt-10">
                {industry.approachPillars.map((pillar) => (
                  <li
                    key={pillar.number}
                    className="ind-scroll-reveal space-y-3"
                  >
                    <span className="inline-block font-mono text-xs text-muted-foreground">
                      {pillar.number}
                    </span>
                    <h3 className="text-lg font-normal text-foreground leading-snug">
                      {pillar.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {pillar.description}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            {/* Interactive Workflow Scenarios */}
            <div id="pendekatan" className="space-y-10 scroll-mt-24">
              <h2 className="landing-title-grid2 text-3xl sm:text-4xl text-foreground">
                {industry.scenariosHeading}
              </h2>

              <div
                ref={state.scenariosStageRef}
                className="ind-scenarios-stage"
              >
                {/* Left Sticky Centered Image Showcase with Blur Crossfade, Parallax, & Stepped Choreography */}
                <div className="ind-scenarios-sticky-col">
                  <div
                    className="ind-scenarios-frame ind-media-stage"
                    data-stage={String(state.activeScenarioSlot.stage)}
                  >
                    {industry.scenarios.map((scenario, idx) => (
                      <div
                        key={scenario.id}
                        ref={state.setCurtainLayerRef(idx)}
                        data-curtain-index={String(idx)}
                        data-active={
                          state.activeScenarioIndex === idx ? "true" : "false"
                        }
                        className="ind-curtain-layer"
                        aria-hidden={state.activeScenarioIndex !== idx}
                      >
                        <div className="ind-curtain-parallax-inner">
                          <ProgressiveImage
                            src={scenario.imageSrc}
                            alt={scenario.imageAlt}
                            width={1000}
                            height={750}
                            loading={idx === 0 ? "eager" : "lazy"}
                            decoding="async"
                            wrapperClassName="w-full h-full"
                            className="ind-parallax-img"
                          />
                        </div>
                      </div>
                    ))}
                    <div className="ind-scenario-scrim" aria-hidden="true" />

                    {/* Contextual Pulsing Pin */}
                    <div
                      key={`pin-${activeCase.id}`}
                      className="ind-pin-anchor"
                      data-pin-pos={activeCase.pinPosition}
                      data-reveal-at="4"
                      aria-hidden="true"
                    >
                      <span className="ind-pin-dot" />
                      <div className="ind-pin-tag">
                        <span className="font-medium">{activeCase.pinTitle}</span>
                      </div>
                    </div>

                    {/* Desktop Comparison Card */}
                    <div className="ind-case-slot">
                      <div
                        key={`desk-${activeCase.id}`}
                        className="ind-case-card"
                        aria-live="polite"
                      >
                        <ScenarioCaseCardContent
                          activeCase={activeCase}
                          cases={activeScenario.cases}
                          activeCaseIndex={activeCaseIndex}
                          slot={state.activeScenarioSlot}
                          valueSizeClass="text-lg"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Normal Scrollable Scenario Copy */}
                <div className="ind-scenarios-copy-col">
                  {industry.scenarios.map((scenario, idx) => (
                    <article
                      key={scenario.id}
                      ref={state.setScenarioStepRef(idx)}
                      data-scenario-index={String(idx)}
                      data-active={
                        state.activeScenarioIndex === idx ? "true" : "false"
                      }
                      className="ind-scenario-step"
                    >
                      {/* Mobile Stacked Image */}
                      <div className="ind-scenario-mobile-media ind-parallax-frame">
                        <div className="ind-parallax-inner">
                          <ProgressiveImage
                            src={scenario.imageSrc}
                            alt={scenario.imageAlt}
                            width={1000}
                            height={750}
                            loading="lazy"
                            decoding="async"
                            wrapperClassName="w-full h-full"
                            className="ind-parallax-img"
                          />
                        </div>
                      </div>

                      <div className="ind-scenario-step-inner">
                        <h3 className="landing-title-longform text-2xl sm:text-3xl text-foreground">
                          {scenario.title}
                        </h3>
                        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                          {scenario.description}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>

            {/* Extra Capabilities Hairline Grid (No numeric prefixes) */}
            <div className="space-y-8 border-t border-border pt-14">
              <h2 className="landing-title-grid2 text-2xl sm:text-3xl text-foreground">
                {industry.extraCapabilitiesTitle}
              </h2>
              <ul className="ind-cap-grid">
                {industry.extraCapabilities.map((item, idx) => {
                  const Icon = getCapabilityIcon(item, idx);
                  return (
                    <li key={item} className="ind-cap-cell">
                      <Icon
                        className="ind-cap-icon"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span className="text-sm text-foreground leading-relaxed">
                        {item}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>

        {/* SECTION 3: Dark Minimal FAQ Accordion with Under-Curtain Parallax Reveal */}
        <EditorialFaqSection
          items={industry.faqs}
          openIndex={state.openFaqIndex}
          onToggle={state.toggleFaq}
          heading="Pertanyaan umum."
          headingId="industry-faq-heading"
          idPrefix={`ind-faq-panel-${industry.id}`}
        />
      </main>

      {/* Minimal Footer */}
      <footer className="relative z-10 py-10 max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 w-full flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-4 border-t border-border/40">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 hover:text-foreground transition-colors cursor-pointer"
        >
          <LandingBrandLogo className="h-5" />
          <span>PT Griya Innovations Labs</span>
        </Link>
        <div className="flex flex-wrap items-center justify-center md:justify-end gap-x-6 gap-y-2">
          {LANDING_NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              {item.label}
            </Link>
          ))}
          <Link href="/daas-indonesia" className="hover:text-foreground transition-colors cursor-pointer">
            DaaS Indonesia
          </Link>
          <Link href="/fde-indonesia" className="hover:text-foreground transition-colors cursor-pointer">
            FDE Indonesia
          </Link>
          <Link href="/kalkulator-biaya-software" className="hover:text-foreground transition-colors cursor-pointer">
            Kalkulator Biaya
          </Link>
          <Link href="/terms" className="hover:text-foreground transition-colors cursor-pointer">
            Syarat &amp; Ketentuan
          </Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors cursor-pointer">
            Kebijakan Privasi
          </Link>
        </div>
      </footer>
    </div>
  );
}
