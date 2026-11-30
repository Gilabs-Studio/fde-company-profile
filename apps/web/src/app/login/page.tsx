import type { Metadata } from "next";
import { LoginPage } from "@/routes/auth/LoginPage";

export const metadata: Metadata = {
  title: "Masuk ke Portal",
  description:
    "Masuk ke portal GiLabs untuk mengelola backlog permintaan, melihat progres pengerjaan, dan tagihan langganan pengembangan software perusahaan Anda.",
  alternates: { canonical: "/login" },
  openGraph: {
    title: "Masuk ke Portal | GiLabs - PT Griya Innovations Labs",
    url: "/login",
  },
};

export default function Page() {
  return <LoginPage />;
}
