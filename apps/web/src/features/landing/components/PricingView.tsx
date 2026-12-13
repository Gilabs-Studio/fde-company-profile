import { Link } from "@/i18n/routing";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import type { LandingPlan } from "../types/landing.types";
import { FaqSection } from "./FaqSection";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { LANDING_NAV_LINKS, LandingHeader } from "./LandingHeader";
import { PricingSection } from "./PricingSection";

export interface PricingViewProps {
  plans: LandingPlan[];
  isAuthenticated: boolean;
  user?: { name: string; email: string } | null;
  onLogout?: () => Promise<void> | void;
}

export function PricingView({ plans, isAuthenticated, user, onLogout }: PricingViewProps) {
  return (
    <div className="landing-root relative min-h-svh bg-background text-foreground flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      {/* Persistent subtle silk curtain backdrop (consistent with LandingView) */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-20" aria-hidden="true">
        <ProgressiveImage
          src="/images/black_silk_curtain_bg.webp"
          alt=""
          width={1376}
          height={768}
          loading="lazy"
          fetchPriority="low"
          decoding="async"
          wrapperClassName="h-full w-full"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-linear-to-b from-background/60 via-background/90 to-background" />
      </div>

      <LandingHeader
        headerSurface="dark"
        positionMode="fixed"
        activePath="/pricing"
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={onLogout}
      />

      <main id="main-content" tabIndex={-1} className="relative z-10 flex-1 pt-16 sm:pt-20">
        <PricingSection plans={plans} isAuthenticated={isAuthenticated} headingLevel="h1" />
        <FaqSection />
      </main>

      <footer className="relative z-10 py-10 max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 w-full flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-4 border-t border-border/40">
        <Link href="/" className="inline-flex items-center gap-2.5 hover:text-foreground transition-colors cursor-pointer">
          <LandingBrandLogo className="h-5" />
          <span>PT Griya Innovations Labs</span>
        </Link>
        <div className="flex flex-wrap items-center justify-center md:justify-end gap-x-6 gap-y-2">
          {LANDING_NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              {item.label}
            </Link>
          ))}
          <Link href="/daas-indonesia" className="hover:text-foreground transition-colors cursor-pointer">
            DaaS Indonesia
          </Link>
          <Link href="/fde-indonesia" className="hover:text-foreground transition-colors cursor-pointer">
            FDE Indonesia
          </Link>
          <Link href="/kalkulator-biaya-software" className="hover:text-foreground transition-colors cursor-pointer">
            Kalkulator Biaya
          </Link>
          <Link href="/mahasiswa" className="hover:text-foreground transition-colors cursor-pointer">
            Paket Mahasiswa
          </Link>
          <Link href="/terms" className="hover:text-foreground transition-colors cursor-pointer">
            Syarat &amp; Ketentuan
          </Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors cursor-pointer">
            Kebijakan Privasi
          </Link>
          <Link href="/signup" className="hover:text-foreground transition-colors cursor-pointer">
            Daftar
          </Link>
          <Link href="/login" className="hover:text-foreground transition-colors cursor-pointer">
            Masuk
          </Link>
        </div>
      </footer>
    </div>
  );
}
