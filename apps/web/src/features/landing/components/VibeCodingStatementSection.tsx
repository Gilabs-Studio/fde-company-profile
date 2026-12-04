"use client";

import * as React from "react";
import type { LandingStatementRevealState } from "../types/landing.types";

const VIBE_STATEMENT_SOLID_PREFIX =
  "Vibe coding membuat aplikasi semakin mudah dibuat.";

const VIBE_STATEMENT_REVEAL_TEXT =
  "Namun, aplikasi bisnis tetap membutuhkan environment production yang proper, biaya pengembangan yang masuk akal, dan engineering yang memperhatikan keamanan";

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
