"use client";
import { RequireAuth } from "@/app/session";
import { ReleasesPage } from "@/routes/releases/ReleasesPage";

export default function Page() {
  return (
    <RequireAuth>
      <ReleasesPage />
    </RequireAuth>
  );
}
