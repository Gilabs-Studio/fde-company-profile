"use client";

import * as React from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import type { CaseStudiesPageState } from "../types/landing.types";
import {
  CASE_STUDIES_INDEX_FAQS,
  CASE_STUDY_CATEGORIES,
} from "../utils/caseStudies.data";
import { EditorialFaqSection } from "./EditorialFaqSection";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { LandingFillLink } from "./LandingFillLink";
import { LANDING_NAV_LINKS, LandingHeader } from "./LandingHeader";

export interface CaseStudiesViewProps {
  state: CaseStudiesPageState;
  isAuthenticated: boolean;
  user?: { name: string; email: string } | null;
  onLogout?: () => Promise<void> | void;
}

/**
 * Minimalist, super-lean `/studi-kasus` index view aligned with `/mahasiswa`:
 * soft ambient background, floating transparent header, centered editorial hero,
 * clean category filter bar, and uncluttered 2-column case study cards.
 */
export function CaseStudiesView({
  state,
  isAuthenticated,
  user,
  onLogout,
}: CaseStudiesViewProps) {
  const primaryHref = isAuthenticated ? "/dashboard" : "/signup";
  const primaryLabel = isAuthenticated ? "Buka Dashboard" : "Mulai berlangganan";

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
        {/* Lean Centered Hero */}
        <section
          id="studi-kasus-hero"
          aria-labelledby="case-studies-heading"
          className="w-full max-w-3xl mx-auto px-5 sm:px-8 pt-32 pb-10 text-center space-y-5"
        >
          <h1
            id="case-studies-heading"
            className="text-3xl sm:text-5xl font-normal tracking-tight text-foreground text-balance"
          >
            Dari masalah operasional ke software yang dipakai tim
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl mx-auto">
            Cerita implementasi nyata dan skenario referensi dari tim engineering GiLabs di
            Semarang: masalahnya apa, sistem apa yang dibangun, dan bagaimana dikerjakan
            bertahap lewat langganan bulanan.
          </p>
        </section>

        {/* Category Filter Bar */}
        <section
          aria-label="Filter kategori studi kasus"
          className="w-full max-w-5xl mx-auto px-5 sm:px-8 pb-8"
        >
          <div
            role="group"
            aria-label="Pilih kategori studi kasus"
            className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-2"
          >
            {CASE_STUDY_CATEGORIES.map((cat) => {
              const isSelected = state.selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => state.setSelectedCategory(cat.id)}
                  className={cn(
                    "shrink-0 min-h-11 px-4 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer",
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-surface-raised text-muted-foreground border-border hover:border-border-strong hover:text-foreground"
                  )}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Uncluttered 2-Column Case Studies Grid */}
        <section
          aria-label="Daftar studi kasus GiLabs"
          className="w-full max-w-5xl mx-auto px-5 sm:px-8 pb-16 sm:pb-20"
        >
          {state.filteredStudies.length === 0 ? (
            <div className="threads-container-raised p-8 text-center space-y-4">
              <p className="text-sm text-muted-foreground">
                Belum ada studi kasus pada kategori ini.
              </p>
              <button
                type="button"
                onClick={() => state.setSelectedCategory("all")}
                className="min-h-11 px-5 py-2 rounded-full border border-border bg-secondary text-xs font-medium text-foreground hover:border-border-strong transition-colors cursor-pointer"
              >
                Tampilkan semua studi kasus
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {state.filteredStudies.map((study, idx) => {
                const heroShot = study.screenshots[0];
                const isFirstCard = idx === 0;

                return (
                  <article
                    key={study.slug}
                    className="threads-container-raised overflow-hidden flex flex-col justify-between transition-colors hover:border-border-strong"
                  >
                    <div>
                      <Link
                        href={`/studi-kasus/${study.slug}`}
                        className="block relative aspect-video w-full overflow-hidden bg-surface-sunken border-b border-border/60 cursor-pointer"
                      >
                        <ProgressiveImage
                          src={heroShot.src}
                          alt={heroShot.alt}
                          width={heroShot.width}
                          height={heroShot.height}
                          fetchPriority={isFirstCard ? "high" : undefined}
                          loading={isFirstCard ? undefined : "lazy"}
                          decoding={isFirstCard ? "sync" : "async"}
                          wrapperClassName="block h-full w-full"
                          className="h-full w-full object-cover"
                        />
                      </Link>

                      <div className="p-6 space-y-2.5">
                        <h2 className="text-lg sm:text-xl font-normal tracking-tight text-foreground">
                          <Link
                            href={`/studi-kasus/${study.slug}`}
                            className="hover:underline underline-offset-4 cursor-pointer"
                          >
                            {study.title}
                          </Link>
                        </h2>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {study.summary}
                        </p>
                      </div>
                    </div>

                    <div className="px-6 pb-5 pt-3 border-t border-border/50 flex items-center justify-between gap-4">
                      <span className="text-xs text-muted-foreground">
                        {study.kindLabel}
                      </span>

                      <Link
                        href={`/studi-kasus/${study.slug}`}
                        className="inline-flex items-center gap-1.5 min-h-11 px-2 py-2 text-xs font-medium text-foreground hover:text-muted-foreground transition-colors shrink-0 cursor-pointer"
                      >
                        <span>Baca studi kasus</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* FAQ Section */}
        <EditorialFaqSection
          items={CASE_STUDIES_INDEX_FAQS}
          openIndex={state.openFaqIndex}
          onToggle={state.toggleFaq}
          heading="Pertanyaan Umum Studi Kasus"
          description="Informasi ringkas seputar keaslian studi kasus, kepemilikan kode sumber, dan cara memulai implementasi sistem custom bersama GiLabs."
          sectionId="faq-studi-kasus"
          headingId="faq-studi-kasus-heading"
          idPrefix="case-study-index-faq"
        />

        {/* Centered Closing CTA */}
        <section
          aria-labelledby="case-studies-cta-heading"
          className="w-full max-w-3xl mx-auto px-5 sm:px-8 py-16 sm:py-24 text-center space-y-5"
        >
          <h2
            id="case-studies-cta-heading"
            className="text-2xl sm:text-4xl font-normal tracking-tight text-foreground text-balance"
          >
            Punya alur kerja bisnis yang perlu disatukan dalam satu sistem?
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl mx-auto">
            Diskusikan kebutuhan ERP, CRM, kasir POS, atau internal tools Anda bersama
            tim engineering kami di Semarang maupun secara remote.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/pricing"
              className="inline-flex items-center justify-center min-h-11 px-6 py-3 rounded-full border border-border bg-surface-raised text-sm text-foreground hover:border-border-strong transition-colors cursor-pointer"
            >
              Lihat paket harga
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

      <footer className="relative z-10 py-10 max-w-5xl mx-auto px-5 sm:px-8 w-full flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-4 border-t border-border/40">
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
