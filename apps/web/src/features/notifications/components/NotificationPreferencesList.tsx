import * as React from 'react';
import { Bell, Lock, ShieldCheck } from 'lucide-react';
import type { NotificationPreference } from '../types/notifications.types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/shared/ui/card';
import { Switch } from '@/shared/ui/switch';
import { Badge } from '@/shared/ui/badge';
import { Skeleton } from '@/shared/ui/skeleton';
import { ErrorState } from '@/shared/ui/error-state';
import { EmptyState } from '@/shared/ui/empty-state';

export interface NotificationPreferencesListProps {
  preferences: NotificationPreference[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string | null;
  onRetry: () => void;
  onToggle: (key: string, enabled: boolean) => void;
  isUpdating?: boolean;
}

export const NotificationPreferencesList: React.FC<NotificationPreferencesListProps> = ({
  preferences,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onToggle,
  isUpdating = false,
}) => {
  if (isLoading) {
    return (
      <Card className="max-w-3xl">
        <CardHeader>
          <Skeleton className="h-6 w-48 mb-2" />
          <Skeleton className="h-4 w-96" />
        </CardHeader>
        <CardContent className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between p-4 rounded-md border border-border-subtle bg-surface-raised"
            >
              <div className="space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-72" />
              </div>
              <Skeleton className="h-6 w-11 rounded-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="max-w-3xl">
        <CardContent className="pt-6">
          <ErrorState
            title="Gagal Memuat Preferensi Notifikasi"
            message={errorMessage || 'Terjadi kesalahan saat memuat pengaturan notifikasi email Anda.'}
            onRetry={onRetry}
          />
        </CardContent>
      </Card>
    );
  }

  if (preferences.length === 0) {
    return (
      <Card className="max-w-3xl">
        <CardContent className="pt-6">
          <EmptyState
            title="Tidak Ada Pengaturan Notifikasi"
            description="Katalog preferensi notifikasi belum tersedia saat ini."
            icon={<Bell className="w-8 h-8" />}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-primary" />
          <CardTitle>Preferensi Notifikasi Email</CardTitle>
        </div>
        <CardDescription>
          Pilih jenis pembaruan yang ingin Anda terima melalui email. Notifikasi keamanan sistem selalu aktif demi melindungi akun Anda.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul role="list" className="divide-y divide-border-subtle">
          {preferences.map((pref) => {
            return (
              <li
                key={pref.key}
                className="py-4 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
              >
                <div className="space-y-1 pr-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <label
                      htmlFor={`pref-switch-${pref.key}`}
                      className="text-sm font-semibold text-text cursor-pointer"
                    >
                      {pref.label}
                    </label>
                    {pref.is_security && (
                      <Badge variant="secondary" size="sm" className="flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Keamanan (Wajib)
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-text-muted leading-relaxed">
                    {pref.description}
                  </p>
                </div>

                <div className="shrink-0 pt-0.5">
                  <Switch
                    id={`pref-switch-${pref.key}`}
                    checked={pref.enabled}
                    disabled={pref.is_security || isUpdating}
                    onCheckedChange={(checked) => onToggle(pref.key, checked)}
                  />
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 p-4 rounded-md border border-border bg-surface-raised flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-success shrink-0 mt-0.5" />
          <div className="text-xs text-text-muted space-y-1">
            <span className="font-semibold text-text block">Kebijakan Privasi & Keamanan Email</span>
            <p>
              GiLabs Portal hanya mengirimkan email yang relevan dengan pengerjaan proyek, rilis produk, dan keamanan akun Anda. Kami tidak pernah mengirimkan spam maupun membagikan alamat email Anda ke pihak ketiga.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
