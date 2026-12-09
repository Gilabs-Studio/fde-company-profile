import type { Metadata } from "next";
import { LINKTREE_PROFILE } from "@/features/landing";
import { LinktreePage } from "@/routes/LinktreePage";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export const metadata: Metadata = {
  title: LINKTREE_PROFILE.metaTitle,
  description: LINKTREE_PROFILE.metaDescription,
  alternates: { canonical: "/linktree" },
  openGraph: {
    title: `${LINKTREE_PROFILE.metaTitle} | GiLabs - PT Griya Innovations Labs`,
    description: LINKTREE_PROFILE.metaDescription,
    url: "/linktree",
    images: [
      {
        url: "/images/og-image.webp",
        width: 1200,
        height: 630,
        alt: "GiLabs Links - FDE, DaaS, Custom Software, GrowGi & SalesView",
      },
    ],
  },
  twitter: {
    title: `${LINKTREE_PROFILE.metaTitle} | GiLabs - PT Griya Innovations Labs`,
    description: LINKTREE_PROFILE.metaDescription,
    images: ["/images/og-image.webp"],
  },
};

const LINKTREE_STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  mainEntity: {
    "@type": "Organization",
    name: "GiLabs (PT Griya Innovations Labs)",
    alternateName: LINKTREE_PROFILE.handle,
    url: SITE_URL,
    sameAs: [
      "https://www.instagram.com/gilabs.id/",
      "https://www.tiktok.com/@gilabs.id",
      "https://www.linkedin.com/company/113306920/",
      "https://growgi.gilabs.id/id",
      "https://salesview.id/en",
    ],
  },
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(LINKTREE_STRUCTURED_DATA) }}
      />
      <LinktreePage />
    </>
  );
}
