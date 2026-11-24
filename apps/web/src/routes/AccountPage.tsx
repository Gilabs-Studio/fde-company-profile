import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AccountView,
  useProfile,
  useChangePassword,
  useUpdateOrg,
  type ProfileSchema,
  type ChangePasswordSchema,
  type OrganizationSchema,
} from '@/features/account';

export const AccountPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'profile';

  const {
    user,
    updateProfile,
    isLoading: isUpdatingProfile,
    successMessage: profileSuccess,
    errorMessage: profileError,
  } = useProfile();

  const {
    changePassword,
    isLoading: isChangingPassword,
    successMessage: passwordSuccess,
    errorMessage: passwordError,
  } = useChangePassword();

  const {
    org,
    canUpdateOrg,
    updateOrgName,
    isUpdating: isUpdatingOrg,
    successMessage: orgSuccess,
    errorMessage: orgError,
  } = useUpdateOrg();

  const handleTabChange = (tab: string) => {
    setSearchParams({ tab });
  };

  const handleUpdateProfile = (values: ProfileSchema) => {
    updateProfile(values);
  };

  const handleChangePassword = (values: ChangePasswordSchema) => {
    changePassword(values);
  };

  const handleUpdateOrg = (values: OrganizationSchema) => {
    updateOrgName(values);
  };

  return (
    <AccountView
      user={user}
      onUpdateProfile={handleUpdateProfile}
      isUpdatingProfile={isUpdatingProfile}
      profileSuccess={profileSuccess}
      profileError={profileError}
      onChangePassword={handleChangePassword}
      isChangingPassword={isChangingPassword}
      passwordSuccess={passwordSuccess}
      passwordError={passwordError}
      org={org}
      canUpdateOrg={canUpdateOrg}
      onUpdateOrg={handleUpdateOrg}
      isUpdatingOrg={isUpdatingOrg}
      orgSuccess={orgSuccess}
      orgError={orgError}
      activeTab={currentTab}
      onTabChange={handleTabChange}
    />
  );
};

export default AccountPage;
