"use client";

import * as React from "react";
import { ArrowDown, ArrowRight, MessageCircle, Plus, RotateCcw } from "lucide-react";
import { Link } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { formatIDR } from "@/shared/lib/format";
import {
  SOFTWARE_ADDON_FLAG_OPTIONS,
  SOFTWARE_CALCULATOR_BENCHMARKS,
  SOFTWARE_CALCULATOR_CONTENT,
  SOFTWARE_DURATION_OPTIONS,
  SOFTWARE_PROJECT_KIND_OPTIONS,
  type SoftwareCostCalculatorState,
} from "../utils/softwareCalculator.data";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { LANDING_NAV_LINKS, LandingHeader } from "./LandingHeader";

export interface SoftwareCostCalculatorViewProps {
  state: SoftwareCostCalculatorState;
  isAuthenticated: boolean;
  user?: { name: string; email: string } | null;
  onLogout?: () => Promise<void> | void;
}

export function SoftwareCostCalculatorView({
  state,
  isAuthenticated,
  user,
  onLogout,
}: SoftwareCostCalculatorViewProps) {
  const { input, comparison } = state;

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
        headerSurface={state.headerSurface}
        positionMode="fixed"
        activePath="/kalkulator-biaya-software"
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={onLogout}
      />

      <main id="main-content" tabIndex={-1} className="relative z-10 flex-1 w-full">
        {/* SECTION 1: Ultra-Lean Centered Hero */}
        <section
          aria-labelledby="calculator-hero-heading"
          className="w-full max-w-3xl mx-auto px-5 sm:px-8 pt-28 pb-12 text-center space-y-5"
        >
          <h1
            id="calculator-hero-heading"
            className="text-3xl sm:text-5xl font-normal tracking-tight text-foreground text-balance"
          >
            {SOFTWARE_CALCULATOR_CONTENT.hero.headlineLead}
            <span className="mahasiswa-text-highlight">
              {SOFTWARE_CALCULATOR_CONTENT.hero.headlineHighlight}
            </span>
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl mx-auto">
            {SOFTWARE_CALCULATOR_CONTENT.hero.description}
          </p>

          <div className="pt-1">
            <a
              href="#kalkulator"
              className="inline-flex items-center gap-1.5 min-h-11 px-3 rounded-xl text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <span>{SOFTWARE_CALCULATOR_CONTENT.hero.scrollCtaLabel}</span>
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* SECTION 2: Interactive Calculator Workspace */}
        <section
          id="kalkulator"
          aria-label="Kalkulator estimasi biaya software"
          className="w-full max-w-3xl mx-auto px-5 sm:px-8 pb-16 space-y-6 scroll-mt-24"
        >
          {/* Input Panel */}
          <div className="threads-container-raised p-6 sm:p-8 space-y-6">
            {/* Fieldset 1: Jenis software */}
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-foreground">
                Jenis software yang dibutuhkan
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SOFTWARE_PROJECT_KIND_OPTIONS.map((option) => {
                  const checked = input.projectKind === option.id;
                  return (
                    <label
                      key={option.id}
                      className={cn(
                        "threads-container rounded-xl flex items-start gap-3 min-h-11 px-4 py-3 text-sm cursor-pointer transition-colors focus-within:outline-2 focus-within:outline-focus-ring",
                        checked
                          ? "border-foreground text-foreground"
                          : "text-muted-foreground hover:border-border-strong"
                      )}
                    >
                      <input
                        type="radio"
                        name="projectKind"
                        value={option.id}
                        checked={checked}
                        onChange={() => state.setProjectKind(option.id)}
                        className="mt-1 h-4 w-4 accent-primary cursor-pointer shrink-0"
                      />
                      <span className="space-y-0.5">
                        <span className="block font-medium text-foreground">
                          {option.label}
                        </span>
                        <span className="block text-xs text-muted-foreground leading-relaxed">
                          {option.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Field 2: Jumlah fitur / modul inti */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="calc-modules"
                  className="text-sm font-medium text-foreground"
                >
                  Jumlah fitur atau modul inti
                </label>
                <span
                  data-testid="calculator-module-count"
                  className="text-sm font-medium text-foreground tabular-nums"
                >
                  {input.moduleCount} modul
                </span>
              </div>
              <input
                id="calc-modules"
                type="range"
                min={SOFTWARE_CALCULATOR_BENCHMARKS.minModuleCount}
                max={SOFTWARE_CALCULATOR_BENCHMARKS.maxModuleCount}
                step={1}
                value={input.moduleCount}
                onChange={(event) =>
                  state.setModuleCount(Number(event.target.value))
                }
                className="w-full min-h-11 accent-primary cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                <span>
                  {SOFTWARE_CALCULATOR_BENCHMARKS.minModuleCount} modul
                </span>
                <span>
                  {SOFTWARE_CALCULATOR_BENCHMARKS.maxModuleCount} modul
                </span>
              </div>
            </div>

            {/* Fieldset 3: Durasi pengembangan & pemeliharaan */}
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-foreground">
                Target waktu pengerjaan (makin cepat butuh kapasitas paralel lebih besar)
              </legend>
              <div className="grid grid-cols-3 gap-3">
                {SOFTWARE_DURATION_OPTIONS.map((option) => {
                  const checked = input.durationMonths === option.months;
                  return (
                    <label
                      key={option.months}
                      className={cn(
                        "threads-container rounded-xl flex items-center justify-center gap-2 min-h-11 px-3 py-2.5 text-sm cursor-pointer transition-colors focus-within:outline-2 focus-within:outline-focus-ring",
                        checked
                          ? "border-foreground text-foreground font-medium"
                          : "text-muted-foreground hover:border-border-strong"
                      )}
                    >
                      <input
                        type="radio"
                        name="durationMonths"
                        value={option.months}
                        checked={checked}
                        onChange={() => state.setDurationMonths(option.months)}
                        className="h-4 w-4 accent-primary cursor-pointer shrink-0"
                      />
                      <span className="tabular-nums">{option.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Fieldset 4: Kebutuhan tambahan */}
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-foreground">
                Kebutuhan tambahan
              </legend>
              <div className="space-y-2.5">
                {SOFTWARE_ADDON_FLAG_OPTIONS.map((option) => {
                  const checked = input[option.key];
                  return (
                    <label
                      key={option.key}
                      className={cn(
                        "threads-container rounded-xl flex items-start gap-3 min-h-11 px-4 py-3 text-sm cursor-pointer transition-colors focus-within:outline-2 focus-within:outline-focus-ring",
                        checked
                          ? "border-foreground text-foreground"
                          : "text-muted-foreground hover:border-border-strong"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => state.toggleOption(option.key)}
                        className="mt-1 h-4 w-4 accent-primary cursor-pointer shrink-0"
                      />
                      <span className="space-y-0.5">
                        <span className="block font-medium text-foreground">
                          {option.label}
                        </span>
                        <span className="block text-xs text-muted-foreground leading-relaxed">
                          {option.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>

          {/* Live Result Panel */}
          <div
            aria-live="polite"
            className="threads-container-raised p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <h2
                  data-testid="calculator-recommended-plan"
                  className="text-xl sm:text-2xl font-normal tracking-tight text-foreground"
                >
                  Rekomendasi: Paket {comparison.recommendedPlanName}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {comparison.recommendedPlanReason}
                </p>
                <p className="text-xs text-muted-foreground">
                  Kapasitas {comparison.recommendedPlanCapacity}. Estimasi 1-7
                  hari kerja per tugas*. 100% kepemilikan source code dan server.
                </p>
              </div>

              <div className="sm:text-right shrink-0 space-y-0.5">
                <p
                  data-testid="calculator-monthly-price"
                  className="text-2xl sm:text-3xl font-normal text-foreground tabular-nums"
                >
                  {formatIDR(comparison.gilabsMonthlyIDR)}
                  <span className="text-sm text-muted-foreground">/bln</span>
                </p>
                <p
                  data-testid="calculator-total-price"
                  className="text-xs text-muted-foreground tabular-nums"
                >
                  Total {input.durationMonths} bulan:{" "}
                  {formatIDR(comparison.gilabsTotalIDR)}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href={comparison.recommendedPlanCheckoutHref}
                className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                <span>Lanjut ke Checkout</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>

              <a
                href={state.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-xl border border-border bg-surface-sunken hover:border-border-strong text-sm text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Diskusikan Hasil di WhatsApp</span>
              </a>
            </div>

            {/* 3-Row Transparent Comparison */}
            <div className="border-t border-border pt-6 space-y-4">
              <h3 className="text-sm font-medium text-foreground">
                Perbandingan estimasi untuk {input.durationMonths} bulan
              </h3>

              <div className="divide-y divide-border">
                {/* Row 1: GiLabs Official */}
                <div className="py-4 first:pt-0 space-y-1">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                    <span className="text-sm font-medium text-foreground">
                      Langganan GiLabs ({comparison.recommendedPlanName}) -
                      Harga resmi
                    </span>
                    <span className="text-base font-medium text-foreground tabular-nums">
                      {formatIDR(comparison.gilabsTotalIDR)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {comparison.gilabsBreakdown}
                  </p>
                </div>

                {/* Row 2: In-House Market Reference */}
                <div className="py-4 space-y-1">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                    <span className="text-sm font-medium text-foreground">
                      Referensi Rekrut In-House - Estimasi pasar
                    </span>
                    <span className="text-base text-foreground tabular-nums">
                      {formatIDR(comparison.inHouseTotalIDR)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {comparison.inHouseBreakdown}
                  </p>
                  <p className="text-xs text-success tabular-nums">
                    {comparison.estimatedSavingsVsInHouseIDR > 0
                      ? `Potensi lebih hemat ${formatIDR(comparison.estimatedSavingsVsInHouseIDR)} dibanding rekrut in-house.`
                      : "Biaya mendekati estimasi rekrut in-house pada durasi ini."}
                  </p>
                </div>

                {/* Row 3: Software House Project Reference */}
                <div className="py-4 last:pb-0 space-y-1">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                    <span className="text-sm font-medium text-foreground">
                      Referensi Proyek Software House - Kisaran pasar
                    </span>
                    <span className="text-base text-foreground tabular-nums">
                      {formatIDR(comparison.agencyFixedTotalIDR)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {comparison.agencyBreakdown}
                  </p>
                  <p
                    className={cn(
                      "text-xs tabular-nums",
                      comparison.estimatedSavingsVsAgencyIDR > 0
                        ? "text-success"
                        : "text-muted-foreground"
                    )}
                  >
                    {comparison.estimatedSavingsVsAgencyIDR > 0
                      ? `Potensi lebih hemat ${formatIDR(comparison.estimatedSavingsVsAgencyIDR)} dibanding kisaran proyek lepas.`
                      : `Kisaran proyek sekali jadi sekitar ${formatIDR(Math.abs(comparison.estimatedSavingsVsAgencyIDR))} lebih rendah jika tidak ada pengembangan fitur lanjutan selama ${input.durationMonths} bulan.`}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-border pt-4 flex justify-end">
              <button
                type="button"
                onClick={state.resetDefaults}
                className="inline-flex items-center gap-2 min-h-11 px-4 py-2 rounded-xl text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset ke default</span>
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 3: Assumptions & Transparency */}
        <section
          aria-labelledby="calculator-assumptions-heading"
          className="landing-deferred-section w-full max-w-3xl mx-auto px-5 sm:px-8 py-12 space-y-6"
        >
          <h2
            id="calculator-assumptions-heading"
            className="text-2xl sm:text-4xl font-normal tracking-tight text-foreground text-center text-balance"
          >
            {SOFTWARE_CALCULATOR_CONTENT.assumptionsHeadingLead}
            <span className="mahasiswa-text-highlight">
              {SOFTWARE_CALCULATOR_CONTENT.assumptionsHeadingHighlight}
            </span>
          </h2>

          <div className="threads-container-raised p-6 sm:p-8 space-y-5">
            <ul className="space-y-3 text-sm text-muted-foreground leading-relaxed">
              {SOFTWARE_CALCULATOR_CONTENT.assumptions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>

            <div className="border-t border-border pt-5 flex flex-wrap items-center gap-3 text-sm">
              <Link
                href="/daas-indonesia"
                className="inline-flex items-center min-h-11 px-4 py-2 rounded-xl border border-border bg-surface-sunken hover:border-border-strong text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                Pelajari layanan DaaS Indonesia
              </Link>
              <Link
                href="/fde-indonesia"
                className="inline-flex items-center min-h-11 px-4 py-2 rounded-xl border border-border bg-surface-sunken hover:border-border-strong text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                Pelajari Forward-Deployed Engineering
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center min-h-11 px-4 py-2 rounded-xl border border-border bg-surface-sunken hover:border-border-strong text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                Lihat detail harga resmi
              </Link>
            </div>
          </div>
        </section>

        {/* SECTION 4: FAQ */}
        <section
          id="faq"
          aria-labelledby="calculator-faq-heading"
          className="landing-deferred-section w-full max-w-3xl mx-auto px-5 sm:px-8 pt-8 pb-20 space-y-8"
        >
          <h2
            id="calculator-faq-heading"
            className="text-2xl sm:text-4xl font-normal tracking-tight text-foreground text-center text-balance"
          >
            {SOFTWARE_CALCULATOR_CONTENT.faqHeadingLead}
            <span className="mahasiswa-text-highlight">
              {SOFTWARE_CALCULATOR_CONTENT.faqHeadingHighlight}
            </span>
          </h2>

          <div className="threads-container-raised px-6 divide-y divide-border">
            {SOFTWARE_CALCULATOR_CONTENT.faqItems.map((item) => (
              <details key={item.question} className="group mahasiswa-faq-item">
                <summary className="faq-summary min-h-11 py-5 flex items-center justify-between gap-4 text-sm font-medium text-foreground cursor-pointer hover:text-foreground/85 transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring">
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
          className="inline-flex items-center gap-2 min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-xl"
        >
          <LandingBrandLogo className="h-4" />
          <span>PT Griya Innovations Labs</span>
        </Link>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
          {LANDING_NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-xl"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/daas-indonesia"
            className="inline-flex items-center min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-xl"
          >
            DaaS Indonesia
          </Link>
          <Link
            href="/fde-indonesia"
            className="inline-flex items-center min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-xl"
          >
            FDE Indonesia
          </Link>
          <Link
            href="/kalkulator-biaya-software"
            aria-current="page"
            className="inline-flex items-center min-h-11 text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-xl"
          >
            Kalkulator Biaya
          </Link>
          <Link
            href="/blog"
            className="inline-flex items-center min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-xl"
          >
            Blog
          </Link>
          <Link
            href="/mahasiswa"
            className="inline-flex items-center min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-xl"
          >
            Paket Mahasiswa
          </Link>
          <Link
            href="/terms"
            className="inline-flex items-center min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-xl"
          >
            Syarat &amp; Ketentuan
          </Link>
          <Link
            href="/privacy"
            className="inline-flex items-center min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-xl"
          >
            Kebijakan Privasi
          </Link>
        </div>
      </footer>
    </div>
  );
}
