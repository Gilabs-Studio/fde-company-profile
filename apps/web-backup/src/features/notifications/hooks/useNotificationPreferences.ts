import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationService } from '../services/notifications.service';
import type { NotificationPreference, UpdatePreferenceRequest } from '../types/notifications.types';

export const NOTIFICATION_PREFS_QUERY_KEY = ['account', 'notifications'] as const;

export function useNotificationPreferences() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: NOTIFICATION_PREFS_QUERY_KEY,
    queryFn: () => notificationService.getPreferences(),
    staleTime: 60 * 1000,
  });

  const mutation = useMutation({
    mutationFn: (payload: UpdatePreferenceRequest) =>
      notificationService.updatePreference(payload),
    onMutate: async ({ key, enabled }) => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATION_PREFS_QUERY_KEY });
      const previous = queryClient.getQueryData<NotificationPreference[]>(NOTIFICATION_PREFS_QUERY_KEY);

      if (previous) {
        queryClient.setQueryData<NotificationPreference[]>(
          NOTIFICATION_PREFS_QUERY_KEY,
          previous.map((p) => (p.key === key ? { ...p, enabled } : p))
        );
      }

      return { previous };
    },
    onError: (_err, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(NOTIFICATION_PREFS_QUERY_KEY, context.previous);
      }
    },
    onSettled: (data) => {
      if (data) {
        queryClient.setQueryData(NOTIFICATION_PREFS_QUERY_KEY, data);
      } else {
        queryClient.invalidateQueries({ queryKey: NOTIFICATION_PREFS_QUERY_KEY });
      }
    },
  });

  return {
    preferences: query.data || [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    updatePreference: (key: string, enabled: boolean) =>
      mutation.mutate({ key, enabled }),
    isUpdating: mutation.isPending,
  };
}
