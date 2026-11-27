import type { Metadata } from "next";
import { PrivacyPolicyView } from "@/features/landing";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Kebijakan Privasi PT Griya Innovations Labs (GiLabs) sesuai UU PDP No. 27 Tahun 2022 mengenai pengumpulan, penggunaan, penyimpanan, retensi, dan pelindungan Data Pribadi.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "Kebijakan Privasi | GiLabs — PT Griya Innovations Labs",
    description:
      "Penjelasan transparan mengenai pengelolaan Data Pribadi, cookies esensial, subprosesor, masa retensi, dan hak Subjek Data di layanan GiLabs.",
    url: "/privacy",
  },
};

export default function PrivacyPage() {
  return <PrivacyPolicyView />;
}
