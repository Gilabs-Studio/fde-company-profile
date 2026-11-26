"use client";

import { RequireAuth } from "@/app/session";
import { CreateRequestPage } from "@/routes/RequestsPage";

export default function Page() {
  return (
    <RequireAuth>
      <CreateRequestPage />
    </RequireAuth>
  );
}
