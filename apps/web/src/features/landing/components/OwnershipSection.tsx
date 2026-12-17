"use client";

import * as React from "react";
import { ArrowRight, GitBranch, Server } from "lucide-react";

export function OwnershipSection() {
  return (
    <section
      id="ownership"
      aria-labelledby="ownership-heading"
      className="landing-deferred-section relative z-10 py-16 sm:py-24 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12"
    >
      <h2
        id="ownership-heading"
        className="landing-title-grid2 text-3xl sm:text-4xl text-foreground mb-10"
      >
        100% milik Anda, bebas vendor lock-in dan siap self-host.
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 ownership-card-primary p-7 sm:p-10 min-h-80 sm:min-h-96 flex flex-col justify-between gap-12">
          <svg
            viewBox="0 0 640 640"
            fill="currentColor"
            aria-hidden="true"
            className="ownership-watermark pointer-events-none absolute -right-10 -bottom-10 w-64 h-64 sm:w-80 sm:h-80"
          >
            <g transform="translate(0,640) scale(0.1,-0.1)">
              <path d="M780 3200 l0 -2620 1090 0 1090 0 0 435 0 435 -655 0 -655 0 0 1750 0 1750 900 0 900 0 0 -530 0 -530 435 0 435 0 0 965 0 965 -1770 0 -1770 0 0 -2620z" />
              <path d="M2550 2965 l0 -435 450 0 450 0 0 -975 0 -975 1090 0 1090 0 0 435 0 435 -655 0 -655 0 0 975 0 975 -885 0 -885 0 0 -435z" />
            </g>
          </svg>

          <p className="relative z-10 landing-title-quote text-2xl sm:text-3xl lg:text-4xl max-w-xl">
            Seluruh source code, repository Git, dan hak kekayaan intelektual 100% milik perusahaan Anda sejak hari pertama
          </p>

          <div className="relative z-10 flex items-center gap-3.5">
            <GitBranch className="h-6 w-6 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-sm font-normal">Bebas Vendor Lock-In</div>
              <div className="text-xs ownership-ink-muted">
                Kode terbuka untuk diaudit, dipindahkan, atau dilanjutkan tim internal Anda kapan saja
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 ownership-card-accent p-7 sm:p-10 min-h-80 sm:min-h-96 flex flex-col justify-between gap-12">
          <p className="relative z-10 landing-title-quote text-2xl sm:text-3xl lg:text-4xl max-w-xl">
            Siap self-host langsung di server atau akun cloud milik Anda sendiri, tanpa terikat platform tertutup
          </p>

          <div className="flex items-center gap-3.5">
            <Server className="h-6 w-6 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-sm font-normal">Kendali Penuh Data &amp; Self-Hosting</div>
              <div className="text-xs ownership-ink-muted">
                Data operasional tetap di server Anda dan tidak pernah dipakai untuk melatih model pihak ketiga
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 pt-5 border-t border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>
          Berhenti berlangganan kapan saja tanpa kehilangan akses. Semua kode, database, dan aplikasi tetap berjalan mandiri di server Anda.
        </span>
        <a
          href="#harga"
          className="inline-flex items-center gap-1.5 text-foreground/85 hover:text-foreground transition-colors cursor-pointer shrink-0"
        >
          <span>Bandingkan kapasitas paket</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
