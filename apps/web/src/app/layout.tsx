import type { Metadata } from "next";
import { IBM_Plex_Mono, Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "GiLabs — Layanan Pengembangan Software Berlangganan | PT Griya Innovations Labs",
    template: "%s | GiLabs",
  },
  description:
    "PT Griya Innovations Labs (GiLabs) menyediakan layanan pengembangan software bisnis berlangganan bulanan: website, internal tools, aplikasi custom, integrasi API, dan ERP. Kode sumber dan data 100% milik Anda.",
  applicationName: "GiLabs",
  authors: [{ name: "PT Griya Innovations Labs", url: SITE_URL }],
  creator: "PT Griya Innovations Labs",
  publisher: "PT Griya Innovations Labs",
  keywords: [
    "GiLabs",
    "PT Griya Innovations Labs",
    "jasa pembuatan aplikasi berlangganan",
    "software development subscription Indonesia",
    "pengembangan software bisnis",
    "jasa pembuatan website perusahaan",
    "aplikasi custom bisnis",
    "pengembangan ERP Indonesia",
    "software house Indonesia",
    "internal tools",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE_URL,
    siteName: "GiLabs — PT Griya Innovations Labs",
    title: "GiLabs — Layanan Pengembangan Software Berlangganan",
    description:
      "Satu biaya bulanan untuk terus mengembangkan software bisnis Anda. Dari website dan internal tools hingga custom applications dan ERP, kode dan data 100% milik Anda.",
    images: [
      {
        url: "/logo-gilabs.png",
        width: 512,
        height: 512,
        alt: "Logo GiLabs — PT Griya Innovations Labs",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "GiLabs — Layanan Pengembangan Software Berlangganan",
    description:
      "Satu biaya bulanan untuk terus mengembangkan software bisnis Anda. Kode sumber dan infrastruktur 100% milik Anda.",
    images: ["/logo-gilabs.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: "/logo-gilabs.png",
    shortcut: "/favicon.ico",
  },
};

const THEME_INIT_SCRIPT =
  'try{var t=localStorage.getItem("gilabs-theme");if(t!=="light"&&t!=="dark"){t="dark";}document.documentElement.dataset.theme=t;var m=document.querySelector(\'meta[name="color-scheme"]\');if(m){m.setAttribute("content",t);}}catch(e){}';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning className={`${inter.variable} ${ibmPlexMono.variable}`}>
      <head>
        <meta name="color-scheme" content="dark light" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="bg-background text-foreground antialiased min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
