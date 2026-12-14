import type { Metadata } from "next";
import { LEAN_SEO_PAGES } from "@/features/landing";
import { FdeIndonesiaPage } from "@/routes/FdeIndonesiaPage";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";
const CONTENT = LEAN_SEO_PAGES["fde-indonesia"];

export const metadata: Metadata = {
  title: CONTENT.meta.title,
  description: CONTENT.meta.description,
  alternates: { canonical: CONTENT.path },
  openGraph: {
    title: `${CONTENT.meta.title} | GiLabs - PT Griya Innovations Labs`,
    description: CONTENT.meta.description,
    url: CONTENT.path,
    images: [
      {
        url: "/images/og-image.webp",
        width: 1200,
        height: 628,
        alt: CONTENT.meta.ogAlt,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${CONTENT.meta.title} | GiLabs - PT Griya Innovations Labs`,
    description: CONTENT.meta.description,
    images: ["/images/og-image.webp"],
  },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
        {
          "@type": "ListItem",
          position: 2,
          name: CONTENT.breadcrumbName,
          item: `${SITE_URL}${CONTENT.path}`,
        },
      ],
    },
    {
      "@type": "Service",
      name: CONTENT.serviceName,
      alternateName: [
        "Jasa FDE Indonesia",
        "Jasa Forward Deployed Engineer Indonesia",
        "Jasa Forward Development Indonesia",
      ],
      description: CONTENT.meta.description,
      url: `${SITE_URL}${CONTENT.path}`,
      provider: { "@id": `${SITE_URL}/#organization` },
      areaServed: { "@type": "Country", name: "Indonesia" },
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Paket Langganan Forward Deployed Engineer GiLabs",
        itemListElement: CONTENT.pricing.plans.map((plan) => ({
          "@type": "Offer",
          price: String(plan.priceIDR),
          priceCurrency: "IDR",
          url: `${SITE_URL}/pricing`,
          availability: "https://schema.org/InStock",
          itemOffered: {
            "@type": "Service",
            name: `GiLabs ${plan.name}`,
            description: `${plan.capacity}. ${plan.responseSla}. Estimasi 1-7 hari kerja per tugas.`,
          },
        })),
      },
    },
    {
      "@type": "FAQPage",
      mainEntity: CONTENT.faq.items.map((item) => ({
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />
      <FdeIndonesiaPage />
    </>
  );
}
