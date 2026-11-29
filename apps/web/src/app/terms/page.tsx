import type { Metadata } from "next";
import { TermsOfUseView } from "@/features/landing";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description:
    "Syarat & Ketentuan penggunaan layanan pengembangan software berlangganan GiLabs oleh PT Griya Innovations Labs, termasuk kapasitas paket, pembayaran, dan 100% kepemilikan source code.",
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    title: "Syarat & Ketentuan | GiLabs - PT Griya Innovations Labs",
    description:
      "Ketentuan layanan berlangganan pengembangan perangkat lunak GiLabs, hak kekayaan intelektual, penagihan Xendit, dan kebijakan pembatalan.",
    url: "/terms",
  },
};

export default function TermsPage() {
  return <TermsOfUseView />;
}
