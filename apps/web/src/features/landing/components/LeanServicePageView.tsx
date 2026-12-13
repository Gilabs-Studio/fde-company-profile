"use client";

import { ArrowRight, ArrowUpRight, Check, Plus, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { formatIDR } from "@/shared/lib/format";
import type { LandingHeaderSurface } from "../types/landing.types";
import type { LeanSeoPageContent } from "../utils/seoLandingPages.data";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { LANDING_NAV_LINKS, LandingHeader } from "./LandingHeader";

export interface LeanServicePageViewProps {
  content: LeanSeoPageContent;
  headerSurface: LandingHeaderSurface;
  isAuthenticated: boolean;
  user?: { name: string; email: string } | null;
  onLogout?: () => Promise<void> | void;
}

const EXTRA_FOOTER_LINKS = [
  { href: "/daas-indonesia", label: "DaaS Indonesia" },
  { href: "/fde-indonesia", label: "FDE Indonesia" },
  { href: "/kalkulator-biaya-software", label: "Kalkulator Biaya" },
  { href: "/mahasiswa", label: "Paket Mahasiswa" },
  { href: "/terms", label: "Syarat & Ketentuan" },
  { href: "/privacy", label: "Kebijakan Privasi" },
] as const;

export function LeanServicePageView({
  content,
  headerSurface,
  isAuthenticated,
  user,
  onLogout,
}: LeanServicePageViewProps) {
  const heroHeadingId = `${content.id}-hero-heading`;
  const comparisonHeadingId = `${content.id}-comparison-heading`;
  const scopeHeadingId = `${content.id}-scope-heading`;
  const pricingHeadingId = `${content.id}-pricing-heading`;
  const faqHeadingId = `${content.id}-faq-heading`;

  return (
    <div className="relative min-h-svh bg-background text-foreground flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      <div
        className="mahasiswa-ambient-bg fixed inset-0 pointer-events-none z-0"
        aria-hidden="true"
      />

      <LandingHeader
        headerSurface={headerSurface}
        positionMode="fixed"
        activePath={content.path}
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={onLogout}
      />

      <main id="main-content" tabIndex={-1} className="relative z-10 flex-1 w-full">
        {/* SECTION 1: Ultra-Lean Centered Hero */}
        <section
          aria-labelledby={heroHeadingId}
          className="w-full max-w-3xl mx-auto px-5 sm:px-8 pt-28 pb-16 sm:pt-36 sm:pb-20 flex flex-col items-center text-center gap-6"
        >
          <h1
            id={heroHeadingId}
            className="text-3xl sm:text-5xl font-normal tracking-tight text-foreground text-balance"
          >
            {content.hero.headlineLead}
            <span className="mahasiswa-text-highlight">
              {content.hero.headlineHighlight}
            </span>
            {content.hero.headlineTail ?? null}
          </h1>

          <p className="max-w-xl text-sm sm:text-base text-muted-foreground leading-relaxed">
            {content.hero.description}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href={content.hero.primaryCtaHref}
              className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-3 rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-normal cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <span>{content.hero.primaryCtaLabel}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>

            <Link
              href={content.hero.secondaryCtaHref}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <span>{content.hero.secondaryCtaLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* SECTION 2: Comparison / How It Works */}
        <section
          aria-labelledby={comparisonHeadingId}
          className="landing-deferred-section w-full max-w-3xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-8"
        >
          <h2
            id={comparisonHeadingId}
            className="text-2xl sm:text-4xl font-normal tracking-tight text-foreground text-center text-balance"
          >
            {content.comparison.headingLead}
            <span className="mahasiswa-text-highlight">
              {content.comparison.headingHighlight}
            </span>
          </h2>

          <div className="threads-container-raised p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-foreground">
                {content.comparison.gilabsColumnTitle}
              </h3>
              <ul className="space-y-4 text-sm text-foreground/90 leading-relaxed">
                {content.comparison.rows.map((row) => (
                  <li key={row.topic} className="flex items-start gap-2.5">
                    <Check
                      className="h-4 w-4 text-success shrink-0 mt-1"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-medium text-foreground">{row.topic}:</strong>{" "}
                      {row.gilabs}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-medium text-foreground">
                {content.comparison.traditionalColumnTitle}
              </h3>
              <ul className="space-y-4 text-sm text-muted-foreground leading-relaxed">
                {content.comparison.rows.map((row) => (
                  <li key={row.topic} className="flex items-start gap-2.5">
                    <X
                      className="h-4 w-4 text-muted-foreground shrink-0 mt-1"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-medium text-foreground/85">{row.topic}:</strong>{" "}
                      {row.traditional}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* SECTION 3: Scope & Real Proof */}
        <section
          aria-labelledby={scopeHeadingId}
          className="landing-deferred-section w-full max-w-3xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-8"
        >
          <h2
            id={scopeHeadingId}
            className="text-2xl sm:text-4xl font-normal tracking-tight text-foreground text-center text-balance"
          >
            {content.useCases.headingLead}
            <span className="mahasiswa-text-highlight">
              {content.useCases.headingHighlight}
            </span>
          </h2>

          <div className="threads-container-raised divide-y divide-border">
            {content.useCases.items.map((item) => (
              <div key={item.title} className="p-6 sm:px-8 sm:py-6 space-y-2">
                <h3 className="text-sm sm:text-base font-medium text-foreground">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
                {item.proofHref && item.proofLabel && (
                  <Link
                    href={item.proofHref}
                    className="inline-flex items-center gap-1.5 min-h-11 text-sm text-foreground hover:text-muted-foreground transition-colors cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-focus-ring"
                  >
                    <span>{item.proofLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-medium text-foreground">
              {content.useCases.proofHeading}
            </h3>

            <div className="threads-container-raised divide-y divide-border">
              {content.useCases.proofLinks.map((proof) => (
                <Link
                  key={proof.href}
                  href={proof.href}
                  className="group flex items-start justify-between gap-4 min-h-11 p-5 sm:px-7 hover:bg-surface-sunken/60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-sm font-medium text-foreground group-hover:text-foreground">
                      {proof.title}
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {proof.description}
                    </p>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 text-muted-foreground group-hover:text-foreground shrink-0 mt-0.5 transition-colors"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <Link
                href="/studi-kasus"
                className="inline-flex items-center gap-1.5 min-h-11 hover:text-foreground transition-colors cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                <span>Lihat semua studi kasus</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </Link>
              <Link
                href="/cara-kerja"
                className="inline-flex items-center gap-1.5 min-h-11 hover:text-foreground transition-colors cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                <span>Lihat alur kerja lengkap</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* SECTION 4: Transparent Pricing Summary */}
        <section
          aria-labelledby={pricingHeadingId}
          className="landing-deferred-section w-full max-w-3xl mx-auto px-5 sm:px-8 py-12 space-y-6"
        >
          <h2
            id={pricingHeadingId}
            className="text-2xl sm:text-4xl font-normal tracking-tight text-foreground text-center text-balance"
          >
            {content.pricing.headingLead}
            <span className="mahasiswa-text-highlight">
              {content.pricing.headingHighlight}
            </span>
          </h2>

          <div className="threads-container-raised divide-y divide-border">
            {content.pricing.plans.map((plan) => (
              <div
                key={plan.code}
                className="p-5 sm:px-7 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6"
              >
                <div className="space-y-1">
                  <div className="text-sm sm:text-base font-medium text-foreground">
                    {plan.name}
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {plan.capacity} · {plan.responseSla}
                  </p>
                </div>
                <div className="text-base sm:text-lg font-normal text-foreground tabular-nums shrink-0">
                  {formatIDR(plan.priceIDR)}
                  <span className="text-xs text-muted-foreground">/bln</span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 text-xs text-muted-foreground leading-relaxed">
            <p>{content.pricing.footnote}</p>
            <p>{content.pricing.ownershipNote}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={content.pricing.pricingLink.href}
              className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-normal cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <span>{content.pricing.pricingLink.label}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>

            <Link
              href={content.pricing.calculatorLink.href}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <span>{content.pricing.calculatorLink.label}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          <div className="pt-2 border-t border-border/60">
            <Link
              href={content.pricing.relatedPageLink.href}
              className="inline-flex items-center gap-2 min-h-11 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <span>{content.pricing.relatedPageLink.label}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* SECTION 5: Native Details FAQ */}
        <section
          aria-labelledby={faqHeadingId}
          className="landing-deferred-section w-full max-w-3xl mx-auto px-5 sm:px-8 pt-8 pb-20 space-y-8"
        >
          <h2
            id={faqHeadingId}
            className="text-2xl sm:text-4xl font-normal tracking-tight text-foreground text-center text-balance"
          >
            {content.faq.headingLead}
            <span className="mahasiswa-text-highlight">
              {content.faq.headingHighlight}
            </span>
          </h2>

          <div className="threads-container-raised px-6 divide-y divide-border">
            {content.faq.items.map((item) => (
              <details key={item.question} className="group mahasiswa-faq-item">
                <summary className="faq-summary min-h-11 py-5 flex items-center justify-between gap-4 text-sm font-medium text-foreground cursor-pointer hover:text-foreground/85 transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring rounded-lg">
                  <span>{item.question}</span>
                  <Plus
                    className="faq-plus h-4 w-4 text-muted-foreground shrink-0"
                    aria-hidden="true"
                  />
                </summary>
                <p className="pb-5 pr-6 text-sm text-muted-foreground leading-relaxed">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative z-10 py-8 max-w-5xl mx-auto px-5 sm:px-8 w-full flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-4 border-t border-border/50">
        <Link
          href="/"
          className="inline-flex items-center gap-2 min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-lg"
        >
          <LandingBrandLogo className="h-4" />
          <span>PT Griya Innovations Labs</span>
        </Link>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
          {LANDING_NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-lg"
            >
              {item.label}
            </Link>
          ))}
          {EXTRA_FOOTER_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-lg"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </footer>
    </div>
  );
}
