"use client";

import { RequireAuth } from "@/app/session";
import { ClientDetailPage } from "@/routes/ClientDetailPage";

export default function Page() {
  return (
    <RequireAuth>
      <ClientDetailPage />
    </RequireAuth>
  );
}
