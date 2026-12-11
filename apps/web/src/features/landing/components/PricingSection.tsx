import type * as React from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { formatIDR } from "@/shared/lib/format";
import type { LandingPlan } from "../types/landing.types";
import { LandingFillLink } from "./LandingFillLink";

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
          "relative py-16 sm:py-24 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12",
          sectionRef ? "z-30 pricing-parallax-section" : "z-10"
        )}
      >
        <div className="mb-6 sm:mb-8 pb-4 text-center">
          <Heading
            className="landing-title-grid2 text-3xl sm:text-4xl lg:text-5xl text-foreground"
          >
            Harga &amp; Paket Langganan
          </Heading>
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

              <LandingFillLink
                href={isAuthenticated ? plan.ctaHref : `/signup?plan=${plan.code}`}
                variant={plan.isRecommended ? "primary" : "outline"}
                className="w-full min-h-11 py-2.5 px-4 rounded-xl text-xs font-normal tracking-tight flex items-center justify-center cursor-pointer self-end"
              >
                {plan.ctaLabel}
              </LandingFillLink>
            </div>
          ))}
        </div>

        <div className="mt-6 threads-container-raised px-6 py-5 text-xs text-muted-foreground leading-relaxed space-y-2">
          <p>
            <strong className="text-foreground font-medium">Tugas*:</strong> Setiap permintaan yang dikerjakan oleh tim kami akan menjadi satu tugas* aktif. Tugas aktif akan dikerjakan secara paralel sesuai kapasitas paket Anda, dan setiap tugas* memiliki estimasi waktu pengerjaan 1-7 hari kerja. Jadi semisal anda mempunyai 30 fitur yang ingin dikerjakan, maka akan menjadi 30 tugas* aktif yang akan dikerjakan secara paralel sesuai kapasitas paket Anda.
          </p>
        </div>

        <div className="mt-4 threads-container px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            <strong className="text-foreground font-medium">Tugas numpuk &amp; AI malah bikin tambah pusing?</strong>{" "}
            Ada Paket Mahasiswa Rp300.000 per project (kuota terbatas).
          </p>
          <Link
            href="/mahasiswa"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-foreground hover:opacity-80 transition-opacity whitespace-nowrap min-h-11 py-2 cursor-pointer shrink-0"
          >
            <span>Lihat Paket Mahasiswa</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
  );
}
