"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { accountService } from "../services/account.service";
import type { NotificationPreference } from "../types/account.types";
import { useToast } from "@/shared/ui/toast";

const NOTIFICATIONS_KEY = ["account", "notifications"] as const;

export function useNotifications() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const query = useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: () => accountService.getNotificationPreferences(),
  });

  const mutation = useMutation({
    mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) =>
      accountService.updateNotificationPreference(key, enabled),
    onSuccess: (updatedList) => {
      if (updatedList.length > 0) {
        queryClient.setQueryData<NotificationPreference[]>(NOTIFICATIONS_KEY, updatedList);
      } else {
        queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
      }
      toast({
        title: "Preferensi Disimpan",
        description: "Pengaturan notifikasi email berhasil diperbarui.",
        type: "success",
      });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Gagal memperbarui notifikasi.";
      toast({
        title: "Gagal Memperbarui",
        description: msg,
        type: "error",
      });
    },
  });

  return {
    preferences: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    togglePreference: (key: string, enabled: boolean) => mutation.mutate({ key, enabled }),
    isUpdating: mutation.isPending,
  };
}
