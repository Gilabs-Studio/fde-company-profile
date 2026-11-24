import * as React from 'react';
import type { Subscription } from '../types/billing.types';
import { Card, CardHeader, CardTitle, CardContent } from '@/shared/ui/card';
import { StatusPill } from '@/shared/ui/status-pill';
import { Skeleton } from '@/shared/ui/skeleton';
import { formatRupiah, formatDate } from '@/shared/lib/format';

export interface SubscriptionCardProps {
  subscription?: Subscription | null;
  isLoading: boolean;
  onRefresh?: () => void;
}

export const SubscriptionCard: React.FC<SubscriptionCardProps> = ({
  subscription,
  isLoading,
}) => {
  if (isLoading) {
    return (
      <Card className="border-border bg-surface">
        <CardHeader>
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-5 w-20" />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!subscription) {
    return (
      <Card className="border-border bg-surface">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-text">Paket Langganan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-lg border border-border-subtle bg-surface-raised p-4 text-center">
            <p className="text-text-muted text-sm">
              Organisasi Anda belum memiliki paket langganan aktif.
            </p>
            <p className="text-text-subtle text-xs mt-1">
              Hubungi tim GiLabs untuk mengaktifkan paket Starter, Growth, atau Scale.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const plan = subscription.plan;
  const statusMap: Record<string, 'active' | 'pending' | 'warning' | 'danger' | 'neutral'> = {
    active: 'active',
    pending: 'pending',
    paused: 'warning',
    cancelled: 'danger',
  };

  const statusLabelMap: Record<string, string> = {
    active: 'Aktif',
    pending: 'Menunggu',
    paused: 'Ditangguhkan',
    cancelled: 'Dibatalkan',
  };

  return (
    <Card className="border-border bg-surface">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg font-semibold text-text">
              {plan ? plan.name : 'Paket Langganan'}
            </CardTitle>
            <StatusPill status={statusMap[subscription.status] || 'neutral'}>
              {statusLabelMap[subscription.status] || subscription.status}
            </StatusPill>
          </div>
          {plan && (
            <span className="text-lg font-bold text-primary">
              {formatRupiah(plan.price_idr)}
              <span className="text-xs font-normal text-text-muted"> / bulan</span>
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Notice Katalog Hipotetis */}
        <div className="rounded-lg border border-info/30 bg-info-subtle p-3 text-xs text-text">
          <span className="font-semibold text-info">Katalog Hipotetis: </span>
          Harga dan spesifikasi slot merupakan data prototipe GiLabs dan dapat disesuaikan berdasarkan kesepakatan klien.
        </div>

        {/* Detail Langganan Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-lg border border-border bg-surface-raised p-3">
            <span className="text-xs text-text-muted block">Slot Pengerjaan Aktif</span>
            <span className="text-xl font-bold text-text">
              {plan ? `${plan.active_slots} Slot` : '-'}
            </span>
            <span className="text-xs text-text-subtle block mt-0.5">
              Batas permintaan paralel
            </span>
          </div>

          <div className="rounded-lg border border-border bg-surface-raised p-3">
            <span className="text-xs text-text-muted block">Awal Periode</span>
            <span className="text-sm font-semibold text-text">
              {formatDate(subscription.current_period_start)}
            </span>
            <span className="text-xs text-text-subtle block mt-0.5">
              Mulai masa aktif
            </span>
          </div>

          <div className="rounded-lg border border-border bg-surface-raised p-3">
            <span className="text-xs text-text-muted block">Akhir Periode</span>
            <span className="text-sm font-semibold text-text">
              {formatDate(subscription.current_period_end)}
            </span>
            <span className="text-xs text-text-subtle block mt-0.5">
              Jatuh tempo perpanjangan
            </span>
          </div>
        </div>

        {plan?.description && (
          <p className="text-xs text-text-muted border-t border-border-subtle pt-3">
            {plan.description}
          </p>
        )}
      </CardContent>
    </Card>
  );
};

SubscriptionCard.displayName = 'SubscriptionCard';
