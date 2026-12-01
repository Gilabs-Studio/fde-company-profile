"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { Link } from "@/i18n/routing";
import type { HeroScrollRefs } from "../types/landing.types";
import { HeroCategoryPill } from "./HeroCategoryPill";

const SCROLL_DESCRIPTION_LINES = [
  "Dapatkan website, internal tools, hingga aplikasi custom, dan sistem ERP yang",
  "siap digunakan, dikembangkan dengan standar engineering yang tepat, dan",
  "tanpa biaya pengembangan besar di awal",
] as const;

export interface HeroOpeningSectionProps {
  primaryHref: string;
  refs: HeroScrollRefs;
  reducedMotion: boolean;
  heroActive: boolean;
  showcaseInteractive: boolean;
  onScrollCueClick: () => void;
  children: React.ReactNode;
}

export function HeroOpeningSection({
  primaryHref,
  refs,
  reducedMotion,
  heroActive,
  showcaseInteractive,
  onScrollCueClick,
  children,
}: HeroOpeningSectionProps) {
  const heroVideoRef = React.useRef<HTMLVideoElement | null>(null);

  React.useEffect(() => {
    const video = heroVideoRef.current;
    if (!video || typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const syncPlayback = () => {
      if (reducedMotion || showcaseInteractive) {
        video.pause();
      } else {
        void video.play().catch(() => {});
      }
    };

    syncPlayback();
  }, [reducedMotion, showcaseInteractive]);

  return (
    <div ref={refs.shellRef} className="hero-opening-shell">
      <canvas ref={refs.canvasRef} className="triangle-ring-canvas" aria-hidden="true" />
      <section aria-label="Pengantar GiLabs" className="hero-sticky-stage" ref={refs.stickyStageRef}>
        <div className="hero-bg-layer" aria-hidden="true">
          <div className="hero-video-zoom-wrap">
            <img
              src="/images/hero-video-frame1.webp"
              alt=""
              width={1366}
              height={720}
              fetchPriority="high"
              decoding="sync"
              className="hero-bg-image"
            />
            <video
              ref={heroVideoRef}
              width={1366}
              height={720}
              poster="/images/hero-video-frame1.webp"
              autoPlay={!reducedMotion}
              muted
              loop
              playsInline
              preload="metadata"
              disablePictureInPicture
              disableRemotePlayback
              tabIndex={-1}
              className="hero-bg-image"
            >
              <source
                src="https://media.gilabs.id/gilabs-media/fde-company-profile/video-bg.webm"
                type="video/webm"
              />
            </video>
          </div>
          <div className="hero-top-vignette" />
        </div>

        {/* Gambar 1: Centered Pill + Title + Single CTA Button */}
        <div ref={refs.heroInitialRef} className="hero-initial-layer" data-hidden="false">
          <div className="max-w-4xl mx-auto flex flex-col items-center gap-6 sm:gap-7">
            <HeroCategoryPill active={heroActive} reducedMotion={reducedMotion} />

            <h1 className="landing-title-hero text-4xl sm:text-5xl lg:text-6xl text-foreground max-w-3xl">
              Bangun aplikasi dengan tim engineering berlangganan
            </h1>

            <div className="pt-1">
              <Link
                href={primaryHref}
                className="inline-flex items-center justify-center min-h-11 px-7 py-3 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-normal transition-colors cursor-pointer"
              >
                Mulai berlangganan
              </Link>
            </div>
          </div>
        </div>

        {/* Gambar 2-5: Single Description Fading In/Out at Exact Fixed Center Y */}
        <div className="hero-scroll-descriptions" aria-label="Ringkasan layanan">
          <p
            ref={refs.desc0Ref}
            className="hero-desc-item landing-title-longform text-xl sm:text-2xl lg:text-3xl leading-snug"
          >
            {SCROLL_DESCRIPTION_LINES[0]}{" "}
            <br className="hidden lg:inline" />
            {SCROLL_DESCRIPTION_LINES[1]}{" "}
            <br className="hidden lg:inline" />
            {SCROLL_DESCRIPTION_LINES[2]}
          </p>
        </div>

        <button
          ref={refs.cueRef}
          type="button"
          onClick={onScrollCueClick}
          data-hidden="false"
          aria-label="Gulir ke bawah untuk melihat penjelasan"
          className="hero-scroll-cue min-h-11 min-w-11 inline-flex items-center justify-center rounded-full text-foreground/75 hover:text-foreground transition-colors cursor-pointer"
        >
          <ChevronDown className="h-5 w-5" aria-hidden="true" />
        </button>
      </section>

      <div className="hero-scroll-spacer" aria-hidden="true" />

      {/* Gambar 6-8: Triangle Mosaic Opening into Hardcoded White RequestShowcase */}
      <div ref={refs.pinZoneRef} className="showcase-pin-zone">
        <div
          ref={refs.showcaseBoxRef}
          className="showcase-sticky-box landing-surface-white"
          inert={!showcaseInteractive ? true : undefined}
        >
          {children}
        </div>
        <div className="showcase-reveal-spacer" aria-hidden="true" />
      </div>
    </div>
  );
}
