import { Link } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { formatIDR } from "@/shared/lib/format";
import type { LandingPlan } from "../types/landing.types";

export interface PricingSectionProps {
  plans: LandingPlan[];
  isAuthenticated: boolean;
  headingLevel?: "h1" | "h2";
}

export function PricingSection({
  plans,
  isAuthenticated,
  headingLevel = "h2",
}: PricingSectionProps) {
  const Heading = headingLevel;

  return (
      <section
        id="harga"
        className="relative z-10 py-16 sm:py-24 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12"
      >
        <div className="mb-12 sm:mb-14 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-end">
          <div className="lg:col-span-5">
            <Heading className="landing-title-grid2 text-3xl sm:text-4xl lg:text-5xl text-foreground">
              Kapasitas engineering sesuai kebutuhan Anda
            </Heading>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Satu biaya bulanan untuk terus mengembangkan software bisnis Anda. Pilih kapasitas pengerjaan sesuai kebutuhan dan tingkatkan paket kapan saja.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan) => (
            <div
              key={plan.code}
              className={cn(
                "p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors hover:border-border-strong",
                plan.isRecommended ? "pricing-card-featured" : "threads-container"
              )}
            >
              <div className="space-y-5">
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
                    {plan.positioning}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1.5">
                    Kapasitas: {plan.capacityLabel} • Unlimited request backlog
                  </p>
                </div>

                <dl className="border-t border-border/60 pt-4 space-y-3">
                  {plan.specs.map((spec) => (
                    <div key={spec.label} className="space-y-0.5">
                      <dt className="text-xs text-muted-foreground">{spec.label}</dt>
                      <dd className="text-xs text-foreground/90 leading-relaxed">{spec.value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="rounded-xl bg-surface-sunken/80 border border-border/60 px-3.5 py-3 text-xs text-muted-foreground leading-relaxed">
                  {plan.scopeNote}
                </div>
              </div>

              <Link
                href={isAuthenticated ? plan.ctaHref : `/signup?plan=${plan.code}`}
                className={cn(
                  "w-full min-h-11 py-2.5 px-4 rounded-xl text-xs font-normal tracking-tight transition-colors flex items-center justify-center cursor-pointer",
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
            <strong className="text-foreground font-medium">Unlimited request vs batas kapasitas aktif:</strong> Anda dapat mengirim permintaan tanpa batas ke backlog kapan saja, namun pengerjaan berjalan sesuai kapasitas task aktif paralel di paket Anda (1 di Starter, 2 di Growth, dan hingga 4 di Scale).
          </p>
          <p>
            <strong className="text-foreground font-medium">Infrastruktur &amp; biaya pihak ketiga:</strong> Harga langganan belum termasuk biaya sewa server/cloud, domain, layanan berbayar pihak ketiga (payment gateway, WhatsApp API, email provider), migrasi data besar, maupun audit keamanan khusus di luar scope paket.
          </p>
        </div>
      </section>
  );
}
