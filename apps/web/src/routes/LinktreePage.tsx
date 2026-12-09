"use client";

import { LinktreeView, useLinktreePage } from "@/features/landing";

export function LinktreePage() {
  const state = useLinktreePage();
  return <LinktreeView state={state} />;
}
