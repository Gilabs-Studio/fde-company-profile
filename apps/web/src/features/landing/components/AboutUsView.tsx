"use client";

import * as React from "react";
import { Link } from "@/i18n/routing";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import type { AboutUsPageState } from "../types/landing.types";
import { ABOUT_US_CONTENT } from "../utils/aboutUs.data";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { LandingFillLink } from "./LandingFillLink";
import { LANDING_NAV_LINKS, LandingHeader } from "./LandingHeader";

export interface AboutUsViewProps {
  state: AboutUsPageState;
  isAuthenticated: boolean;
  user?: { name: string; email: string } | null;
  onLogout?: () => Promise<void> | void;
}

/**
 * Minimalist `/about-us` view using GiLabs' existing editorial typography scales,
 * a permanently transparent navbar, consistent asymmetric 2-column offset-Y grids,
 * an expanding full-window background image, and <= 3 font elements per section/beat.
 */
export function AboutUsView({
  state,
  isAuthenticated,
  user,
  onLogout,
}: AboutUsViewProps) {
  const primaryHref = isAuthenticated ? "/dashboard" : "/signup";
  const primaryLabel = isAuthenticated ? "Buka Dashboard" : "Mulai berlangganan";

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
        activePath="/about-us"
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={onLogout}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col">
        {/* SECTION 1: Hero Asimetris 2-Kolom (Y-Offset) — 3 elemen font */}
        <section
          id="tentang-hero"
          aria-labelledby="about-hero-heading"
          className="relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 pt-32 pb-10 sm:pt-36 sm:pb-14"
        >
          <div className="about-hero-grid">
            <div className="about-hero-left">
              <h1
                id="about-hero-heading"
                className="landing-title-hero text-4xl sm:text-5xl lg:text-6xl text-foreground"
              >
                {ABOUT_US_CONTENT.hero.heading}
              </h1>
            </div>

            <div className="about-hero-right">
              <div className="about-beat-copy-inner space-y-3">
                <p className="text-xs tracking-wide uppercase text-muted-foreground">
                  {ABOUT_US_CONTENT.hero.eyebrow}
                </p>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {ABOUT_US_CONTENT.hero.subtitle}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Expanding Full-Window Image + 3 Consistent Offset-Y Story Beats */}
        <section id="cerita" aria-label="Cerita GiLabs" className="relative z-10 w-full">
          <div
            ref={state.storyTrackRef}
            className="about-story-track"
            data-reduced-motion={state.reducedMotion ? "true" : "false"}
          >
            <div className="about-story-sticky">
              <div ref={state.storyFrameRef} className="about-story-frame">
                <div ref={state.storyImgWrapRef} className="about-story-img-wrap">
                  <ProgressiveImage
                    src={ABOUT_US_CONTENT.hero.imageSrc}
                    alt={ABOUT_US_CONTENT.hero.imageAlt}
                    width={1600}
                    height={900}
                    fetchPriority="high"
                    decoding="sync"
                    wrapperClassName="block h-full w-full"
                    className="about-story-img"
                  />
                </div>
                <div ref={state.storyScrimRef} className="about-story-scrim" aria-hidden="true" />
              </div>

              <div className="about-story-beats">
                {ABOUT_US_CONTENT.storyBeats.map((beat, idx) => (
                  <article
                    key={beat.id}
                    ref={state.setBeatRef(idx)}
                    data-beat-id={beat.id}
                    data-active={state.activeBeatIndex === idx ? "true" : "false"}
                    className="about-story-beat"
                  >
                    <div className="about-beat-headline">
                      <h2 className="landing-title-grid2 text-3xl sm:text-4xl lg:text-5xl text-foreground">
                        {beat.heading}
                      </h2>
                    </div>

                    <div className="about-beat-copy">
                      <div className="about-beat-copy-inner space-y-3">
                        <p className="text-xs tracking-wide uppercase text-muted-foreground">
                          {beat.eyebrow}
                        </p>
                        <p className="text-sm sm:text-base text-foreground/85 leading-relaxed">
                          {beat.description}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Borderless Asymmetric 2-Column Closing CTA — 3 elemen font */}
        <section
          id="mulai"
          aria-labelledby="about-cta-heading"
          className="relative z-10 py-20 sm:py-28 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12"
        >
          <div className="about-cta-grid">
            <div>
              <h2
                id="about-cta-heading"
                className="landing-title-grid2 text-3xl sm:text-4xl text-foreground"
              >
                {ABOUT_US_CONTENT.cta.heading}
              </h2>
            </div>

            <div className="lg:pt-20 space-y-6">
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {ABOUT_US_CONTENT.cta.descriptionLead}{" "}
                <a
                  href={`mailto:${ABOUT_US_CONTENT.cta.email}`}
                  className="text-foreground underline underline-offset-4 hover:opacity-80 cursor-pointer"
                >
                  {ABOUT_US_CONTENT.cta.email}
                </a>
                .
              </p>

              <LandingFillLink
                href={primaryHref}
                variant="primary"
                className="inline-flex items-center justify-center min-h-11 px-7 py-3 rounded-full text-sm font-normal cursor-pointer"
              >
                {primaryLabel}
              </LandingFillLink>
            </div>
          </div>
        </section>
      </main>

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
