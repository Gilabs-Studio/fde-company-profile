"use client";

import { RequireAuth } from "@/app/session";
import { AssetsPage } from "@/routes/AssetsPage";

export default function Page() {
  return (
    <RequireAuth>
      <AssetsPage />
    </RequireAuth>
  );
}
