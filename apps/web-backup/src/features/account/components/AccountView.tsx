import * as React from 'react';
import { User as UserIcon, Lock, Building2 } from 'lucide-react';
import { ProfileForm } from './ProfileForm';
import { ChangePasswordForm } from './ChangePasswordForm';
import { OrganizationForm } from './OrganizationForm';
import type { ProfileSchema, ChangePasswordSchema, OrganizationSchema } from '../schemas/account.schema';
import type { User, Organization } from '@/app/session/types';
import { PageHeader } from '@/shared/ui/page-header';
import { Tabs, TabList, TabTrigger, TabPanel } from '@/shared/ui/tabs';

export interface AccountViewProps {
  user: User | null;
  onUpdateProfile: (values: ProfileSchema) => void;
  isUpdatingProfile: boolean;
  profileSuccess?: string | null;
  profileError?: string | null;

  onChangePassword: (values: ChangePasswordSchema) => void;
  isChangingPassword: boolean;
  passwordSuccess?: string | null;
  passwordError?: string | null;

  org: Organization | null;
  canUpdateOrg: boolean;
  onUpdateOrg: (values: OrganizationSchema) => void;
  isUpdatingOrg: boolean;
  orgSuccess?: string | null;
  orgError?: string | null;

  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  user,
  onUpdateProfile,
  isUpdatingProfile,
  profileSuccess,
  profileError,
  onChangePassword,
  isChangingPassword,
  passwordSuccess,
  passwordError,
  org,
  canUpdateOrg,
  onUpdateOrg,
  isUpdatingOrg,
  orgSuccess,
  orgError,
  activeTab = 'profile',
  onTabChange,
}) => {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title="Pengaturan Akun & Organisasi"
        description="Kelola informasi profil pribadi, kata sandi keamanan, dan profil usaha Anda."
      />

      <Tabs defaultValue={activeTab} value={activeTab} onValueChange={onTabChange}>
        <TabList className="mb-6">
          <TabTrigger value="profile" className="flex items-center gap-2">
            <UserIcon className="w-4 h-4" />
            Profil Saya
          </TabTrigger>
          <TabTrigger value="security" className="flex items-center gap-2">
            <Lock className="w-4 h-4" />
            Keamanan & Sandi
          </TabTrigger>
          {org && (
            <TabTrigger value="organization" className="flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Profil Usaha
            </TabTrigger>
          )}
        </TabList>

        <TabPanel value="profile">
          <ProfileForm
            initialName={user?.name}
            email={user?.email}
            onSubmit={onUpdateProfile}
            isLoading={isUpdatingProfile}
            successMessage={profileSuccess}
            errorMessage={profileError}
          />
        </TabPanel>

        <TabPanel value="security">
          <ChangePasswordForm
            onSubmit={onChangePassword}
            isLoading={isChangingPassword}
            successMessage={passwordSuccess}
            errorMessage={passwordError}
          />
        </TabPanel>

        {org && (
          <TabPanel value="organization">
            <OrganizationForm
              initialName={org.name}
              slug={org.slug}
              slotLimit={org.active_slot_limit}
              canUpdate={canUpdateOrg}
              onSubmit={onUpdateOrg}
              isLoading={isUpdatingOrg}
              successMessage={orgSuccess}
              errorMessage={orgError}
            />
          </TabPanel>
        )}
      </Tabs>
    </div>
  );
};
