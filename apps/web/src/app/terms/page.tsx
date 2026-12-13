import type { Metadata } from "next";
import { TermsOfUseView } from "@/features/landing";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description:
    "Syarat & Ketentuan layanan langganan pengembangan software GiLabs (PT Griya Innovations Labs), kapasitas paket, dan 100% kepemilikan source code.",
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    title: "Syarat & Ketentuan | GiLabs",
    description:
      "Ketentuan layanan berlangganan pengembangan perangkat lunak GiLabs, hak kekayaan intelektual, dan kebijakan pembatalan.",
    url: "/terms",
    images: [
      {
        url: "/images/og-image.webp",
        width: 1200,
        height: 628,
        alt: "Syarat dan Ketentuan Layanan GiLabs",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Syarat & Ketentuan | GiLabs",
    description:
      "Ketentuan layanan berlangganan pengembangan perangkat lunak GiLabs, hak kekayaan intelektual, dan kebijakan pembatalan.",
    images: ["/images/og-image.webp"],
  },
};

export default function TermsPage() {
  return <TermsOfUseView />;
}
