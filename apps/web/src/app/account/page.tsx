"use client";
import { RequireAuth } from "@/app/session";
import { AccountPage } from "@/routes/AccountPage";

export default function Page() {
  return (
    <RequireAuth>
      <AccountPage />
    </RequireAuth>
  );
}
