import type { Metadata } from "next";
import { SOFTWARE_CALCULATOR_CONTENT } from "@/features/landing";
import { SoftwareCostCalculatorPage } from "@/routes/SoftwareCostCalculatorPage";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export const metadata: Metadata = {
  title: SOFTWARE_CALCULATOR_CONTENT.meta.title,
  description: SOFTWARE_CALCULATOR_CONTENT.meta.description,
  alternates: { canonical: "/kalkulator-biaya-software" },
  openGraph: {
    title: `${SOFTWARE_CALCULATOR_CONTENT.meta.title} | GiLabs`,
    description: SOFTWARE_CALCULATOR_CONTENT.meta.description,
    url: "/kalkulator-biaya-software",
    images: [
      {
        url: "/images/og-image.webp",
        width: 1200,
        height: 628,
        alt: "Kalkulator Biaya Pembuatan Software dan DaaS Indonesia oleh GiLabs",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SOFTWARE_CALCULATOR_CONTENT.meta.title} | GiLabs`,
    description: SOFTWARE_CALCULATOR_CONTENT.meta.description,
    images: ["/images/og-image.webp"],
  },
};

const CALCULATOR_STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
        {
          "@type": "ListItem",
          position: 2,
          name: "Kalkulator Biaya Software",
          item: `${SITE_URL}/kalkulator-biaya-software`,
        },
      ],
    },
    {
      "@type": "WebApplication",
      name: SOFTWARE_CALCULATOR_CONTENT.meta.title,
      url: `${SITE_URL}/kalkulator-biaya-software`,
      description: SOFTWARE_CALCULATOR_CONTENT.meta.description,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any",
      inLanguage: "id-ID",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "IDR",
      },
      provider: {
        "@id": `${SITE_URL}/#organization`,
      },
    },
    {
      "@type": "FAQPage",
      mainEntity: SOFTWARE_CALCULATOR_CONTENT.faqItems.map((item) => ({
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
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(CALCULATOR_STRUCTURED_DATA),
        }}
      />
      <SoftwareCostCalculatorPage />
    </>
  );
}
