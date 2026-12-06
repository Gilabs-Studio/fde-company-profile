import type { Metadata } from "next";
import { LandingPage } from "@/routes/LandingPage";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export const metadata: Metadata = {
  title: "GiLabs - Layanan Pengembangan Software Berlangganan | PT Griya Innovations Labs",
  description:
    "PT Griya Innovations Labs (GiLabs) membantu perusahaan membangun website, internal tools, aplikasi custom, integrasi API, dan ERP dengan satu biaya bulanan. Kode sumber dan data 100% milik Anda.",
  alternates: {
    canonical: "/",
  },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "GiLabs",
      alternateName: "PT Griya Innovations Labs",
      legalName: "PT Griya Innovations Labs",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logo-gilabs.png`,
      },
      address: {
        "@type": "PostalAddress",
        addressLocality: "Semarang",
        addressCountry: "ID",
      },
      description:
        "PT Griya Innovations Labs (GiLabs) adalah perusahaan pengembang perangkat lunak yang menyediakan layanan pengembangan software bisnis berbasis langganan bulanan.",
      areaServed: {
        "@type": "Country",
        name: "Indonesia",
      },
      contactPoint: [
        {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: "hello@gilabs.id",
          availableLanguage: ["Indonesian", "English"],
        },
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "GiLabs - PT Griya Innovations Labs",
      inLanguage: "id-ID",
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
    },
    {
      "@type": "Service",
      "@id": `${SITE_URL}/#service`,
      name: "Layanan Pengembangan Software Berlangganan GiLabs",
      serviceType: "Software Development Subscription",
      provider: {
        "@id": `${SITE_URL}/#organization`,
      },
      areaServed: {
        "@type": "Country",
        name: "Indonesia",
      },
      description:
        "Pengembangan website bisnis, internal tools, aplikasi custom, integrasi API, dan modul ERP secara bertahap dengan kapasitas tugas* aktif paralel sesuai paket dan 100% kepemilikan source code.",
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Paket Langganan Pengembangan Software GiLabs",
        itemListElement: [
          {
            "@type": "Offer",
            name: "Starter",
            price: "4500000",
            priceCurrency: "IDR",
            url: `${SITE_URL}/pricing`,
            description:
              "1 tugas* aktif dalam satu waktu untuk semua jenis aplikasi & fitur dengan unlimited request backlog.",
          },
          {
            "@type": "Offer",
            name: "Growth",
            price: "8000000",
            priceCurrency: "IDR",
            url: `${SITE_URL}/pricing`,
            description:
              "2 tugas* aktif paralel untuk semua jenis aplikasi & fitur dengan update progres rutin tiap 2-4 hari kerja.",
          },
          {
            "@type": "Offer",
            name: "Scale",
            price: "14000000",
            priceCurrency: "IDR",
            url: `${SITE_URL}/pricing`,
            description:
              "Hingga 4 tugas* aktif paralel untuk semua jenis aplikasi & fitur dengan review arsitektur dan jalur komunikasi prioritas.",
          },
        ],
      },
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "Apa arti unlimited request backlog jika tetap ada batas pengerjaan aktif?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Anda dapat menambahkan daftar permintaan fitur, perbaikan, atau modul baru sebanyak yang dibutuhkan ke dalam antrean backlog portal kapan saja. Tim engineering kami akan mengerjakan sesuai batas tugas* aktif paralel di paket Anda (1 di Starter, 2 di Growth, dan hingga 4 di Scale) berdasarkan urutan prioritas yang Anda tentukan.",
          },
        },
        {
          "@type": "Question",
          name: "Siapa yang menanggung biaya server, domain, dan layanan pihak ketiga?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Seluruh biaya infrastruktur dan layanan pihak ketiga (seperti sewa cloud/VPS, domain, email transaksional, payment gateway, atau API WhatsApp resmi) dibayarkan langsung oleh klien ke penyedia layanan masing-masing. Hal ini memastikan akun produksi dan kendali data tetap berada di tangan Anda.",
          },
        },
        {
          "@type": "Question",
          name: "Apakah kode dan data tetap milik saya jika berhenti berlangganan?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Ya. Sejak hari pertama, seluruh source code, repository Git, skema database, dan konfigurasi yang kami bangun adalah 100% milik perusahaan Anda. Jika Anda berhenti berlangganan, semua aset dan aplikasi tetap berjalan normal di server Anda tanpa biaya lisensi tambahan.",
          },
        },
        {
          "@type": "Question",
          name: "Bisakah saya menaikkan atau menurunkan paket di bulan berikutnya?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Bisa. Anda dapat menaikkan paket dari Starter ke Growth atau Scale kapan saja saat kebutuhan pengembangan bertambah, atau menyesuaikan kembali kapasitas pada siklus tagihan bulan berikutnya tanpa penalti.",
          },
        },
      ],
    },
  ],
};

export default function Page() {
  return (
    <>
      <link
        rel="preload"
        as="image"
        href="/images/hero-video-frame.webp"
        type="image/webp"
        fetchPriority="high"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />
      <LandingPage />
    </>
  );
}
