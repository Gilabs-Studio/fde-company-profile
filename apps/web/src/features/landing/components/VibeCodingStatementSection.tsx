"use client";

import * as React from "react";
import type { LandingStatementRevealState } from "../types/landing.types";

const VIBE_STATEMENT_SOLID_PREFIX =
  "AI app builder kini membuat aplikasi bisa langsung jadi.";

const VIBE_STATEMENT_REVEAL_TEXT =
  "Namun, sistem bisnis tetap membutuhkan kepemilikan penuh tanpa vendor lock-in, privasi data di server sendiri, integrasi operasional lokal, dan engineering siap produksi.";

export const VIBE_STATEMENT_REVEAL_WORDS = VIBE_STATEMENT_REVEAL_TEXT.split(" ");

export interface VibeCodingStatementSectionProps {
  statementReveal?: LandingStatementRevealState;
}

export function VibeCodingStatementSection({
  statementReveal,
}: VibeCodingStatementSectionProps) {
  const isReduced = statementReveal?.reducedMotion ?? false;

  return (
    <section
      id="vibe-statement"
      aria-label="Standar engineering aplikasi bisnis"
      ref={statementReveal?.trackRef}
      data-reduced-motion={isReduced ? "true" : "false"}
      className="vibe-statement-track relative z-10 w-full"
    >
      <div className="vibe-statement-stage w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 pt-24 pb-16 sm:pt-28 sm:pb-20">
        <h2
          aria-label={`${VIBE_STATEMENT_SOLID_PREFIX} ${VIBE_STATEMENT_REVEAL_TEXT}`}
          className="vibe-statement-heading font-normal text-foreground max-w-5xl"
        >
          <span className="font-normal" aria-hidden="true">
            {VIBE_STATEMENT_SOLID_PREFIX}{" "}
          </span>
          <strong className="font-bold" aria-hidden="true">
            {VIBE_STATEMENT_REVEAL_WORDS.map((word, index) => (
              <React.Fragment key={`${word}-${index}`}>
                <span
                  ref={statementReveal?.setWordRef(index)}
                  className="vibe-statement-reveal-word"
                >
                  {word}
                </span>
                {index < VIBE_STATEMENT_REVEAL_WORDS.length - 1 ? " " : ""}
              </React.Fragment>
            ))}
          </strong>
        </h2>
      </div>
    </section>
  );
}
