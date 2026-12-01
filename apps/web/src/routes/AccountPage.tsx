"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/routing";
import { useSession } from "@/app/session";
import { Button } from "@/components/ui/button";
import {
  SettingsLayout,
  ProfileSettings,
  ChangePasswordForm,
  OrganizationSettings,
  NotificationSettings,
  useProfile,
  useChangePassword,
  useUpdateOrg,
  useNotifications,
  type SettingsCategoryItem,
} from "@/features/account";
import { AppShell } from "@/components/layout/AppShell";
import { AccountPageSkeleton } from "@/components/layout/PageSkeletons";

const CATEGORIES: SettingsCategoryItem[] = [
  {
    id: "profile",
    label: "Profil",
    sublabel: "Nama lengkap, nomor WhatsApp, dan email akun",
  },
  {
    id: "security",
    label: "Keamanan & Kata Sandi",
    sublabel: "Perbarui kata sandi dan kelola sesi aktif",
  },
  {
    id: "organization",
    label: "Organisasi",
    sublabel: "Nama usaha, slug, dan kuota slot aktif",
  },
  {
    id: "notifications",
    label: "Notifikasi Email",
    sublabel: "Preferensi pembaruan request, rilis, dan tagihan",
  },
];

function AccountSettingsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user: sessionUser, logoutStub } = useSession();
  const isStaff = Boolean(sessionUser?.staff_role);
  const isAdmin = sessionUser?.staff_role === "staff_admin";
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);
  const queryTab = searchParams.get("tab");
  const [activeCategory, setActiveCategory] = React.useState<string | null>(queryTab);

  const visibleCategories = React.useMemo(
    () =>
      CATEGORIES.filter((cat) => (isStaff ? cat.id !== "organization" : true)).map((cat) =>
        cat.id === "notifications" && isAdmin
          ? {
              ...cat,
              sublabel: "Preferensi notifikasi masukan pengguna dan tagihan",
            }
          : cat
      ),
    [isAdmin, isStaff]
  );

  React.useEffect(() => {
    setActiveCategory(queryTab);
  }, [queryTab]);

  const handleSelectCategory = (id: string | null) => {
    setActiveCategory(id);
    router.push(id ? `/account?tab=${id}` : "/account");
  };

  const {
    user,
    updateProfile,
    isLoading: isUpdatingProfile,
    successMessage: profileSuccess,
    errorMessage: profileError,
  } = useProfile();

  const {
    changePassword,
    isLoading: isChangingPass,
    isSuccess: isPassSuccess,
    successMessage: passSuccess,
    errorMessage: passError,
  } = useChangePassword();

  const {
    org,
    canUpdateOrg,
    updateOrgName,
    isUpdating: isUpdatingOrg,
    successMessage: orgSuccess,
    errorMessage: orgError,
  } = useUpdateOrg();

  const {
    preferences,
    isLoading: isLoadingNotif,
    isError: isNotifError,
    isUpdating: isUpdatingNotif,
    refetch: refetchNotif,
    togglePreference,
  } = useNotifications();

  const renderCategory = (categoryId: string) => {
    switch (categoryId) {
      case "profile":
        return (
          <ProfileSettings
            user={user}
            isAdmin={isAdmin}
            onUpdateProfile={(v) => updateProfile(v)}
            isLoading={isUpdatingProfile}
            successMessage={profileSuccess}
            errorMessage={profileError}
          />
        );
      case "security":
        return (
          <ChangePasswordForm
            onSubmit={(v) => changePassword(v)}
            isLoading={isChangingPass}
            isSuccess={isPassSuccess}
            successMessage={passSuccess}
            errorMessage={passError}
          />
        );
      case "organization":
        return (
          <OrganizationSettings
            org={org}
            canUpdateOrg={canUpdateOrg}
            onUpdateOrgName={(v) => updateOrgName(v)}
            isUpdating={isUpdatingOrg}
            successMessage={orgSuccess}
            errorMessage={orgError}
          />
        );
      case "notifications":
        return (
          <NotificationSettings
            preferences={preferences}
            isLoading={isLoadingNotif}
            isError={isNotifError}
            isUpdating={isUpdatingNotif}
            onRetry={() => refetchNotif()}
            onToggle={togglePreference}
          />
        );
      default:
        return null;
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await logoutStub();
    router.push("/login");
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <SettingsLayout
          activeCategory={activeCategory}
          onSelectCategory={handleSelectCategory}
          categories={visibleCategories}
          renderCategory={renderCategory}
        />

        <div className="w-full max-w-2xl mx-auto flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={isLoggingOut}
            onClick={handleLogout}
            className="min-h-[44px] sm:min-h-9"
          >
            Keluar dari Akun
          </Button>
        </div>
      </div>
    </AppShell>
  );
}

export function AccountPage() {
  return (
    <React.Suspense
      fallback={
        <AppShell>
          <AccountPageSkeleton />
        </AppShell>
      }
    >
      <AccountSettingsContent />
    </React.Suspense>
  );
}
