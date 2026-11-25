"use client";
import { RequireAuth } from "@/app/session";
import { RequestsPage } from "@/routes/RequestsPage";

export default function Page() {
  return (
    <RequireAuth>
      <RequestsPage />
    </RequireAuth>
  );
}
