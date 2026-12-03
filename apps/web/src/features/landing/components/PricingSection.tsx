import type * as React from "react";
import { Link } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { formatIDR } from "@/shared/lib/format";
import type { LandingPlan } from "../types/landing.types";

export interface PricingSectionProps {
  plans: LandingPlan[];
  isAuthenticated: boolean;
  headingLevel?: "h1" | "h2";
  sectionRef?: React.RefObject<HTMLElement | null>;
}

const TIER_BORDER_CLASS: Record<LandingPlan["code"], string> = {
  starter: "pricing-card-starter",
  growth: "pricing-card-growth",
  scale: "pricing-card-scale",
};

export function PricingSection({
  plans,
  isAuthenticated,
  headingLevel = "h2",
  sectionRef,
}: PricingSectionProps) {
  const Heading = headingLevel;

  return (
      <section
        id="harga"
        ref={sectionRef}
        className={cn(
          "relative py-16 sm:py-24 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12",
          sectionRef ? "z-30 pricing-parallax-section" : "z-10"
        )}
      >
        <div className="mb-6 sm:mb-8 pb-4 text-center">
          <h2
            className="landing-title-grid2 text-3xl sm:text-4xl lg:text-5xl text-foreground"
          >
            Harga &amp; Paket Langganan
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan) => (
            <div
              key={plan.code}
              className={cn(
                "p-6 sm:p-7 flex flex-col lg:row-span-8 lg:grid lg:grid-rows-subgrid gap-4 transition-colors hover:border-border-strong pricing-card-tier",
                plan.isRecommended ? "pricing-card-featured" : "threads-container",
                TIER_BORDER_CLASS[plan.code]
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-normal text-foreground">{plan.name}</h3>
                <span
                  className={cn(
                    "text-xs",
                    plan.isRecommended ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {plan.isRecommended ? "Pilihan utama" : plan.capacityLabel}
                </span>
              </div>

              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-normal tracking-tight text-foreground tabular-nums">
                    {formatIDR(plan.priceIDR)}
                  </span>
                  <span className="text-xs text-muted-foreground">/ bulan</span>
                </div>
                <p className="text-sm text-foreground/90 leading-snug mt-2">
                  Kapasitas: {plan.capacityLabel} • Unlimited request backlog
                </p>
              </div>

              {plan.specs.map((spec, index) => (
                <div
                  key={spec.label}
                  className={cn(
                    "space-y-0.5",
                    index === 0 && "border-t border-border/60 pt-4"
                  )}
                >
                  <div className="text-xs text-muted-foreground">{spec.label}</div>
                  <div className="text-xs text-foreground/90 leading-relaxed">{spec.value}</div>
                </div>
              ))}

              <div className="mt-auto lg:mt-0 rounded-xl bg-surface-sunken/80 border border-border/60 px-3.5 py-3 text-xs text-muted-foreground leading-relaxed">
                {plan.scopeNote}
              </div>

              <Link
                href={isAuthenticated ? plan.ctaHref : `/signup?plan=${plan.code}`}
                className={cn(
                  "w-full min-h-11 py-2.5 px-4 rounded-xl text-xs font-normal tracking-tight transition-colors flex items-center justify-center cursor-pointer self-end",
                  plan.isRecommended
                    ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                    : "bg-secondary text-secondary-foreground border border-border hover:bg-secondary-hover"
                )}
              >
                {plan.ctaLabel}
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-6 threads-container-raised px-6 py-5 text-xs text-muted-foreground leading-relaxed space-y-2">
          <p>
            <strong className="text-foreground font-medium">Tugas*:</strong> Setiap permintaan yang dikerjakan oleh tim kami akan menjadi satu tugas aktif. Tugas aktif akan dikerjakan secara paralel sesuai kapasitas paket Anda, dan setiap tugas memiliki estimasi waktu pengerjaan 1-3 hari kerja. Jadi semisal anda mempunyai 30 fitur yang ingin dikerjakan, maka akan menjadi 30 tugas aktif yang akan dikerjakan secara paralel sesuai kapasitas paket Anda.
          </p>
        </div>
      </section>
  );
}
