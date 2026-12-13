import type { NextConfig } from "next";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || "http://127.0.0.1:8085";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: false,
  },
  experimental: {
    inlineCss: true,
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  async headers() {
    const privatePaths = [
      "dashboard", "requests", "billing", "assets", "workspace", "team", "clients",
      "account", "schedule", "checkout", "forgot-password", "auth", "admin", "apps",
      "consultations", "feedback", "notifications",
    ];
    return privatePaths.flatMap((p) => [
      { source: `/${p}`, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: `/${p}/:path*`, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ]);
  },
  async redirects() {
    return [
      // Legacy i18n root URLs -> permanent 308/301 to canonical root
      {
        source: "/id",
        destination: "/",
        permanent: true,
      },
      {
        source: "/en",
        destination: "/",
        permanent: true,
      },
      // Legacy GSC URLs mapped by exact search intent (from gilabs.id Search Console export)
      {
        source: "/id/software-house",
        destination: "/daas-indonesia",
        permanent: true,
      },
      {
        source: "/id/aplikasi-custom",
        destination: "/fde-indonesia",
        permanent: true,
      },
      {
        source: "/id/sistem-informasi",
        destination: "/fde-indonesia",
        permanent: true,
      },
      {
        source: "/id/website-klinik",
        destination: "/industry/pendidikan-kesehatan",
        permanent: true,
      },
      {
        source: "/id/website-kontraktor-properti",
        destination: "/industry/properti-konstruksi",
        permanent: true,
      },
      {
        source: "/id/website-premium",
        destination: "/pricing",
        permanent: true,
      },
      {
        source: "/id/website-corporate",
        destination: "/daas-indonesia",
        permanent: true,
      },
      {
        source: "/id/work-results",
        destination: "/studi-kasus",
        permanent: true,
      },
      {
        source: "/id/templates",
        destination: "/studi-kasus",
        permanent: true,
      },
      {
        source: "/en/templates",
        destination: "/studi-kasus",
        permanent: true,
      },
      {
        source: "/id/jasa-website-semarang",
        destination: "/about-us",
        permanent: true,
      },
      {
        source: "/id/jasa-website-:city",
        destination: "/daas-indonesia",
        permanent: true,
      },
      // Catch-all for any remaining legacy locale paths
      {
        source: "/id/:path*",
        destination: "/",
        permanent: true,
      },
      {
        source: "/en/:path*",
        destination: "/",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
