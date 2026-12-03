import { Link } from "@/i18n/routing";
import type { LandingPlan } from "../types/landing.types";
import { FaqSection } from "./FaqSection";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { PricingSection } from "./PricingSection";

export interface PricingViewProps {
  plans: LandingPlan[];
  isAuthenticated: boolean;
}

export function PricingView({ plans, isAuthenticated }: PricingViewProps) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      <header className="border-b border-border/60">
        <div className="w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 py-3 flex items-center justify-between gap-4">
          <Link href="/" className="min-h-11 flex items-center cursor-pointer">
            <LandingBrandLogo />
          </Link>
          <nav
            aria-label="Navigasi Utama"
            className="flex items-center gap-6 text-xs text-muted-foreground"
          >
            <Link href="/" className="hover:text-foreground transition-colors cursor-pointer">
              Beranda
            </Link>
            {isAuthenticated ? (
              <Link href="/dashboard" className="hover:text-foreground transition-colors cursor-pointer">
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="hover:text-foreground transition-colors cursor-pointer">
                  Masuk
                </Link>
                <Link href="/signup" className="hover:text-foreground transition-colors cursor-pointer">
                  Daftar
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1">
        <PricingSection plans={plans} isAuthenticated={isAuthenticated} headingLevel="h1" />
        <FaqSection />
      </main>

      <footer className="py-10 max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 w-full flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-4 border-t border-border/60">
        <Link href="/" className="inline-flex items-center gap-2.5 hover:text-foreground transition-colors cursor-pointer">
          <LandingBrandLogo className="h-5" />
          <span>PT Griya Innovations Labs</span>
        </Link>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <Link href="/" className="hover:text-foreground transition-colors cursor-pointer">
            Beranda
          </Link>
          <Link href="/terms" className="hover:text-foreground transition-colors cursor-pointer">
            Syarat &amp; Ketentuan
          </Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors cursor-pointer">
            Kebijakan Privasi
          </Link>
          <Link href="/login" className="hover:text-foreground transition-colors cursor-pointer">
            Masuk
          </Link>
        </div>
      </footer>
    </div>
  );
}
