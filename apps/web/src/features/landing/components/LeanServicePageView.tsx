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
  { href: "/blog", label: "Blog" },
  { href: "/mahasiswa", label: "Paket Mahasiswa" },
  { href: "/terms", label: "Syarat & Ketentuan" },
  { href: "/privacy", label: "Kebijakan Privasi" },
] as const;

/**
 * Clean, lean, minimalist editorial service page layout shared by
 * `/fde-indonesia` and `/daas-indonesia`: borderless tonal surfaces,
 * generous whitespace rhythm, left-aligned typography, and direct `/signup` flow.
 */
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

  const primaryHref = isAuthenticated ? "/dashboard" : content.hero.primaryCtaHref;
  const primaryLabel = isAuthenticated ? "Buka Dashboard" : content.hero.primaryCtaLabel;

  return (
    <div className="min-h-svh bg-background text-foreground flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      <LandingHeader
        headerSurface={headerSurface}
        positionMode="fixed"
        activePath={content.path}
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={onLogout}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full max-w-5xl mx-auto px-6 sm:px-10 pt-32 sm:pt-40 pb-24 space-y-24 sm:space-y-32"
      >
        {/* SECTION 1: Clean Left-Aligned Editorial Hero */}
        <section
          aria-labelledby={heroHeadingId}
          className="max-w-3xl space-y-7"
        >
          <h1
            id={heroHeadingId}
            className="landing-title-hero text-3xl sm:text-5xl text-foreground"
          >
            {content.hero.headlineLead}
            <span className="text-muted-foreground">
              {content.hero.headlineHighlight}
            </span>
            {content.hero.headlineTail ?? null}
          </h1>

          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl">
            {content.hero.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={primaryHref}
              className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-medium cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <span>{primaryLabel}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>

            <Link
              href={content.hero.secondaryCtaHref}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 px-5 py-2.5 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary-hover text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <span>{content.hero.secondaryCtaLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* SECTION 2: Borderless Tonal Comparison */}
        <section
          aria-labelledby={comparisonHeadingId}
          className="landing-deferred-section space-y-10"
        >
          <h2
            id={comparisonHeadingId}
            className="text-2xl sm:text-3xl font-normal tracking-tight text-foreground max-w-2xl text-balance"
          >
            {content.comparison.headingLead}
            <span className="text-muted-foreground">
              {content.comparison.headingHighlight}
            </span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 items-start">
            <div className="rounded-2xl bg-muted/70 p-7 sm:p-9 space-y-6">
              <h3 className="text-sm font-medium text-foreground">
                {content.comparison.gilabsColumnTitle}
              </h3>
              <ul className="space-y-5">
                {content.comparison.rows.map((row) => (
                  <li
                    key={row.topic}
                    className="flex items-start gap-3 text-sm text-muted-foreground leading-relaxed"
                  >
                    <Check
                      className="h-4 w-4 text-success shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-medium text-foreground">
                        {row.topic}.
                      </strong>{" "}
                      {row.gilabs}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-7 sm:p-9 space-y-6">
              <h3 className="text-sm font-medium text-muted-foreground">
                {content.comparison.traditionalColumnTitle}
              </h3>
              <ul className="space-y-5">
                {content.comparison.rows.map((row) => (
                  <li
                    key={row.topic}
                    className="flex items-start gap-3 text-sm text-muted-foreground leading-relaxed"
                  >
                    <X
                      className="h-4 w-4 text-text-subtle shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-medium text-foreground/80">
                        {row.topic}.
                      </strong>{" "}
                      {row.traditional}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* SECTION 3: Borderless Scope Grid & Real Proof Directory */}
        <section
          aria-labelledby={scopeHeadingId}
          className="landing-deferred-section space-y-14"
        >
          <h2
            id={scopeHeadingId}
            className="text-2xl sm:text-3xl font-normal tracking-tight text-foreground max-w-2xl text-balance"
          >
            {content.useCases.headingLead}
            <span className="text-muted-foreground">
              {content.useCases.headingHighlight}
            </span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-14 gap-y-10">
            {content.useCases.items.map((item, idx) => (
              <div key={item.title} className="space-y-2.5">
                <span className="block text-xs font-mono text-text-subtle tabular-nums">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <h3 className="text-base font-medium text-foreground">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
                {item.proofHref && item.proofLabel ? (
                  <Link
                    href={item.proofHref}
                    className="inline-flex items-center gap-1.5 min-h-11 text-sm text-foreground hover:text-muted-foreground transition-colors cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-focus-ring"
                  >
                    <span>{item.proofLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            ))}
          </div>

          <div className="space-y-5 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-medium text-foreground">
                {content.useCases.proofHeading}
              </h3>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
                <Link
                  href="/studi-kasus"
                  className="inline-flex items-center gap-1 min-h-11 hover:text-foreground transition-colors cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-focus-ring"
                >
                  <span>Semua studi kasus</span>
                  <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                </Link>
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-1 min-h-11 hover:text-foreground transition-colors cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-focus-ring"
                >
                  <span>Baca blog FDE</span>
                  <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {content.useCases.proofLinks.map((proof) => (
                <Link
                  key={proof.href}
                  href={proof.href}
                  className="group rounded-xl bg-muted/50 hover:bg-muted p-5 sm:p-6 flex items-start justify-between gap-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
                >
                  <div className="space-y-1.5">
                    <div className="text-sm font-medium text-foreground">
                      {proof.title}
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {proof.description}
                    </p>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 text-text-subtle group-hover:text-foreground shrink-0 mt-0.5 transition-colors"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: Borderless Pricing Summary */}
        <section
          aria-labelledby={pricingHeadingId}
          className="landing-deferred-section space-y-8"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <h2
              id={pricingHeadingId}
              className="text-2xl sm:text-3xl font-normal tracking-tight text-foreground max-w-xl text-balance"
            >
              {content.pricing.headingLead}
              <span className="text-muted-foreground">
                {content.pricing.headingHighlight}
              </span>
            </h2>
            <Link
              href={content.pricing.relatedPageLink.href}
              className="inline-flex items-center gap-1.5 min-h-11 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <span>{content.pricing.relatedPageLink.label}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {content.pricing.plans.map((plan) => (
              <div
                key={plan.code}
                className="rounded-xl bg-muted/55 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6"
              >
                <div className="space-y-0.5">
                  <div className="text-base font-medium text-foreground">
                    {plan.name}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {plan.capacity} · {plan.responseSla}
                  </p>
                </div>
                <div className="text-lg font-normal text-foreground tabular-nums shrink-0">
                  {formatIDR(plan.priceIDR)}
                  <span className="text-xs text-muted-foreground">/bln</span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-1 text-xs text-muted-foreground leading-relaxed max-w-2xl">
            <p>{content.pricing.footnote}</p>
            <p>{content.pricing.ownershipNote}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={primaryHref}
              className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-medium cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <span>{primaryLabel}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              href={content.pricing.pricingLink.href}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 px-5 py-2.5 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary-hover text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <span>{content.pricing.pricingLink.label}</span>
            </Link>
            <Link
              href={content.pricing.calculatorLink.href}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <span>{content.pricing.calculatorLink.label}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* SECTION 5: Asymmetric Borderless Native Details FAQ */}
        <section
          aria-labelledby={faqHeadingId}
          className="landing-deferred-section grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
        >
          <div className="lg:col-span-4">
            <h2
              id={faqHeadingId}
              className="text-2xl sm:text-3xl font-normal tracking-tight text-foreground text-balance"
            >
              {content.faq.headingLead}
              <span className="text-muted-foreground">
                {content.faq.headingHighlight}
              </span>
            </h2>
          </div>

          <div className="lg:col-span-8 space-y-2">
            {content.faq.items.map((item) => (
              <details
                key={item.question}
                className="group mahasiswa-faq-item rounded-xl bg-muted/45 hover:bg-muted/75 open:bg-muted/75 px-5 transition-colors"
              >
                <summary className="faq-summary min-h-11 py-4 flex items-center justify-between gap-4 text-sm font-medium text-foreground cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md">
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

      <footer className="py-10 max-w-5xl mx-auto px-6 sm:px-10 w-full flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md"
        >
          <LandingBrandLogo className="h-4" />
          <span>PT Griya Innovations Labs</span>
        </Link>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
          {LANDING_NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md"
            >
              {item.label}
            </Link>
          ))}
          {EXTRA_FOOTER_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </footer>
    </div>
  );
}
