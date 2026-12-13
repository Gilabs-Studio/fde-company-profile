import type { Metadata } from "next";
import { CaraKerjaPage } from "@/routes/CaraKerjaPage";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export const metadata: Metadata = {
  title: "Cara Kerja Langganan Software & FDE",
  description:
    "Lihat alur kerja GiLabs dari pengajuan fitur, konfirmasi estimasi FDE, pantauan progres di Workspace, hingga rilis kode sumber ke server Anda.",
  alternates: { canonical: "/cara-kerja" },
  openGraph: {
    title: "Cara Kerja Langganan Software & FDE | GiLabs",
    description:
      "Alur kerja GiLabs dari pengajuan fitur, konfirmasi estimasi FDE, hingga penyerahan kode sumber penuh ke server Anda.",
    url: "/cara-kerja",
    images: [
      {
        url: "/images/og-image.webp",
        width: 1200,
        height: 628,
        alt: "Cara Kerja Layanan Pengembangan Software Berlangganan GiLabs",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Cara Kerja Langganan Software & FDE | GiLabs",
    description:
      "Alur kerja pengembangan software berlangganan GiLabs dari pengajuan fitur hingga source code 100% milik Anda.",
    images: ["/images/og-image.webp"],
  },
};

const HOWTO_STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Cara Kerja", item: `${SITE_URL}/cara-kerja` },
      ],
    },
    {
      "@type": "HowTo",
      name: "Alur Pengerjaan Software di Portal GiLabs",
      description:
        "Tahapan pengiriman pengajuan aplikasi, peninjauan oleh Forward Deployed Engineer, pemantauan progres di Workspace, hingga serah terima source code penuh.",
      step: [
        {
          "@type": "HowToStep",
          position: 1,
          name: "Isi formulir dan pilih gaya tampilan",
          text: "Tuliskan kebutuhan aplikasi, susun daftar fitur awal, dan pilih gaya antarmuka beserta palet 3 warna melalui formulir studio.",
        },
        {
          "@type": "HowToStep",
          position: 2,
          name: "Tinjauan FDE dan pengaturan prioritas",
          text: "Forward Deployed Engineer meninjau kebutuhan serta mengonfirmasi estimasi, sementara Anda bebas mengatur urutan antrean backlog.",
        },
        {
          "@type": "HowToStep",
          position: 3,
          name: "Pantau progres Gantt dan diskusi di Workspace",
          text: "Ikuti penyelesaian fitur secara bertahap lewat Daftar Fitur, Timeline Gantt, dan ruang diskusi Workspace.",
        },
        {
          "@type": "HowToStep",
          position: 4,
          name: "Unduh source code dan jalankan di server Anda",
          text: "Unduh arsip source code dari menu Asset dan kelola pemasangan ke server perusahaan Anda melalui menu Aplikasi.",
        },
      ],
    },
  ],
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(HOWTO_STRUCTURED_DATA) }}
      />
      <CaraKerjaPage />
    </>
  );
}
