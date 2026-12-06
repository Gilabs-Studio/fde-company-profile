import type { Metadata } from "next";
import { ABOUT_US_CONTENT } from "@/features/landing";
import { AboutUsPage } from "@/routes/AboutUsPage";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export const metadata: Metadata = {
  title: ABOUT_US_CONTENT.meta.title,
  description: ABOUT_US_CONTENT.meta.description,
  alternates: { canonical: "/about-us" },
  openGraph: {
    title: `${ABOUT_US_CONTENT.meta.title} | GiLabs - PT Griya Innovations Labs`,
    description: ABOUT_US_CONTENT.meta.description,
    url: "/about-us",
    images: [
      {
        url: ABOUT_US_CONTENT.hero.imageSrc,
        alt: ABOUT_US_CONTENT.hero.imageAlt,
      },
    ],
  },
  twitter: {
    title: `${ABOUT_US_CONTENT.meta.title} | GiLabs - PT Griya Innovations Labs`,
    description: ABOUT_US_CONTENT.meta.description,
    images: [ABOUT_US_CONTENT.hero.imageSrc],
  },
};

const ABOUT_STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Tentang Kami", item: `${SITE_URL}/about-us` },
      ],
    },
    {
      "@type": "AboutPage",
      "@id": `${SITE_URL}/about-us#webpage`,
      url: `${SITE_URL}/about-us`,
      name: `${ABOUT_US_CONTENT.meta.title} | GiLabs - PT Griya Innovations Labs`,
      description: ABOUT_US_CONTENT.meta.description,
      inLanguage: "id-ID",
      mainEntity: {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "GiLabs",
        legalName: "PT Griya Innovations Labs",
        url: SITE_URL,
        email: ABOUT_US_CONTENT.cta.email,
        address: {
          "@type": "PostalAddress",
          addressLocality: "Semarang",
          addressCountry: "ID",
        },
      },
    },
  ],
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ABOUT_STRUCTURED_DATA) }}
      />
      <AboutUsPage />
    </>
  );
}
