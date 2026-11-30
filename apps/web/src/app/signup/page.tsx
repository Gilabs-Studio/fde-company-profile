import type { Metadata } from "next";
import * as React from "react";
import { SignUpPage } from "@/routes/auth/SignUpPage";

export const metadata: Metadata = {
  title: "Daftar Akun Perusahaan",
  description:
    "Buat akun perusahaan di GiLabs, pilih paket langganan, dan mulai kirim permintaan pengembangan software lewat portal.",
  alternates: { canonical: "/signup" },
  openGraph: {
    title: "Daftar Akun | GiLabs - PT Griya Innovations Labs",
    url: "/signup",
  },
};

export default function Page() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-background" />}>
      <SignUpPage />
    </React.Suspense>
  );
}
