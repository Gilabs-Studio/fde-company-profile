import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { notificationService } from "../services/notification.service";
import type {
  NotificationListParams,
  NotificationSummary,
} from "../types/notification.types";

export const NOTIFICATIONS_KEY = ["notifications"] as const;
export const NOTIFICATION_SUMMARY_KEY = ["notifications", "summary"] as const;

const EMPTY_SUMMARY: NotificationSummary = {
  unread_count: 0,
  unread_messages_count: 0,
  by_category: {},
  unread_by_group: {},
};

export function useNotificationSummary(options?: { enabled?: boolean }) {
  const query = useQuery({
    queryKey: NOTIFICATION_SUMMARY_KEY,
    queryFn: () => notificationService.getSummary(),
    enabled: options?.enabled ?? true,
  });

  return {
    summary: query.data ?? EMPTY_SUMMARY,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useNotificationsList(
  params: NotificationListParams,
  options?: { enabled?: boolean }
) {
  const query = useQuery({
    queryKey: [...NOTIFICATIONS_KEY, "list", params],
    queryFn: () => notificationService.list(params),
    enabled: options?.enabled ?? true,
    placeholderData: keepPreviousData,
  });

  return {
    notifications: query.data?.data ?? [],
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onSuccess: (updated) => {
      queryClient.setQueryData<NotificationSummary>(
        NOTIFICATION_SUMMARY_KEY,
        (prev) => {
          if (!prev) return prev;
          const nextByGroup = { ...prev.unread_by_group };
          if (updated.group_key && nextByGroup[updated.group_key]) {
            delete nextByGroup[updated.group_key];
          }
          return {
            ...prev,
            unread_count: Math.max(0, prev.unread_count - 1),
            unread_messages_count: Math.max(
              0,
              prev.unread_messages_count - Math.max(1, updated.unread_count)
            ),
            unread_by_group: nextByGroup,
          };
        }
      );
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    },
  });

  return {
    markRead: mutation.mutateAsync,
    isPending: mutation.isPending,
    markingId: mutation.isPending ? mutation.variables ?? null : null,
  };
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (payload?: { category?: string; org_id?: string }) =>
      notificationService.markAllRead(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    },
  });

  return {
    markAllRead: mutation.mutateAsync,
    isPending: mutation.isPending,
  };
}

export function useMarkNotificationGroupRead() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (groupKey: string) => notificationService.markGroupRead(groupKey),
    onSuccess: (result, groupKey) => {
      if ((result?.updated ?? 0) > 0) {
        queryClient.setQueryData<NotificationSummary>(
          NOTIFICATION_SUMMARY_KEY,
          (prev) => {
            if (!prev) return prev;
            const nextByGroup = { ...prev.unread_by_group };
            const clearedMessages = nextByGroup[groupKey] ?? 0;
            delete nextByGroup[groupKey];
            return {
              ...prev,
              unread_count: Math.max(0, prev.unread_count - result.updated),
              unread_messages_count: Math.max(
                0,
                prev.unread_messages_count - clearedMessages
              ),
              unread_by_group: nextByGroup,
            };
          }
        );
        void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
      }
    },
  });

  return {
    markGroupRead: mutation.mutateAsync,
    isPending: mutation.isPending,
  };
}
