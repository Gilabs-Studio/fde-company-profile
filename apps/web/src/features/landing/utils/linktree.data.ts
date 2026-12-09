import type { LinktreeLinkItem, LinktreeSocialItem } from "../types/landing.types";

export const LINKTREE_WHATSAPP_DISPLAY = "+62 813-6795-4062";
export const LINKTREE_WHATSAPP_URL =
  "https://wa.me/6281367954062?text=Halo%20Tim%20GiLabs%2C%20saya%20ingin%20konsultasi.";

export const LINKTREE_PROFILE = {
  handle: "@gilabs.id",
  name: "GiLabs",
  tagline: "FDE · DaaS · Custom Software",
  bio: "Engineering team & produk digital siap pakai untuk bisnis di Indonesia.",
  avatarSrc: "/images/linktree-logo.webp",
  avatarAlt: "Logo GiLabs",
  metaTitle: "GiLabs Links — FDE, DaaS, GrowGi, SalesView & Kontak",
  metaDescription:
    "Kumpulan tautan resmi GiLabs (PT Griya Innovations Labs): FDE, DaaS & Custom Software, GrowGi (POS, HRIS & Pembukuan mulai Rp98rb), SalesView ERP, WhatsApp, Instagram, TikTok, dan LinkedIn.",
} as const;

export const LINKTREE_SOCIALS: ReadonlyArray<LinktreeSocialItem> = [
  {
    id: "whatsapp",
    label: `WhatsApp ${LINKTREE_WHATSAPP_DISPLAY}`,
    href: LINKTREE_WHATSAPP_URL,
    external: true,
    icon: "whatsapp",
  },
  {
    id: "instagram",
    label: "Instagram @gilabs.id",
    href: "https://www.instagram.com/gilabs.id/",
    external: true,
    icon: "instagram",
  },
  {
    id: "tiktok",
    label: "TikTok @gilabs.id",
    href: "https://www.tiktok.com/@gilabs.id",
    external: true,
    icon: "tiktok",
  },
  {
    id: "linkedin",
    label: "LinkedIn GiLabs",
    href: "https://www.linkedin.com/company/113306920/",
    external: true,
    icon: "linkedin",
  },
  {
    id: "website",
    label: "Website gilabs.id",
    href: "/",
    external: false,
    icon: "gilabs",
  },
];

export const LINKTREE_FEATURED_LINK: LinktreeLinkItem = {
  id: "gilabs-main",
  title: "gilabs.id — FDE, DaaS & Custom Software",
  subtitle: "Forward-Deployed Engineering & tim software berdedikasi tanpa biaya rekrutmen.",
  href: "/",
  external: false,
  icon: "gilabs",
  featured: true,
  imageSrc: "/images/hero-video-frame.webp",
  imageAlt: "GiLabs Forward-Deployed Engineering, DaaS, dan Custom Software",
};

export const LINKTREE_LINKS: ReadonlyArray<LinktreeLinkItem> = [
  {
    id: "whatsapp-cta",
    title: `Chat Admin`,
    subtitle: "Konsultasi langsung kebutuhan custom software, GrowGi, atau SalesView.",
    href: LINKTREE_WHATSAPP_URL,
    external: true,
    icon: "whatsapp",
  },
  {
    id: "growgi",
    title: "GrowGi — POS, HRIS & Pembukuan Mulai Rp98rb",
    subtitle:
      "Aplikasi kasir POS offline-first, pembukuan SAK EMKM, dan HRIS payroll otomatis untuk toko & UMKM.",
    href: "https://growgi.gilabs.id/id",
    external: true,
    icon: "growgi",
    imageSrc: "/images/linktree-growgi.webp",
    imageAlt: "GrowGi - Platform Bisnis UMKM Offline-First (POS Kasir, Pembukuan SAK EMKM, HRIS Payroll)",
  },
  {
    id: "salesview",
    title: "SalesView — Enterprise ERP Platform",
    subtitle:
      "Sistem ERP terintegrasi untuk manajemen CRM, penjualan, stok inventori, akuntansi, dan HRIS.",
    href: "https://salesview.id/en",
    external: true,
    icon: "salesview",
    imageSrc: "/images/linktree-salesview.webp",
    imageAlt: "SalesView - Enterprise ERP Dashboard",
  },
  {
    id: "instagram",
    title: "Instagram (@gilabs.id)",
    subtitle: "Update produk, insight engineering & aktivitas tim GiLabs.",
    href: "https://www.instagram.com/gilabs.id/",
    external: true,
    icon: "instagram",
  },
  {
    id: "tiktok",
    title: "TikTok (@gilabs.id)",
    subtitle: "Konten singkat seputar software engineering & bisnis digital.",
    href: "https://www.tiktok.com/@gilabs.id",
    external: true,
    icon: "tiktok",
  },
  {
    id: "linkedin",
    title: "LinkedIn — PT Griya Innovations Labs",
    subtitle: "Profil perusahaan, kolaborasi & rekrutmen GiLabs.",
    href: "https://www.linkedin.com/company/113306920/",
    external: true,
    icon: "linkedin",
  },
];
