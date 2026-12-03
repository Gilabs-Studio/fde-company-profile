import * as React from "react";
import type { LandingHumanAiParallaxState } from "../types/landing.types";

export interface HumanAiPhilosophySectionProps {
  humanAiParallax?: LandingHumanAiParallaxState;
}

export function HumanAiPhilosophySection({
  humanAiParallax,
}: HumanAiPhilosophySectionProps) {
  return (
    <section
      id="human-ai-philosophy"
      ref={humanAiParallax?.sectionRef}
      aria-labelledby="human-ai-heading"
      className="human-ai-section relative z-10 overflow-x-clip py-16 sm:py-24 lg:py-28 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12"
    >
      <h2 id="human-ai-heading" className="human-ai-heading font-normal text-foreground">
        <span className="human-ai-first-line">80% Human Creativity</span>
        <span className="human-ai-second-line">20% Artificial Intelligence</span>
      </h2>

      <div className="mt-10 sm:mt-14 lg:mt-16 grid grid-cols-1 lg:grid-cols-12">
        <p className="human-ai-description lg:col-start-7 lg:col-span-6 font-normal text-foreground">
          Kami membangun website, internal tools, aplikasi custom, hingga ERP. Setiap solusi dirancang dengan perhatian pada visual, pengalaman pengguna, dan detail. AI mempercepat proses tanpa menggantikan taste dan engineering judgment.
        </p>
      </div>
    </section>
  );
}
