"use client";

import * as React from "react";
import { ProfileSettings, useProfile } from "@/features/account";
import { AppShell } from "@/components/layout/AppShell";

export function AccountPage() {
  const { user, updateProfile, isLoading } = useProfile();

  const handleUpdate = (values: { name: string }) => {
    updateProfile({ name: values.name });
  };

  return (
    <AppShell user={user || undefined}>
      <ProfileSettings
        user={user}
        onUpdateProfile={handleUpdate}
        isLoading={isLoading}
      />
    </AppShell>
  );
}
