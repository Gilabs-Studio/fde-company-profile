import type { Metadata } from "next";
import { CheckoutPage } from "@/routes/CheckoutPage";

export const metadata: Metadata = {
  title: "Checkout Langganan",
  description:
    "Pilih paket langganan pengembangan software GiLabs (PT Griya Innovations Labs) dan selesaikan pembayaran melalui Xendit atau transfer manual.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function Page() {
  return <CheckoutPage />;
}
