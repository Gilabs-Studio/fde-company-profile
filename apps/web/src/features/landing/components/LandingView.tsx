"use client";

import * as React from "react";
import { Link } from "@/i18n/routing";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import type {
  LandingHeroSequenceState,
  LandingHumanAiParallaxState,
  LandingIndustriesState,
  LandingPlan,
  LandingPricingParallaxState,
  LandingStatementRevealState,
  LandingWorkShowcaseState,
} from "../types/landing.types";
import { HeroOpeningSection } from "./HeroOpeningSection";
import { VibeCodingStatementSection } from "./VibeCodingStatementSection";
import { HumanAiPhilosophySection } from "./HumanAiPhilosophySection";
import { RequestShowcase } from "./RequestShowcase";
import { WorkShowcaseSection } from "./WorkShowcaseSection";
import { IndustriesShowcaseSection } from "./IndustriesShowcaseSection";
import { OwnershipSection } from "./OwnershipSection";
import { FaqSection } from "./FaqSection";
import { PricingSection } from "./PricingSection";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { LandingFillLink } from "./LandingFillLink";
import { LANDING_NAV_LINKS, LandingHeader } from "./LandingHeader";

export { LANDING_NAV_LINKS };

export interface LandingViewProps {
  plans: LandingPlan[];
  heroSequence?: LandingHeroSequenceState;
  statementReveal?: LandingStatementRevealState;
  humanAiParallax?: LandingHumanAiParallaxState;
  workShowcase?: LandingWorkShowcaseState;
  industriesState?: LandingIndustriesState;
  pricingParallax?: LandingPricingParallaxState;
  isAuthenticated: boolean;
  user?: { name: string; email: string } | null;
  onLogout?: () => Promise<void> | void;
}

