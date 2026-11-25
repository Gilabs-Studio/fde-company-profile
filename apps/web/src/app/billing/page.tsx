"use client";
import { RequireAuth } from "@/app/session";
import { BillingPage } from "@/routes/BillingPage";

export default function Page() {
  return (
    <RequireAuth>
      <BillingPage />
    </RequireAuth>
  );
}
