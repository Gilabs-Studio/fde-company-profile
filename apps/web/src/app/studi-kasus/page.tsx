import type { Metadata } from "next";
import { CASE_STUDIES, CASE_STUDIES_INDEX_FAQS } from "@/features/landing";
import { CaseStudiesPage } from "@/routes/CaseStudiesPage";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export const metadata: Metadata = {
  title: "Studi Kasus Software Custom & Sistem Internal Bisnis",
  description:
    "Cerita implementasi nyata dan skenario referensi sistem ERP, CRM, POS, dan aplikasi internal bisnis dari tim engineering GiLabs di Semarang.",
  alternates: { canonical: "/studi-kasus" },
  openGraph: {
    type: "website",
    title: "Studi Kasus Software Custom & Sistem Internal Bisnis | GiLabs",
    description:
      "Cerita implementasi nyata dan skenario referensi sistem ERP, CRM, POS, dan aplikasi internal bisnis oleh GiLabs melalui langganan bulanan.",
    url: "/studi-kasus",
    images: [
      {
        url: "/images/case-studies/salesview-erp/banner.webp",
        alt: "Studi Kasus Platform ERP, POS, CRM, dan Finance SalesView GiLabs",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Studi Kasus Software Custom & Sistem Internal Bisnis | GiLabs",
    description:
      "Pelajari bagaimana masalah operasional diubah menjadi sistem ERP, CRM, POS, dan aplikasi internal milik penuh bersama GiLabs.",
    images: ["/images/case-studies/salesview-erp/banner.webp"],
  },
};

const CASE_STUDIES_STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
        {
          "@type": "ListItem",
          position: 2,
          name: "Studi Kasus",
          item: `${SITE_URL}/studi-kasus`,
        },
      ],
    },
    {
      "@type": "CollectionPage",
      "@id": `${SITE_URL}/studi-kasus#collection`,
      url: `${SITE_URL}/studi-kasus`,
      name: "Studi Kasus Software Custom & Sistem Internal Bisnis GiLabs",
      inLanguage: "id-ID",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#organization` },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: CASE_STUDIES.map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: item.title,
          url: `${SITE_URL}/studi-kasus/${item.slug}`,
        })),
      },
    },
    {
      "@type": "FAQPage",
      mainEntity: CASE_STUDIES_INDEX_FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    },
  ],
};

export default function CaseStudiesRoute() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(CASE_STUDIES_STRUCTURED_DATA),
        }}
      />
      <CaseStudiesPage />
    </>
  );
}
