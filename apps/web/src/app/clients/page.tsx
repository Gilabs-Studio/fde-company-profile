"use client";

import { RequireAuth } from "@/app/session";
import { ClientsPage } from "@/routes/ClientsPage";

export default function Page() {
  return (
    <RequireAuth>
      <ClientsPage />
    </RequireAuth>
  );
}
