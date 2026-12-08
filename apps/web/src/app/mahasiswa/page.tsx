import type { Metadata } from "next";
import { MAHASISWA_BASE_PRICE_IDR, MAHASISWA_CONTENT } from "@/features/landing";
import { MahasiswaPage } from "@/routes/MahasiswaPage";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export const metadata: Metadata = {
  title: MAHASISWA_CONTENT.meta.title,
  description: MAHASISWA_CONTENT.meta.description,
  alternates: { canonical: "/mahasiswa" },
  openGraph: {
    title: `${MAHASISWA_CONTENT.meta.title} | GiLabs - PT Griya Innovations Labs`,
    description: MAHASISWA_CONTENT.meta.description,
    url: "/mahasiswa",
    images: [
      {
        url: "/images/mahasiswa-og.webp",
        width: 1200,
        height: 630,
        alt: "GiLabs Paket Mahasiswa - Rp300 Ribu, Project Langsung Jadi",
      },
    ],
  },
  twitter: {
    title: `${MAHASISWA_CONTENT.meta.title} | GiLabs - PT Griya Innovations Labs`,
    description: MAHASISWA_CONTENT.meta.description,
    images: ["/images/mahasiswa-og.webp"],
  },
};

const MAHASISWA_STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Paket Mahasiswa", item: `${SITE_URL}/mahasiswa` },
      ],
    },
    {
      "@type": "Product",
      name: "GiLabs Paket Mahasiswa (Web CRUD Sederhana)",
      description: MAHASISWA_CONTENT.meta.description,
      image: `${SITE_URL}/images/mahasiswa-og.webp`,
      brand: { "@type": "Brand", name: "GiLabs" },
      offers: {
        "@type": "Offer",
        price: String(MAHASISWA_BASE_PRICE_IDR),
        priceCurrency: "IDR",
        url: `${SITE_URL}/mahasiswa`,
        availability: "https://schema.org/LimitedAvailability",
      },
    },
    {
      "@type": "FAQPage",
      mainEntity: MAHASISWA_CONTENT.faqItems.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ],
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(MAHASISWA_STRUCTURED_DATA) }}
      />
      <MahasiswaPage />
    </>
  );
}
