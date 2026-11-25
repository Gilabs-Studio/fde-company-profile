"use client";
import { RequireAuth } from "@/app/session";
import { TeamPage } from "@/routes/TeamPage";

export default function Page() {
  return (
    <RequireAuth>
      <TeamPage />
    </RequireAuth>
  );
}
