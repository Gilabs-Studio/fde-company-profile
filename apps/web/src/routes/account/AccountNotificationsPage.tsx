import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  NotificationPreferencesList,
  useNotificationPreferences,
} from '@/features/notifications';
import { PageHeader } from '@/shared/ui/page-header';
import { Button } from '@/shared/ui/button';

export const AccountNotificationsPage: React.FC = () => {
  const {
    preferences,
    isLoading,
    isError,
    error,
    refetch,
    updatePreference,
    isUpdating,
  } = useNotificationPreferences();

  const errorMessage = error instanceof Error ? error.message : null;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-2">
        <Link to="/account">
          <Button variant="ghost" size="sm" className="flex items-center gap-1 cursor-pointer">
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Akun
          </Button>
        </Link>
      </div>

      <PageHeader
        title="Pengaturan Notifikasi"
        description="Kelola saluran dan jenis pemberitahuan email yang Anda terima dari GiLabs Portal."
      />

      <NotificationPreferencesList
        preferences={preferences}
        isLoading={isLoading}
        isError={isError}
        errorMessage={errorMessage}
        onRetry={refetch}
        onToggle={updatePreference}
        isUpdating={isUpdating}
      />
    </div>
  );
};

export default AccountNotificationsPage;
