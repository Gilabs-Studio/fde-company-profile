"use client";

import * as React from "react";
import { ArrowLeft, ArrowUpRight, Check } from "lucide-react";
import { Link } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import type {
  CaseStudyData,
  CaseStudyDetailPageState,
} from "../types/landing.types";
import { EditorialFaqSection } from "./EditorialFaqSection";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { LandingFillLink } from "./LandingFillLink";
import { LANDING_NAV_LINKS, LandingHeader } from "./LandingHeader";

export interface CaseStudyDetailViewProps {
  study: CaseStudyData;
  relatedStudies: ReadonlyArray<CaseStudyData>;
  state: CaseStudyDetailPageState;
  isAuthenticated: boolean;
  user?: { name: string; email: string } | null;
  onLogout?: () => Promise<void> | void;
}

/**
 * Minimalist, super-lean `/studi-kasus/[slug]` detail view aligned with `/mahasiswa`:
 * soft ambient gradient, floating header, clean vertical hierarchy without badge clutter,
 * interactive screenshot gallery, and structured SEO-ready sections.
 */
export function CaseStudyDetailView({
  study,
  relatedStudies,
  state,
  isAuthenticated,
  user,
  onLogout,
}: CaseStudyDetailViewProps) {
  const primaryHref = isAuthenticated ? "/dashboard" : "/signup";
  const primaryLabel = isAuthenticated ? "Buka Dashboard" : "Mulai berlangganan";
  const activeScreenshot =
    study.screenshots[state.activeImageIndex] ?? study.screenshots[0];

  return (
    <div className="relative min-h-svh bg-background text-foreground flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      {/* Soft ambient semantic gradient wash */}
      <div
        className="mahasiswa-ambient-bg fixed inset-0 pointer-events-none z-0"
        aria-hidden="true"
      />

      <LandingHeader
        headerSurface={state.headerSurface}
        positionMode="fixed"
        activePath="/studi-kasus"
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={onLogout}
      />

      <main id="main-content" tabIndex={-1} className="relative z-10 flex-1 w-full">
        <article className="w-full max-w-4xl mx-auto px-5 sm:px-8 pt-28 pb-16 space-y-12">
          {/* Header Detail */}
          <header className="space-y-5">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
            >
              <Link href="/" className="hover:text-foreground transition-colors cursor-pointer">
                Beranda
              </Link>
              <span aria-hidden="true">/</span>
              <Link
                href="/studi-kasus"
                className="hover:text-foreground transition-colors cursor-pointer"
              >
                Studi Kasus
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-foreground">{study.shortTitle}</span>
            </nav>

            <h1 className="text-3xl sm:text-5xl font-normal tracking-tight text-foreground text-balance">
              {study.title}
            </h1>

            <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">
              {study.summary}
            </p>

            <p className="text-xs text-muted-foreground leading-relaxed">
              <span>{study.kindLabel}</span>
              {" · "}
              <Link
                href={`/industry/${study.industrySlug}`}
                className="text-foreground hover:underline underline-offset-4 cursor-pointer"
              >
                {study.industryName}
              </Link>
              {" · "}
              <span>{study.clientLabel}</span>
            </p>

            {study.referenceDisclaimer ? (
              <div
                role="note"
                aria-label="Catatan Skenario Referensi"
                className="threads-container p-4 text-xs text-muted-foreground leading-relaxed"
              >
                {study.referenceDisclaimer}
              </div>
            ) : null}
          </header>

          {/* Interactive Screenshot Gallery */}
          <section aria-label="Galeri tampilan sistem" className="space-y-3">
            <div className="threads-container-raised overflow-hidden">
              <div className="aspect-video w-full bg-surface-sunken overflow-hidden">
                <ProgressiveImage
                  src={activeScreenshot.src}
                  alt={activeScreenshot.alt}
                  width={activeScreenshot.width}
                  height={activeScreenshot.height}
                  fetchPriority="high"
                  decoding="sync"
                  wrapperClassName="block h-full w-full"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="px-5 py-3 border-t border-border/60 flex items-center justify-between gap-4">
                <p className="text-xs text-muted-foreground">{activeScreenshot.caption}</p>
                <span className="text-xs text-muted-foreground shrink-0">
                  {state.activeImageIndex + 1} / {study.screenshots.length}
                </span>
              </div>
            </div>

            {study.screenshots.length > 1 ? (
              <div
                role="group"
                aria-label="Pilih tampilan layar studi kasus"
                className="flex items-center gap-3 overflow-x-auto pb-1"
              >
                {study.screenshots.map((shot, idx) => {
                  const isActive = idx === state.activeImageIndex;
                  return (
                    <button
                      key={shot.src}
                      type="button"
                      aria-pressed={isActive}
                      aria-label={`Tampilkan gambar ${idx + 1}: ${shot.caption}`}
                      onClick={() => state.selectImage(idx)}
                      className={cn(
                        "shrink-0 w-32 sm:w-40 min-h-11 rounded-xl border overflow-hidden text-left transition-colors cursor-pointer bg-surface-raised",
                        isActive
                          ? "border-primary ring-2 ring-focus-ring"
                          : "border-border hover:border-border-strong opacity-75 hover:opacity-100"
                      )}
                    >
                      <div className="aspect-video w-full bg-surface-sunken overflow-hidden">
                        <img
                          src={shot.src}
                          alt={shot.alt}
                          width={shot.width}
                          height={shot.height}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </section>

          {/* Kondisi Awal & Tantangan */}
          <section
            aria-label="Konteks bisnis dan tantangan operasional"
            className="space-y-6 pt-8 border-t border-border/50"
          >
            <div className="space-y-3">
              <h2 className="text-2xl sm:text-3xl font-normal tracking-tight text-foreground">
                Kondisi Awal &amp; Tantangan
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {study.businessContext}
              </p>
            </div>

            <ul className="space-y-2.5 text-sm text-foreground/90 leading-relaxed list-disc pl-5">
              {study.challenges.map((challenge) => (
                <li key={challenge}>{challenge}</li>
              ))}
            </ul>
          </section>

          {/* Solusi & Modul */}
          <section
            aria-label="Solusi dan modul yang diimplementasikan"
            className="space-y-6 pt-8 border-t border-border/50"
          >
            <div className="space-y-3">
              <h2 className="text-2xl sm:text-3xl font-normal tracking-tight text-foreground">
                Solusi &amp; Modul yang Dibangun
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {study.solutionOverview}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {study.modules.map((group) => (
                <div key={group.title} className="threads-container-raised p-6 space-y-3">
                  <h3 className="text-sm font-medium text-foreground">{group.title}</h3>
                  <ul className="space-y-2">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-muted-foreground leading-relaxed"
                      >
                        <Check
                          className="h-4 w-4 text-success shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* Cakupan Sistem */}
          <section
            aria-label="Cakupan sistem dan teknologi"
            className="space-y-6 pt-8 border-t border-border/50"
          >
            <h2 className="text-2xl sm:text-3xl font-normal tracking-tight text-foreground">
              Cakupan Sistem yang Diselesaikan
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {study.deliveredScope.map((scope) => (
                <div
                  key={scope.label}
                  className="pt-4 border-t border-border/60 space-y-1.5"
                >
                  <p className="text-xs text-muted-foreground">{scope.label}</p>
                  <p className="text-base font-medium text-foreground">{scope.value}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {scope.detail}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs text-muted-foreground pt-2">
              Teknologi: {study.technologies.join(", ")}
            </p>
          </section>
        </article>

        {/* Sector FAQs */}
        {study.faqs.length > 0 ? (
          <EditorialFaqSection
            items={study.faqs}
            openIndex={state.openFaqIndex}
            onToggle={state.toggleFaq}
            heading="Pertanyaan Terkait Implementasi Ini"
            sectionId="faq-detail-studi-kasus"
            headingId="faq-detail-studi-kasus-heading"
            idPrefix={`case-study-faq-${study.slug}`}
          />
        ) : null}

        {/* Related Case Studies */}
        {relatedStudies.length > 0 ? (
          <section
            aria-labelledby="related-studies-heading"
            className="w-full max-w-4xl mx-auto px-5 sm:px-8 py-14 border-t border-border/50 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2
                id="related-studies-heading"
                className="text-2xl sm:text-3xl font-normal tracking-tight text-foreground"
              >
                Studi Kasus Lainnya
              </h2>
              <Link
                href="/studi-kasus"
                className="inline-flex items-center gap-1.5 min-h-11 px-3 py-2 text-xs font-medium text-foreground hover:text-muted-foreground transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lihat semua studi kasus</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {relatedStudies.map((item) => (
                <Link
                  key={item.slug}
                  href={`/studi-kasus/${item.slug}`}
                  className="threads-container-raised p-5 space-y-2 hover:border-border-strong transition-colors flex flex-col justify-between cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <span className="inline-block text-xs text-muted-foreground">
                      {item.kindLabel}
                    </span>
                    <h3 className="text-sm font-medium text-foreground leading-snug">
                      {item.shortTitle}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground pt-2">
                    <span>Buka detail</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* Centered Closing CTA */}
        <section
          aria-labelledby="detail-cta-heading"
          className="w-full max-w-3xl mx-auto px-5 sm:px-8 py-16 sm:py-24 text-center space-y-5 border-t border-border/50"
        >
          <h2
            id="detail-cta-heading"
            className="text-2xl sm:text-4xl font-normal tracking-tight text-foreground text-balance"
          >
            Ingin membangun arsitektur serupa untuk tim Anda?
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl mx-auto">
            Mulai pengembangan bertahap dengan biaya bulanan tetap, progres terukur tiap
            2 sampai 4 hari kerja, dan kepemilikan penuh atas kode sumber.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href={`/industry/${study.industrySlug}`}
              className="inline-flex items-center justify-center min-h-11 px-6 py-3 rounded-full border border-border bg-surface-raised text-sm text-foreground hover:border-border-strong transition-colors cursor-pointer"
            >
              Solusi {study.industryName}
            </Link>
            <LandingFillLink
              href={primaryHref}
              variant="primary"
              className="inline-flex items-center justify-center min-h-11 px-7 py-3 rounded-full text-sm font-normal cursor-pointer"
            >
              {primaryLabel}
            </LandingFillLink>
          </div>
        </section>
      </main>

      <footer className="relative z-10 py-10 max-w-4xl mx-auto px-5 sm:px-8 w-full flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-4 border-t border-border/40">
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
          <Link href="/terms" className="hover:text-foreground transition-colors cursor-pointer">
            Syarat &amp; Ketentuan
          </Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors cursor-pointer">
            Kebijakan Privasi
          </Link>
          <Link href="/signup" className="hover:text-foreground transition-colors cursor-pointer">
            Daftar
          </Link>
          <Link href="/login" className="hover:text-foreground transition-colors cursor-pointer">
            Masuk
          </Link>
        </div>
      </footer>
    </div>
  );
}
