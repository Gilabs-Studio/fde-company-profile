"use client";

import * as React from "react";
import { Plus } from "lucide-react";

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Apa arti unlimited request backlog jika tetap ada batas pengerjaan aktif?",
    answer:
      "Anda dapat menambahkan daftar permintaan fitur, perbaikan, atau modul baru sebanyak yang dibutuhkan ke dalam antrean backlog portal kapan saja. Tim engineering kami akan mengerjakan sesuai batas tugas* aktif paralel di paket Anda (1 di Starter, 2 di Growth, dan hingga 4 di Scale) berdasarkan urutan prioritas yang Anda tentukan.",
  },
  {
    question: "Apakah ada batasan jenis aplikasi untuk paket Starter Rp4,5 juta per bulan?",
    answer:
      "Tidak ada batasan jenis aplikasi maupun fitur. Di paket Starter, Anda tetap dapat mengajukan website bisnis, internal tools, aplikasi custom, integrasi API, hingga modul ERP bertahap. Perbedaannya hanya pada kapasitas pengerjaan (1 tugas* aktif dalam satu waktu) dan SLA respons portal maksimal 2 hari kerja, sementara fitur yang lebih kompleks dikerjakan secara bertahap sesuai prioritas backlog.",
  },
  {
    question: "Apakah paket Scale berarti saya mendapat dedicated team penuh waktu?",
    answer:
      "Tidak. Paket Scale menyediakan kapasitas pengerjaan paralel lebih besar (hingga 4 tugas* aktif bersamaan) dengan jalur komunikasi prioritas dan review arsitektur. Kapasitas dikelola secara fleksibel oleh tim engineering GiLabs, bukan menempatkan tim eksklusif penuh waktu untuk satu klien.",
  },
  {
    question: "Siapa yang menanggung biaya server, domain, dan layanan pihak ketiga?",
    answer:
      "Seluruh biaya infrastruktur dan layanan pihak ketiga (seperti sewa cloud/VPS, domain, email transaksional, payment gateway, atau API WhatsApp resmi) dibayarkan langsung oleh klien ke penyedia layanan masing-masing. Hal ini memastikan akun produksi dan kendali data tetap berada di tangan Anda.",
  },
  {
    question: "Apakah kode dan data tetap milik saya jika berhenti berlangganan?",
    answer:
      "Ya. Sejak hari pertama, seluruh source code, repository Git, skema database, dan konfigurasi yang kami bangun adalah 100% milik perusahaan Anda. Jika Anda berhenti berlangganan, semua aset dan aplikasi tetap berjalan normal di server Anda tanpa biaya lisensi tambahan.",
  },
  {
    question: "Bisakah saya menaikkan atau menurunkan paket di bulan berikutnya?",
    answer:
      "Bisa. Anda dapat menaikkan paket dari Starter ke Growth atau Scale kapan saja saat kebutuhan pengembangan bertambah, atau menyesuaikan kembali kapasitas pada siklus tagihan bulan berikutnya tanpa penalti.",
  },
];

export function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="landing-deferred-section relative z-10 py-16 sm:py-24 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-4 space-y-3">
          <h2 id="faq-heading" className="landing-title-grid2 text-3xl sm:text-4xl text-foreground">
            Pertanyaan yang sering diajukan
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Penjelasan transparan mengenai kapasitas pengerjaan, batasan paket, biaya infrastruktur, dan kepemilikan kode.
          </p>
        </div>

        <div className="lg:col-span-8 divide-y divide-border/60 border-t border-b border-border/60">
          {FAQ_ITEMS.map((item) => (
            <details key={item.question} className="group">
              <summary className="faq-summary min-h-11 py-5 flex items-center justify-between gap-4 text-sm sm:text-base font-normal text-foreground cursor-pointer hover:text-foreground/85 transition-colors">
                <span>{item.question}</span>
                <Plus
                  className="faq-plus h-4 w-4 text-muted-foreground shrink-0"
                  aria-hidden="true"
                />
              </summary>
              <p className="pb-5 pr-8 text-sm text-muted-foreground leading-relaxed">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
