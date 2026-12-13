"use client";

import * as React from "react";
import { ArrowDown, Check, MessageCircle, Plus, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { formatIDR } from "@/shared/lib/format";
import type { MahasiswaPageState, MahasiswaProjectType } from "../types/landing.types";
import {
  MAHASISWA_ADDON_OPTIONS,
  MAHASISWA_CONTENT,
  MAHASISWA_PROJECT_TYPE_LABELS,
} from "../utils/mahasiswa.data";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { LANDING_NAV_LINKS, LandingHeader } from "./LandingHeader";

export interface MahasiswaViewProps {
  state: MahasiswaPageState;
  isAuthenticated: boolean;
  user?: { name: string; email: string } | null;
  onLogout?: () => Promise<void> | void;
}

const PROJECT_TYPES: ReadonlyArray<MahasiswaProjectType> = ["crud-web", "dynamic-landing"];

/**
 * Super-compact, minimalist `/mahasiswa` vertical landing view:
 * clean semantic ambient gradient, max 2 font styles per section, boilerplate
 * threads-container cards, Gen-Z copywriting, and WhatsApp brief conversion.
 */
export function MahasiswaView({
  state,
  isAuthenticated,
  user,
  onLogout,
}: MahasiswaViewProps) {
  const nameErrorId = React.useId();
  const campusErrorId = React.useId();
  const summaryErrorId = React.useId();

  return (
    <div className="relative min-h-svh bg-background text-foreground flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      {/* Soft ambient semantic gradient wash */}
      <div className="mahasiswa-ambient-bg fixed inset-0 pointer-events-none z-0" aria-hidden="true" />

      <LandingHeader
        headerSurface={state.headerSurface}
        positionMode="fixed"
        activePath="/mahasiswa"
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={onLogout}
      />

      <main id="main-content" tabIndex={-1} className="relative z-10 flex-1 w-full">
        {/* SECTION 1: Ultra-Lean Centered Hero */}
        <section
          aria-labelledby="mahasiswa-hero-heading"
          className="min-h-svh w-full max-w-3xl mx-auto px-5 sm:px-8 pt-24 pb-12 flex flex-col items-center justify-center text-center gap-6"
        >
          <h1
            id="mahasiswa-hero-heading"
            className="text-3xl sm:text-5xl font-normal tracking-tight text-foreground text-balance"
          >
            {MAHASISWA_CONTENT.hero.headlineLead}
            <span className="mahasiswa-text-highlight">
              {MAHASISWA_CONTENT.hero.headlineHighlight}
            </span>
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-lg">
            {MAHASISWA_CONTENT.hero.description}
          </p>

          <a
            href={state.quickWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mahasiswa-pill-shadow inline-flex items-center justify-center gap-2 min-h-11 px-7 py-3 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-normal cursor-pointer transition-colors"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{MAHASISWA_CONTENT.hero.ctaLabel}</span>
          </a>

          <a
            href="#scope"
            className="inline-flex items-center gap-1.5 min-h-11 px-3 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <span>Lihat scope Rp300rb</span>
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </section>

        {/* SECTION 2: Scope & Batasan */}
        <section
          id="scope"
          aria-labelledby="mahasiswa-scope-heading"
          className="landing-deferred-section w-full max-w-3xl mx-auto px-5 sm:px-8 py-16 sm:py-20 space-y-8 scroll-mt-20"
        >
          <h2
            id="mahasiswa-scope-heading"
            className="text-2xl sm:text-4xl font-normal tracking-tight text-foreground text-center text-balance"
          >
            Cukup <span className="mahasiswa-text-highlight">Rp300 ribu</span> sekali bayar.
          </h2>

          <div className="threads-container-raised p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-foreground">Termasuk di paket</h3>
              <ul className="space-y-3 text-sm text-foreground/90 leading-relaxed">
                {MAHASISWA_CONTENT.includedItems.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-success shrink-0 mt-1" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-medium text-foreground">Batasan scope</h3>
              <ul className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                {MAHASISWA_CONTENT.excludedItems.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <X
                      className="h-4 w-4 text-muted-foreground shrink-0 mt-1"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* SECTION 3: Brief WhatsApp Form */}
        <section
          id="kirim-brief"
          aria-labelledby="mahasiswa-brief-heading"
          className="landing-deferred-section w-full max-w-3xl mx-auto px-5 sm:px-8 py-16 sm:py-20 space-y-8 scroll-mt-20"
        >
          <h2
            id="mahasiswa-brief-heading"
            className="text-2xl sm:text-4xl font-normal tracking-tight text-foreground text-center text-balance"
          >
            Kirim brief, <span className="mahasiswa-text-highlight">lanjut di WA.</span>
          </h2>

          <form
            onSubmit={state.handleSubmit}
            noValidate
            className="threads-container-raised p-6 sm:p-8 space-y-6"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="mahasiswa-name"
                  className="block text-sm text-foreground"
                >
                  Nama Lengkap
                </label>
                <input
                  ref={state.nameRef}
                  id="mahasiswa-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  placeholder="Contoh: Naufal Pratama"
                  value={state.values.name}
                  onChange={(e) => state.setField("name", e.target.value)}
                  onBlur={() => state.validateField("name")}
                  aria-invalid={Boolean(state.errors.name)}
                  aria-describedby={state.errors.name ? nameErrorId : undefined}
                  className={cn(
                    "w-full min-h-11 rounded-xl border bg-surface-sunken px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-focus-ring",
                    state.errors.name ? "border-destructive" : "border-border"
                  )}
                />
                {state.errors.name && (
                  <p id={nameErrorId} role="alert" className="text-xs text-destructive">
                    {state.errors.name}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="mahasiswa-campus"
                  className="block text-sm text-foreground"
                >
                  Asal Kampus / Prodi
                </label>
                <input
                  ref={state.campusRef}
                  id="mahasiswa-campus"
                  name="campus"
                  type="text"
                  autoComplete="organization"
                  required
                  placeholder="Contoh: Informatika UNDIP"
                  value={state.values.campus}
                  onChange={(e) => state.setField("campus", e.target.value)}
                  onBlur={() => state.validateField("campus")}
                  aria-invalid={Boolean(state.errors.campus)}
                  aria-describedby={state.errors.campus ? campusErrorId : undefined}
                  className={cn(
                    "w-full min-h-11 rounded-xl border bg-surface-sunken px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-focus-ring",
                    state.errors.campus ? "border-destructive" : "border-border"
                  )}
                />
                {state.errors.campus && (
                  <p id={campusErrorId} role="alert" className="text-xs text-destructive">
                    {state.errors.campus}
                  </p>
                )}
              </div>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm text-foreground">Jenis Project</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PROJECT_TYPES.map((typeKey) => {
                  const checked = state.values.projectType === typeKey;
                  return (
                    <label
                      key={typeKey}
                      className={cn(
                        "threads-container flex items-center gap-3 min-h-11 px-3.5 py-2.5 text-sm cursor-pointer transition-colors",
                        checked
                          ? "border-foreground text-foreground"
                          : "text-muted-foreground hover:border-border-strong"
                      )}
                    >
                      <input
                        type="radio"
                        name="projectType"
                        value={typeKey}
                        checked={checked}
                        onChange={() => state.setField("projectType", typeKey)}
                        className="h-4 w-4 accent-primary cursor-pointer shrink-0"
                      />
                      <span>{MAHASISWA_PROJECT_TYPE_LABELS[typeKey]}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-sm text-foreground">Add-on Opsional</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MAHASISWA_ADDON_OPTIONS.map((addon) => {
                  const isSelected = state.values.addons.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={cn(
                        "threads-container flex items-center justify-between gap-3 min-h-11 px-3.5 py-2.5 text-sm cursor-pointer transition-colors",
                        isSelected
                          ? "border-foreground text-foreground"
                          : "text-muted-foreground hover:border-border-strong"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => state.toggleAddon(addon.id)}
                          className="h-4 w-4 accent-primary cursor-pointer shrink-0"
                        />
                        <span>{addon.title}</span>
                      </span>
                      <span className="tabular-nums text-muted-foreground shrink-0">
                        +{formatIDR(addon.priceIDR)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <label htmlFor="mahasiswa-summary" className="block text-sm text-foreground">
                Ide Web &amp; Target Deadline
              </label>
              <textarea
                ref={state.summaryRef}
                id="mahasiswa-summary"
                name="summary"
                rows={3}
                required
                placeholder="Contoh: Web peminjaman ruang lab (login admin & mahasiswa, CRUD ruangan, CRUD jadwal). Demo 4 hari lagi."
                value={state.values.summary}
                onChange={(e) => state.setField("summary", e.target.value)}
                onBlur={() => state.validateField("summary")}
                aria-invalid={Boolean(state.errors.summary)}
                aria-describedby={state.errors.summary ? summaryErrorId : undefined}
                className={cn(
                  "w-full rounded-xl border bg-surface-sunken px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-focus-ring",
                  state.errors.summary ? "border-destructive" : "border-border"
                )}
              />
              {state.errors.summary && (
                <p id={summaryErrorId} role="alert" className="text-xs text-destructive">
                  {state.errors.summary}
                </p>
              )}
            </div>

            <div className="border-t border-border pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-baseline gap-2">
                <span className="text-sm text-muted-foreground">Total:</span>
                <span
                  data-testid="mahasiswa-estimate-total"
                  className="text-2xl font-normal text-foreground tabular-nums"
                >
                  {formatIDR(state.totalEstimateIDR)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={state.quickWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center min-h-11 px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  Chat langsung aja
                </a>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-normal cursor-pointer transition-colors"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Kirim Brief ke WhatsApp</span>
                </button>
              </div>
            </div>

            {state.lastSubmittedUrl && (
              <p role="status" className="text-xs text-muted-foreground">
                Kalau tab WhatsApp belum kebuka otomatis, klik{" "}
                <a
                  href={state.lastSubmittedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground underline underline-offset-4 cursor-pointer"
                >
                  tautan WhatsApp ini
                </a>
                .
              </p>
            )}
          </form>
        </section>

        {/* SECTION 4: Mini FAQ */}
        <section
          id="faq"
          aria-labelledby="mahasiswa-faq-heading"
          className="landing-deferred-section w-full max-w-3xl mx-auto px-5 sm:px-8 pt-8 pb-20 space-y-8"
        >
          <h2
            id="mahasiswa-faq-heading"
            className="text-2xl sm:text-4xl font-normal tracking-tight text-foreground text-center text-balance"
          >
            Yang sering <span className="mahasiswa-text-highlight">ditanyain.</span>
          </h2>

          <div className="threads-container-raised px-6 divide-y divide-border">
            {MAHASISWA_CONTENT.faqItems.map((item) => (
              <details key={item.question} className="group mahasiswa-faq-item">
                <summary className="faq-summary min-h-11 py-5 flex items-center justify-between gap-4 text-sm font-medium text-foreground cursor-pointer hover:text-foreground/85 transition-colors">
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
          className="inline-flex items-center gap-2 hover:text-foreground transition-colors cursor-pointer"
        >
          <LandingBrandLogo className="h-4" />
          <span>PT Griya Innovations Labs</span>
        </Link>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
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
