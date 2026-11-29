import * as React from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";

export interface LegalTocItem {
  id: string;
  label: string;
}

export interface LegalDocumentLayoutProps {
  activePage: "privacy" | "terms";
  eyebrow: string;
  title: string;
  effectiveDate: string;
  summary: string;
  toc: LegalTocItem[];
  children: React.ReactNode;
}

export function LegalDocumentLayout({
  activePage,
  eyebrow,
  title,
  effectiveDate,
  summary,
  toc,
  children,
}: LegalDocumentLayoutProps) {
  return (
    <div className="relative min-h-screen bg-background text-foreground flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      <header className="sticky top-0 z-30 bg-background/90 backdrop-blur-md border-b border-border/60">
        <div className="w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12 py-4 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 min-h-11 cursor-pointer">
            <span className="font-semibold tracking-tight text-base text-foreground">GiLabs</span>
            <span className="hidden sm:inline-block text-xs text-muted-foreground pl-3 border-l border-border">
              PT Griya Innovations Labs
            </span>
          </Link>

          <nav aria-label="Navigasi dokumen legal" className="flex items-center gap-4 sm:gap-6 text-xs">
            <Link
              href="/terms"
              aria-current={activePage === "terms" ? "page" : undefined}
              className={cn(
                "py-2 transition-colors cursor-pointer",
                activePage === "terms"
                  ? "text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Syarat &amp; Ketentuan
            </Link>
            <Link
              href="/privacy"
              aria-current={activePage === "privacy" ? "page" : undefined}
              className={cn(
                "py-2 transition-colors cursor-pointer",
                activePage === "privacy"
                  ? "text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Kebijakan Privasi
            </Link>
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary-hover transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Beranda</span>
            </Link>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12 py-12 sm:py-16"
      >
        <div className="max-w-3xl space-y-4 pb-10 border-b border-border/60">
          <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
            {eyebrow}
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground leading-tight">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            {summary}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span>
              <strong className="text-foreground font-medium">Berlaku sejak:</strong> {effectiveDate}
            </span>
            <span>
              <strong className="text-foreground font-medium">Badan Hukum:</strong> PT Griya Innovations Labs
            </span>
            <span>
              <strong className="text-foreground font-medium">Website:</strong>{" "}
              <a
                href="https://gilabs.id"
                className="text-foreground underline underline-offset-4 hover:opacity-80 cursor-pointer"
              >
                https://gilabs.id
              </a>
            </span>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <aside className="lg:col-span-4 lg:sticky lg:top-24">
            <nav
              aria-label="Daftar isi dokumen"
              className="threads-container-raised p-5 space-y-3"
            >
              <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Daftar Isi
              </h2>
              <ol className="space-y-1.5 text-xs text-muted-foreground">
                {toc.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="block py-1 hover:text-foreground transition-colors cursor-pointer"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <article className="lg:col-span-8 space-y-10 text-sm text-muted-foreground leading-relaxed">
            {children}
          </article>
        </div>
      </main>

      <footer className="py-10 max-w-6xl mx-auto px-6 sm:px-10 lg:px-12 w-full flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-4 border-t border-border/60">
        <span>© {new Date().getFullYear()} GiLabs - PT Griya Innovations Labs</span>
        <div className="flex flex-wrap items-center gap-6">
          <Link href="/" className="hover:text-foreground transition-colors cursor-pointer">
            Beranda
          </Link>
          <Link href="/checkout" className="hover:text-foreground transition-colors cursor-pointer">
            Checkout
          </Link>
          <Link href="/terms" className="hover:text-foreground transition-colors cursor-pointer">
            Syarat &amp; Ketentuan
          </Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors cursor-pointer">
            Kebijakan Privasi
          </Link>
        </div>
      </footer>
    </div>
  );
}
