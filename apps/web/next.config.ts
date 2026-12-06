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
  // sementara
  async redirects() {
    return [
      {
        source: "/id",
        destination: "/",
        permanent: false,
      },
      {
        source: "/en",
        destination: "/",
        permanent: false,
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
