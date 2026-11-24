import { apiClient } from '@/shared/lib/apiClient';
import type {
  NotificationPreference,
  NotificationPrefsResponse,
  UpdatePreferenceRequest,
  UpdatePreferenceResponse,
} from '../types/notifications.types';

export const notificationService = {
  getPreferences: async (): Promise<NotificationPreference[]> => {
    const res = await apiClient<NotificationPrefsResponse>('/api/v1/account/notifications', {
      method: 'GET',
    });
    return res.data?.preferences || [];
  },

  updatePreference: async (req: UpdatePreferenceRequest): Promise<NotificationPreference[]> => {
    const res = await apiClient<UpdatePreferenceResponse>('/api/v1/account/notifications', {
      method: 'PUT',
      body: JSON.stringify(req),
    });
    return res.data?.preferences || [];
  },
};
