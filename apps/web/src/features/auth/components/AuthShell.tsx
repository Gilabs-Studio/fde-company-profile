import * as React from "react";
import { Link } from "@/i18n/routing";
import { ProgressiveImage } from "@/shared/ui/progressive-image";

export interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="relative min-h-screen bg-background text-foreground antialiased flex flex-col justify-between overflow-x-hidden">
      <div
        className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none opacity-35"
        aria-hidden="true"
      >
        <ProgressiveImage
          src="/images/black_silk_curtain_bg.webp"
          alt=""
          width={1376}
          height={768}
          loading="lazy"
          fetchPriority="low"
          decoding="async"
          wrapperClassName="w-full h-full"
          className="w-full h-full object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/85 to-background" />
      </div>

      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <Link
          href="/"
          className="font-bold text-sm tracking-tight text-foreground hover:opacity-80 transition-opacity cursor-pointer"
        >
          GiLabs
        </Link>
        <Link
          href="/"
          className="px-3 py-1.5 rounded-full bg-secondary text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          Beranda
        </Link>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 my-auto w-full py-8">
        <div className="w-full max-w-md threads-container p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-foreground tracking-tight">{title}</h1>
            {subtitle && (
              <p className="text-xs text-muted-foreground leading-relaxed">{subtitle}</p>
            )}
          </div>

          {children}
        </div>
      </main>

      <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
        <span>GiLabs - PT Griya Innovations Labs</span>
        <div className="flex items-center gap-4">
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
