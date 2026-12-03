"use client";

import * as React from "react";
import { Link } from "@/i18n/routing";
import type { LandingIndustriesState } from "../types/landing.types";
import {
  INDUSTRY_SHOWCASE_ITEMS,
  type IndustryShowcaseItem,
} from "../utils/industries.data";

export { INDUSTRY_SHOWCASE_ITEMS, type IndustryShowcaseItem };

export interface IndustriesShowcaseSectionProps {
  industriesState?: LandingIndustriesState;
}

/**
 * Editorial "Industri" section on the seamless white surface.
 * Hovering or focusing any industry name crossfades the preview card and caption;
 * clicking any industry name or the preview card opens `/industry/<slug>`.
 * The card frame remains static while the oversized inner image stage runs a scroll-driven parallax.
 */
export function IndustriesShowcaseSection({
  industriesState,
}: IndustriesShowcaseSectionProps) {
  const [fallbackActive, setFallbackActive] = React.useState(0);
  const [fallbackPrevious, setFallbackPrevious] = React.useState<number | null>(null);

  const activeIndex = industriesState?.activeIndex ?? fallbackActive;
  const previousIndex = industriesState
    ? industriesState.previousIndex
    : fallbackPrevious;

  const selectIndustry = (nextIndex: number) => {
    if (industriesState) {
      industriesState.selectIndustry(nextIndex);
      return;
    }
    if (nextIndex === fallbackActive) return;
    setFallbackPrevious(fallbackActive);
    setFallbackActive(nextIndex);
  };

  const activeItem =
    INDUSTRY_SHOWCASE_ITEMS[activeIndex] ?? INDUSTRY_SHOWCASE_ITEMS[0];

  return (
    <div className="industry-showcase-wrap w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Left Column: Editorial Heading + Interactive Industry Links */}
        <div className="lg:col-span-7 industry-showcase-left">
          <h2 id="industri-heading" className="industry-showcase-heading">
            Kita bekerja dengan berbagai macam industri
          </h2>

          <div
            className="industry-showcase-names"
            role="group"
            aria-label="Daftar industri yang kami tangani"
          >
            {INDUSTRY_SHOWCASE_ITEMS.map((item, idx) => {
              const isActive = idx === activeIndex;
              const isLast = idx === INDUSTRY_SHOWCASE_ITEMS.length - 1;

              return (
                <Link
                  key={item.id}
                  href={`/industry/${item.id}`}
                  data-active={isActive ? "true" : "false"}
                  aria-current={isActive ? "true" : undefined}
                  onMouseEnter={() => selectIndustry(idx)}
                  onFocus={() => selectIndustry(idx)}
                  className="industry-showcase-name cursor-pointer"
                >
                  <span className="industry-showcase-word">{item.name}</span>
                  <span className="industry-showcase-a" aria-hidden="true">
                    {!isLast && <i className="industry-showcase-slash">|</i>}
                    <span className="industry-showcase-arrow">→</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Right Column: Static Card Frame + Oversized Parallax Inner Image Stage + Bottom Caption */}
        <div className="lg:col-span-5">
          <Link
            ref={industriesState?.cardRef}
            href={`/industry/${activeItem.id}`}
            aria-label={`Lihat pendekatan industri ${activeItem.name}`}
            className="industry-showcase-card cursor-pointer"
          >
            <div className="industry-showcase-pics">
              <div
                ref={industriesState?.parallaxStageRef}
                className="industry-showcase-parallax-stage"
              >
                {INDUSTRY_SHOWCASE_ITEMS.map((item, idx) => {
                  const state =
                    idx === activeIndex
                      ? "active"
                      : idx === previousIndex
                        ? "under"
                        : "idle";

                  return (
                    <img
                      key={item.id}
                      src={item.imageSrc}
                      alt={idx === activeIndex ? item.imageAlt : ""}
                      width={640}
                      height={800}
                      loading="eager"
                      decoding="async"
                      data-state={state}
                      aria-hidden={idx !== activeIndex}
                      className="industry-showcase-img"
                    />
                  );
                })}
              </div>
              <div className="industry-showcase-scrim" aria-hidden="true" />
            </div>

            <div className="industry-showcase-captions">
              {INDUSTRY_SHOWCASE_ITEMS.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <p
                    key={item.id}
                    data-active={isActive ? "true" : "false"}
                    aria-hidden={!isActive}
                    className="industry-showcase-caption"
                  >
                    {item.caption}
                  </p>
                );
              })}
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
