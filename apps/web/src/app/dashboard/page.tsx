"use client";

import { RequireAuth } from "@/app/session";
import { HomePage } from "@/routes/HomePage";

export default function Page() {
  return (
    <RequireAuth>
      <HomePage />
    </RequireAuth>
  );
}
