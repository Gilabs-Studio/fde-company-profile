import type { Metadata } from "next";
import { PrivacyPolicyView } from "@/features/landing";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Kebijakan Privasi PT Griya Innovations Labs (GiLabs) sesuai UU PDP No. 27 Tahun 2022 tentang pengelolaan dan pelindungan Data Pribadi.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "Kebijakan Privasi | GiLabs",
    description:
      "Penjelasan transparan mengenai pengelolaan Data Pribadi, cookies esensial, masa retensi, dan hak Subjek Data di layanan GiLabs.",
    url: "/privacy",
    images: [
      {
        url: "/images/og-image.webp",
        width: 1200,
        height: 628,
        alt: "Kebijakan Privasi GiLabs",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kebijakan Privasi | GiLabs",
    description:
      "Kebijakan Privasi PT Griya Innovations Labs (GiLabs) sesuai UU PDP No. 27 Tahun 2022.",
    images: ["/images/og-image.webp"],
  },
};

export default function PrivacyPage() {
  return <PrivacyPolicyView />;
}
