"use client";

import * as React from "react";
import { ArrowDown } from "lucide-react";
import { Link } from "@/i18n/routing";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import type {
  IndustryDetailData,
  IndustryMediaSlotState,
  IndustryPageState,
  IndustryScenarioCase,
  IndustryTelemetryRow,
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

const DEFAULT_MEDIA_SLOT: IndustryMediaSlotState = {
  stage: 0,
  caseIndex: 0,
  countA: 0,
  countB: 0,
  countC: 0,
};

function HeroPeekCardContent({
  title,
  rows,
  slot,
}: {
  title: string;
  rows: ReadonlyArray<IndustryTelemetryRow>;
  slot: IndustryMediaSlotState;
}) {
  return (
    <>
      <p className="text-xs font-medium text-foreground pb-2.5 border-b border-border/80">
        {title}
      </p>
      <dl className="pt-2.5 space-y-2 text-xs">
        {rows.map((row, rowIdx) => {
          const progress =
            rowIdx === 0 ? slot.countA : rowIdx === 1 ? slot.countB : slot.countC;
          return (
            <div
              key={row.label}
              data-reveal-at={String(rowIdx + 2)}
              className="ind-anim-slot flex items-baseline justify-between gap-4"
            >
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd
                data-tone={row.tone ?? "default"}
                className="ind-metric-val font-medium text-right"
              >
                {formatAnimatedMetric(row.value, progress)}
              </dd>
            </div>
          );
        })}
      </dl>
    </>
  );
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
 * clean typography (two-tier display heading), instant LQIP progressive photos,
 * inner scroll-driven parallax, micro-animations, and zero decorative badges/eyebrows.
 */
export function IndustryView({
  industry,
  state,
  isAuthenticated,
  user,
  onLogout,
}: IndustryViewProps) {
  const headlineWords = industry.heroHeadline.split(/\s+/);
  const heroSlot = state.mediaSlots[0] ?? DEFAULT_MEDIA_SLOT;

  return (
    <div className="landing-root relative min-h-screen bg-background text-foreground flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      {/* Persistent subtle silk curtain backdrop matching LandingView */}
      <div className="ind-hero-stuck-bg fixed inset-0 pointer-events-none z-0 opacity-20" aria-hidden="true">
        <ProgressiveImage
          src="/images/black_silk_curtain_bg.webp"
          alt=""
          width={1376}
          height={768}
          fetchPriority="high"
          decoding="sync"
          wrapperClassName="h-full w-full"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-linear-to-b from-background/60 via-background/90 to-background" />
      </div>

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
        {/* SECTION 1: Minimalist Two-Tier Editorial Hero + Instant LQIP Parallax Photo */}
        <section
          aria-labelledby="industry-hero-heading"
          className="ind-hero-section relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 space-y-12"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
            <div className="lg:col-span-7 space-y-1">
              <p className="ind-hero-display text-foreground">
                {industry.name}
              </p>
              <h1
                id="industry-hero-heading"
                className="ind-hero-display text-muted-foreground"
              >
                {headlineWords.map((word, idx) => (
                  <React.Fragment key={`${industry.id}-w-${idx}`}>
                    <span
                      data-stagger={String(Math.min(idx, 15))}
                      className="ind-hero-word"
                    >
                      {word}
                    </span>
                    {idx < headlineWords.length - 1 ? " " : null}
                  </React.Fragment>
                ))}
              </h1>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {industry.heroLede}
              </p>

              <button
                type="button"
                onClick={state.scrollToApproach}
                className="ind-hero-action cursor-pointer"
              >
                <span>Lihat apa yang kami bangun</span>
                <ArrowDown
                  className="ind-hero-action-arrow h-4 w-4"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* Parallax Hero Media Stage + Stepped Telemetry Choreography */}
          <div
            className="ind-media-stage space-y-4"
            data-stage={String(heroSlot.stage)}
          >
            <div
              ref={state.setMediaRef(0)}
              data-media-slot="0"
              className="ind-hero-media ind-parallax-frame"
            >
              <div className="ind-parallax-inner">
                <ProgressiveImage
                  src={industry.heroImageSrc}
                  alt={industry.heroImageAlt}
                  width={1000}
                  height={625}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  wrapperClassName="w-full h-full"
                  className="ind-parallax-img"
                />
              </div>
              <div className="ind-hero-scrim" aria-hidden="true" />

              <div
                className="ind-pin-anchor"
                data-pin-pos={industry.heroPinPosition}
                data-reveal-at="5"
                aria-hidden="true"
              >
                <span className="ind-pin-dot" />
              </div>

              {/* Desktop Minimal Telemetry Card (Title + 3 Counting Rows) */}
              <div
                className="hidden md:block ind-peek-card ind-hero-peek-pos"
                aria-live="polite"
              >
                <HeroPeekCardContent
                  title={industry.heroPeekTitle}
                  rows={industry.heroPeekRows}
                  slot={heroSlot}
                />
              </div>
            </div>

            {/* Mobile Telemetry Card */}
            <div className="md:hidden ind-peek-card" aria-live="polite">
              <HeroPeekCardContent
                title={industry.heroPeekTitle}
                rows={industry.heroPeekRows}
                slot={heroSlot}
              />
            </div>
          </div>
        </section>

        {/* SECTION 2: Light Editorial Sheet (Clean 3-Column Approach + Interactive Scenarios + Capabilities) */}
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
            <div id="pendekatan" className="space-y-12 scroll-mt-24">
              <h2 className="landing-title-grid2 text-3xl sm:text-4xl text-foreground">
                {industry.scenariosHeading}
              </h2>

              <div className="space-y-16 sm:space-y-20">
                {industry.scenarios.map((scenario, rowIndex) => {
                  const slot = state.mediaSlots[rowIndex + 1] ?? DEFAULT_MEDIA_SLOT;
                  const activeCaseIndex = slot.caseIndex % scenario.cases.length;
                  const activeCase =
                    scenario.cases[activeCaseIndex] ?? scenario.cases[0];

                  return (
                    <article
                      key={scenario.id}
                      data-reverse={rowIndex % 2 === 1 ? "true" : "false"}
                      className="ind-scenario-row ind-scroll-reveal"
                    >
                      {/* Media Stage + Stepped In-View Choreography (Empty -> Card -> Counting -> Dot -> Status) */}
                      <div
                        className="ind-scenario-media-col ind-media-stage space-y-3"
                        data-stage={String(slot.stage)}
                      >
                        <div
                          ref={state.setMediaRef(rowIndex + 1)}
                          data-media-slot={String(rowIndex + 1)}
                          className="ind-scenario-media ind-parallax-frame"
                        >
                          <div className="ind-parallax-inner">
                            <ProgressiveImage
                              src={scenario.imageSrc}
                              alt={scenario.imageAlt}
                              width={1000}
                              height={625}
                              loading="lazy"
                              decoding="async"
                              wrapperClassName="w-full h-full"
                              className="ind-parallax-img"
                            />
                          </div>
                          <div className="ind-scenario-scrim" aria-hidden="true" />

                          {/* Contextual Moving Pin */}
                          <div
                            key={`pin-${activeCase.id}`}
                            className="ind-pin-anchor"
                            data-pin-pos={activeCase.pinPosition}
                            data-reveal-at="4"
                            aria-hidden="true"
                          >
                            <span className="ind-pin-dot" />
                            <div className="ind-pin-tag">
                              <span className="font-medium">
                                {activeCase.pinTitle}
                              </span>
                            </div>
                          </div>

                          {/* Desktop Minimalist Comparison Card */}
                          <div className="hidden sm:block ind-case-slot">
                            <div
                              key={`desk-${activeCase.id}`}
                              className="ind-case-card"
                              aria-live="polite"
                            >
                              <ScenarioCaseCardContent
                                activeCase={activeCase}
                                cases={scenario.cases}
                                activeCaseIndex={activeCaseIndex}
                                slot={slot}
                                valueSizeClass="text-lg"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Mobile Comparison Card */}
                        <div className="sm:hidden">
                          <div
                            key={`mob-${activeCase.id}`}
                            className="ind-case-card"
                            aria-live="polite"
                          >
                            <ScenarioCaseCardContent
                              activeCase={activeCase}
                              cases={scenario.cases}
                              activeCaseIndex={activeCaseIndex}
                              slot={slot}
                              valueSizeClass="text-base"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Scenario Editorial Explanation: Only Title + Description */}
                      <div className="ind-scenario-copy-col space-y-4">
                        <h3 className="landing-title-longform text-2xl sm:text-3xl text-foreground">
                          {scenario.title}
                        </h3>
                        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                          {scenario.description}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {/* Extra Capabilities Hairline Grid (No numeric prefixes) */}
            <div className="space-y-8 border-t border-border pt-14">
              <h2 className="landing-title-grid2 text-2xl sm:text-3xl text-foreground">
                {industry.extraCapabilitiesTitle}
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-4">
                {industry.extraCapabilities.map((item) => (
                  <li
                    key={item}
                    className="ind-capability-item py-3 border-b border-border/80 text-sm text-foreground leading-snug"
                  >
                    {item}
                  </li>
                ))}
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
          <Link href="/pricing" className="hover:text-foreground transition-colors cursor-pointer">
            Pricing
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
