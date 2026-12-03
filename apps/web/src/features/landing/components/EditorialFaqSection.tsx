"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import type { IndustryFaqItem } from "../types/landing.types";

export interface EditorialFaqSectionProps {
  items: ReadonlyArray<IndustryFaqItem>;
  openIndex: number | null;
  onToggle: (index: number) => void;
  heading: string;
  description?: string;
  sectionId?: string;
  headingId: string;
  idPrefix: string;
}

/**
 * Purely presentational FAQ accordion with under-curtain scroll-driven parallax reveal styling,
 * designed to sit directly beneath `.landing-surface-white.faq-curtain-upper` on dark sections.
 */
export function EditorialFaqSection({
  items,
  openIndex,
  onToggle,
  heading,
  description,
  sectionId,
  headingId,
  idPrefix,
}: EditorialFaqSectionProps) {
  return (
    <section
      id={sectionId}
      aria-labelledby={headingId}
      className="faq-reveal-parallax-wrap relative z-10 w-full"
    >
      <div className="faq-reveal-parallax-inner py-16 sm:py-24 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-4 space-y-3">
            <h2
              id={headingId}
              className="landing-title-grid2 text-3xl sm:text-4xl text-foreground"
            >
              {heading}
            </h2>
            {description ? (
              <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
            ) : null}
          </div>

          <div className="lg:col-span-8 divide-y divide-border/60 border-t border-b border-border/60">
            {items.map((faq, idx) => {
              const isOpen = openIndex === idx;
              const panelId = `${idPrefix}-${idx}`;
              return (
                <div key={faq.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => onToggle(idx)}
                    className="ind-faq-btn cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <Plus className="ind-faq-plus h-4 w-4" aria-hidden="true" />
                  </button>
                  <div
                    id={panelId}
                    data-open={isOpen ? "true" : "false"}
                    className="ind-faq-panel"
                  >
                    <div className="ind-faq-panel-inner">
                      <p className="pb-5 pr-8 text-sm text-muted-foreground leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
