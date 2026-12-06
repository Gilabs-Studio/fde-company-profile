import type { Metadata } from "next";
import { PricingPage } from "@/routes/PricingPage";
import { DEFAULT_LANDING_PLANS } from "@/features/landing";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export const metadata: Metadata = {
  title: "Harga Paket Langganan Pengembangan Software",
  description:
    "Paket langganan GiLabs mulai Rp4,5 juta per bulan: Starter, Growth, dan Scale dengan unlimited request backlog, kapasitas tugas* aktif paralel, dan 100% kepemilikan source code.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: "Harga Paket Langganan | GiLabs - PT Griya Innovations Labs",
    description:
      "Bandingkan paket Starter, Growth, dan Scale. Satu biaya bulanan, kode dan data 100% milik Anda.",
    url: "/pricing",
  },
  twitter: {
    title: "Harga Paket Langganan | GiLabs - PT Griya Innovations Labs",
    description:
      "Bandingkan paket Starter, Growth, dan Scale. Satu biaya bulanan, kode dan data 100% milik Anda.",
  },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Harga", item: `${SITE_URL}/pricing` },
      ],
    },
    ...DEFAULT_LANDING_PLANS.map((plan) => ({
      "@type": "Product",
      name: `GiLabs ${plan.name}`,
      description: plan.description,
      image: `${SITE_URL}/logo-gilabs.png`,
      brand: { "@type": "Brand", name: "GiLabs" },
      offers: {
        "@type": "Offer",
        price: String(plan.priceIDR),
        priceCurrency: "IDR",
        url: `${SITE_URL}/pricing`,
        availability: "https://schema.org/InStock",
      },
    })),
  ],
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />
      <PricingPage />
    </>
  );
}