export function LandingView({
  plans,
  heroSequence,
  statementReveal,
  humanAiParallax,
  workShowcase,
  industriesState,
  pricingParallax,
  isAuthenticated,
  user,
  onLogout,
}: LandingViewProps) {
  const fallbackShellRef = React.useRef<HTMLDivElement | null>(null);
  const fallbackStickyStageRef = React.useRef<HTMLDivElement | null>(null);
  const fallbackPinZoneRef = React.useRef<HTMLDivElement | null>(null);
  const fallbackShowcaseBoxRef = React.useRef<HTMLDivElement | null>(null);
  const fallbackCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const fallbackHeroInitialRef = React.useRef<HTMLDivElement | null>(null);
  const fallbackCueRef = React.useRef<HTMLButtonElement | null>(null);
  const fallbackDesc0Ref = React.useRef<HTMLParagraphElement | null>(null);

  const [fallbackScrolled, setFallbackScrolled] = React.useState(false);

  React.useEffect(() => {
    if (heroSequence) return;
    const handleScroll = () => {
      setFallbackScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [heroSequence]);

  const primaryHref = isAuthenticated ? "/checkout" : "/signup";
  const headerSurface = heroSequence?.headerSurface ?? (fallbackScrolled ? "dark" : "hero");

  const activeSequence: LandingHeroSequenceState = heroSequence ?? {
    refs: {
      shellRef: fallbackShellRef,
      stickyStageRef: fallbackStickyStageRef,
      pinZoneRef: fallbackPinZoneRef,
      showcaseBoxRef: fallbackShowcaseBoxRef,
      canvasRef: fallbackCanvasRef,
      heroInitialRef: fallbackHeroInitialRef,
      cueRef: fallbackCueRef,
      desc0Ref: fallbackDesc0Ref,
    },
    headerSurface,
    reducedMotion: true,
    heroActive: true,
    showcaseInteractive: true,
    scrollToStoryStart: () => {},
  };

  return (
    <div className="landing-root relative min-h-svh bg-background text-foreground flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      {/* Persistent subtle silk curtain backdrop (for dark sections below RequestShowcase) */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-20" aria-hidden="true">
        <ProgressiveImage
          src="/images/black_silk_curtain_bg.webp"
          alt=""
          width={1376}
          height={768}
          loading="lazy"
          fetchPriority="low"
          decoding="async"
          wrapperClassName="h-full w-full"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-linear-to-b from-background/60 via-background/90 to-background" />
      </div>

      {/* Sticky Top Navbar (adapts smoothly across dark hero, white showcase, and dark sections) */}
      <LandingHeader
        headerSurface={headerSurface}
        positionMode="fixed"
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={onLogout}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col">
      {/* HERO OPENING SEQUENCE + TRIANGLE MOSAIC REVEAL INTO WHITE REQUEST SHOWCASE */}
      <HeroOpeningSection
        primaryHref={primaryHref}
        refs={activeSequence.refs}
        reducedMotion={activeSequence.reducedMotion}
        heroActive={activeSequence.heroActive}
        showcaseInteractive={activeSequence.showcaseInteractive}
        onScrollCueClick={activeSequence.scrollToStoryStart}
      >
        <VibeCodingStatementSection statementReveal={statementReveal} />
        <RequestShowcase />
        <HumanAiPhilosophySection humanAiParallax={humanAiParallax} />
      </HeroOpeningSection>

      {/* SECTION: Hasil Pekerjaan - TiltedCard 3D Showcase + Scroll-Driven Ontology */}
      <section
        id="kemampuan"
        aria-labelledby="kemampuan-heading"
        data-light-section="true"
        className="landing-surface-white relative z-20 w-full"
      >
        <WorkShowcaseSection workShowcase={workShowcase} />
      </section>

      {/* SECTION: Industri - Editorial Hover/Focus Industry Showcase */}
      <section
        id="industri"
        ref={pricingParallax?.industriesRef}
        aria-labelledby="industri-heading"
        data-light-section="true"
        className="landing-surface-white industry-parallax-section relative z-20 w-full"
      >
        <IndustriesShowcaseSection industriesState={industriesState} />
      </section>

      {/* SECTION: Pricing (Grid-2 Header + 8 mandatory transparency specs) */}
      <PricingSection
        plans={plans}
        isAuthenticated={isAuthenticated}
        sectionRef={pricingParallax?.pricingRef}
      />

      {/* SECTION: Ownership (Gambar 3 colored showcase cards) */}
      <OwnershipSection />

      {/* SECTION: FAQ */}
      <FaqSection />

      {/* SECTION: Closing CTA */}
      <section
        id="mulai"
        aria-labelledby="cta-heading"
        className="landing-deferred-section relative z-10 py-16 sm:py-24 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12"
      >
        <div className="threads-container-raised p-8 sm:p-12 lg:p-16 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <h2 id="cta-heading" className="landing-title-grid2 text-3xl sm:text-4xl text-foreground">
              Mulai kembangkan software bisnis Anda hari ini.
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Pilih kapasitas pengerjaan yang tepat untuk tim Anda, kirim permintaan pertama lewat portal, dan miliki seluruh kode serta infrastrukturnya.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <LandingFillLink
              href={primaryHref}
              variant="primary"
              className="inline-flex items-center justify-center min-h-11 px-6 py-3 rounded-full text-sm font-normal cursor-pointer"
            >
              Mulai berlangganan
            </LandingFillLink>
            <LandingFillLink
              href="/pricing"
              variant="outline"
              className="inline-flex items-center justify-center min-h-11 px-6 py-3 rounded-full text-sm font-normal cursor-pointer"
            >
              Lihat paket &amp; harga
            </LandingFillLink>
          </div>
        </div>
      </section>
      </main>

      {/* Minimal Borderless Footer */}
      <footer className="relative z-10 py-10 max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 w-full flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-4 border-t border-border/40">
        <Link href="/" className="inline-flex items-center gap-2.5 hover:text-foreground transition-colors cursor-pointer">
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
          <Link href="/blog" className="hover:text-foreground transition-colors cursor-pointer">
            Blog
          </Link>
          <Link href="/mahasiswa" className="hover:text-foreground transition-colors cursor-pointer">
            Paket Mahasiswa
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
