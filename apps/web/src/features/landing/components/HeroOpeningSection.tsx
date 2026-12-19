"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import type { HeroScrollRefs } from "../types/landing.types";
import { HeroCategoryPill } from "./HeroCategoryPill";
import { LandingFillLink } from "./LandingFillLink";

const SCROLL_DESCRIPTION_LINES = [
  "Kami membawa tim engineer langsung ke sistem bisnis Anda,",
  "membangun dan merilis fitur di server serta data Anda sendiri.",
  "100% kode milik Anda, tanpa biaya besar di awal.",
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
  const [videoSourceAttached, setVideoSourceAttached] = React.useState(false);

  React.useEffect(() => {
    if (reducedMotion || showcaseInteractive) return;
    if (typeof window === "undefined") return;

    let rafId = 0;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    rafId = window.requestAnimationFrame(() => {
      timerId = globalThis.setTimeout(() => {
        setVideoSourceAttached(true);
      }, 150);
    });

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      if (timerId !== null) globalThis.clearTimeout(timerId);
    };
  }, [reducedMotion, showcaseInteractive]);

  React.useEffect(() => {
    const video = heroVideoRef.current;
    if (!video || typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const enforceMute = () => {
      video.defaultMuted = true;
      video.muted = true;
      video.volume = 0;
    };

    const syncPlayback = () => {
      enforceMute();
      if (reducedMotion || showcaseInteractive || document.hidden || !videoSourceAttached) {
        video.pause();
      } else {
        if (video.networkState === HTMLMediaElement.NETWORK_EMPTY) {
          video.load();
        }
        void video.play().catch(() => {});
      }
    };

    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      document.removeEventListener("visibilitychange", syncPlayback);
      video.pause();
    };
  }, [reducedMotion, showcaseInteractive, videoSourceAttached]);

  return (
    <div ref={refs.shellRef} className="hero-opening-shell">
      <canvas ref={refs.canvasRef} className="triangle-ring-canvas" aria-hidden="true" />
      <section aria-label="Pengantar GiLabs" className="hero-sticky-stage" ref={refs.stickyStageRef}>
        <div className="hero-bg-layer" aria-hidden="true">
          <div className="hero-video-zoom-wrap">
            <img
              src="/images/hero-video-frame.webp"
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
              poster="/images/hero-video-frame.webp"
              autoPlay={!reducedMotion && videoSourceAttached}
              muted
              loop
              playsInline
              preload="none"
              disablePictureInPicture
              disableRemotePlayback
              tabIndex={-1}
              onVolumeChange={(event) => {
                const target = event.currentTarget;
                if (!target.muted || target.volume !== 0) {
                  target.defaultMuted = true;
                  target.muted = true;
                  target.volume = 0;
                }
              }}
              className="hero-bg-image"
            >
              {videoSourceAttached && (
                <source
                  src="https://media.gilabs.id/gilabs-media/fde-company-profile/video-bg2.webm"
                  type="video/webm"
                />
              )}
            </video>
          </div>
          <div className="hero-top-vignette" />
        </div>

        {/* Gambar 1: Centered Pill + Title + Single CTA Button */}
        <div ref={refs.heroInitialRef} className="hero-initial-layer" data-hidden="false">
          <div className="mx-auto flex flex-col items-center gap-6 sm:gap-7">
            <HeroCategoryPill active={heroActive} reducedMotion={reducedMotion} />

            <h1 className="landing-title-hero text-4xl sm:text-5xl lg:text-6xl text-foreground max-w-6xl">
              Tim engineer yang turun langsung membangun sistem bisnis Anda
            </h1>

            <div className="pt-1">
              <LandingFillLink
                href={primaryHref}
                variant="primary"
                className="inline-flex items-center justify-center min-h-11 px-7 py-3 rounded-full text-sm font-normal cursor-pointer"
              >
                Mulai berlangganan
              </LandingFillLink>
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
