import * as React from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ListTodo,
  Rocket,
  CreditCard,
  CheckCircle2,
  ArrowRight,
  Clock,
  Sparkles,
  Inbox,
  FileText,
} from 'lucide-react';
import { useSession } from '@/app/session';
import { useCapacity, useRequests } from '@/features/requests';
import { useReleases } from '@/features/releases';
import { useInvoices } from '@/features/billing';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/shared/ui/card';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import { ErrorState } from '@/shared/ui/error-state';
import { EmptyState } from '@/shared/ui/empty-state';
import { formatRupiah, formatDate } from '@/shared/lib/format';

// --- Widget 1: Kapasitas Task Aktif ---
export const CapacityWidget: React.FC = () => {
  const { capacity, isLoading, isError, error, refetch, isSlotFull } = useCapacity();

  if (isLoading) {
    return (
      <Card className="flex flex-col justify-between">
        <CardHeader>
          <Skeleton className="h-5 w-36 mb-2" />
          <Skeleton className="h-4 w-56" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-4 w-full" />
          <div className="grid grid-cols-3 gap-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </CardContent>
        <CardFooter className="pt-2">
          <Skeleton className="h-8 w-28" />
        </CardFooter>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="pt-6">
          <ErrorState
            title="Gagal Memuat Kapasitas"
            message={error instanceof Error ? error.message : 'Terjadi kesalahan saat memuat kapasitas slot task.'}
            onRetry={refetch}
          />
        </CardContent>
      </Card>
    );
  }

  const used = capacity?.active_slots_used ?? 0;
  const limit = capacity?.active_slot_limit ?? 0;
  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const statusCounts = capacity?.status_counts;

  return (
    <Card className="flex flex-col justify-between" data-testid="widget-capacity">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ListTodo className="w-5 h-5 text-primary" />
            <CardTitle>Kapasitas Task Aktif</CardTitle>
          </div>
          <Badge variant={isSlotFull ? 'danger' : used > 0 ? 'primary' : 'neutral'}>
            {used} / {limit} Slot Digunakan
          </Badge>
        </div>
        <CardDescription>
          Jumlah pekerjaan rekayasa paralel yang sedang berjalan untuk organisasi Anda.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress Bar Semantik */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-text-muted">
            <span>Penggunaan Kuota</span>
            <span>{percent}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-surface-sunken overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                isSlotFull ? 'bg-danger' : 'bg-primary'
              } ${
                percent === 0
                  ? 'w-0'
                  : percent <= 25
                    ? 'w-1/4'
                    : percent <= 50
                      ? 'w-1/2'
                      : percent <= 75
                        ? 'w-3/4'
                        : 'w-full'
              }`}
            />
          </div>
        </div>

        {/* Status Breakdown Grid */}
        <div className="grid grid-cols-3 gap-2 pt-2">
          <div className="p-2.5 rounded-md border border-border-subtle bg-surface-raised text-center">
            <span className="block text-xs text-text-muted">Aktif</span>
            <span className="text-base font-bold text-text">{statusCounts?.active ?? 0}</span>
          </div>
          <div className="p-2.5 rounded-md border border-border-subtle bg-surface-raised text-center">
            <span className="block text-xs text-text-muted">Direncanakan</span>
            <span className="text-base font-bold text-text">{statusCounts?.planned ?? 0}</span>
          </div>
          <div className="p-2.5 rounded-md border border-border-subtle bg-surface-raised text-center">
            <span className="block text-xs text-text-muted">Review</span>
            <span className="text-base font-bold text-text">{statusCounts?.in_review ?? 0}</span>
          </div>
        </div>
      </CardContent>
      <CardFooter className="pt-2 border-t border-border-subtle">
        <Link to="/backlog" className="w-full">
          <Button variant="ghost" size="sm" className="w-full justify-between cursor-pointer">
            <span>Kelola Backlog & Request</span>
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
};

// --- Widget 2: Request Menunggu Review ---
export const PendingReviewWidget: React.FC = () => {
  const { requests, isLoading, isError, error, refetch } = useRequests({
    status: 'in_review',
    per_page: 5,
  });

  if (isLoading) {
    return (
      <Card className="flex flex-col justify-between">
        <CardHeader>
          <Skeleton className="h-5 w-44 mb-2" />
          <Skeleton className="h-4 w-60" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
        <CardFooter className="pt-2">
          <Skeleton className="h-8 w-28" />
        </CardFooter>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="pt-6">
          <ErrorState
            title="Gagal Memuat Request Review"
            message={error instanceof Error ? error.message : 'Terjadi kesalahan saat memuat request menunggu review.'}
            onRetry={refetch}
          />
        </CardContent>
      </Card>
    );
  }

  const inReviewItems = requests ?? [];

  return (
    <Card className="flex flex-col justify-between" data-testid="widget-pending-review">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-warning" />
            <CardTitle>Menunggu Review</CardTitle>
          </div>
          {inReviewItems.length > 0 ? (
            <Badge variant="warning">{inReviewItems.length} Perlu Respon</Badge>
          ) : (
            <Badge variant="success">Semua Beres</Badge>
          )}
        </div>
        <CardDescription>
          Pekerjaan yang telah diselesaikan rekayasa dan menanti konfirmasi penerimaan Anda.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {inReviewItems.length === 0 ? (
          <EmptyState
            title="Tidak Ada Request Menunggu Review"
            description="Semua pekerjaan backlog berjalan lancar tanpa ada revisi atau review yang tertunda."
            icon={<CheckCircle2 className="w-7 h-7 text-success" />}
            className="p-4"
          />
        ) : (
          <ul role="list" className="space-y-2.5">
            {inReviewItems.slice(0, 3).map((item) => (
              <li
                key={item.id}
                className="p-3 rounded-md border border-border-subtle bg-surface-raised flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-text-muted">
                      #{item.position}
                    </span>
                    <span className="text-sm font-semibold text-text truncate">
                      {item.title}
                    </span>
                  </div>
                  <span className="text-xs text-text-muted mt-0.5 block truncate">
                    Oleh: {item.requested_by_name || 'Klien'}
                  </span>
                </div>
                <Link to={`/backlog?status=in_review`} className="shrink-0">
                  <Button variant="outline" size="sm" className="cursor-pointer text-xs">
                    Tinjau
                  </Button>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      <CardFooter className="pt-2 border-t border-border-subtle">
        <Link to="/backlog?status=in_review" className="w-full">
          <Button variant="ghost" size="sm" className="w-full justify-between cursor-pointer">
            <span>Lihat Semua Review</span>
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
};

// --- Widget 3: Rilis Terbaru ---
export const LatestReleaseWidget: React.FC = () => {
  const { data, isLoading, isError, error, refetch } = useReleases(
    { scope: 'client' },
    1,
    5
  );

  if (isLoading) {
    return (
      <Card className="flex flex-col justify-between">
        <CardHeader>
          <Skeleton className="h-5 w-40 mb-2" />
          <Skeleton className="h-4 w-52" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-12 w-full" />
        </CardContent>
        <CardFooter className="pt-2">
          <Skeleton className="h-8 w-28" />
        </CardFooter>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="pt-6">
          <ErrorState
            title="Gagal Memuat Catatan Rilis"
            message={error instanceof Error ? error.message : 'Terjadi kesalahan saat memuat catatan rilis terbaru.'}
            onRetry={refetch}
          />
        </CardContent>
      </Card>
    );
  }

  const releases = data?.data ?? [];
  const latest = releases.length > 0 ? releases[0] : null;

  return (
    <Card className="flex flex-col justify-between" data-testid="widget-latest-release">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Rocket className="w-5 h-5 text-primary" />
            <CardTitle>Rilis Terbaru</CardTitle>
          </div>
          {latest && (
            <Badge variant="primary">
              {formatDate(latest.published_at || latest.created_at)}
            </Badge>
          )}
        </div>
        <CardDescription>
          Catatan rilis fitur dan perbaikan mingguan yang telah disebarkan ke produksi.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!latest ? (
          <EmptyState
            title="Belum Ada Catatan Rilis"
            description="Tim rekayasa GiLabs belum menerbitkan catatan rilis resmi untuk organisasi Anda."
            icon={<Inbox className="w-7 h-7 text-text-muted" />}
            className="p-4"
          />
        ) : (
          <div className="p-3.5 rounded-md border border-border-subtle bg-surface-raised space-y-2">
            <div className="flex items-start justify-between gap-2">
              <span className="font-bold text-text text-sm line-clamp-1">
                {latest.title}
              </span>
              <span className="text-xs text-text-muted shrink-0 font-medium">
                {latest.items?.length ?? 0} item
              </span>
            </div>
            <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">
              {latest.summary || 'Tidak ada ringkasan catatan rilis.'}
            </p>
          </div>
        )}
      </CardContent>
      <CardFooter className="pt-2 border-t border-border-subtle">
        <Link to={latest ? `/releases/${latest.id}` : '/releases'} className="w-full">
          <Button variant="ghost" size="sm" className="w-full justify-between cursor-pointer">
            <span>Buka Riwayat Catatan Rilis</span>
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
};

// --- Widget 4: Invoice Yang Perlu Dibayar ---
export const UnpaidInvoicesWidget: React.FC = () => {
  const { invoices, isLoading, isError, error, refetch } = useInvoices({
    status: 'all',
    per_page: 10,
  });

  if (isLoading) {
    return (
      <Card className="flex flex-col justify-between">
        <CardHeader>
          <Skeleton className="h-5 w-44 mb-2" />
          <Skeleton className="h-4 w-52" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
        <CardFooter className="pt-2">
          <Skeleton className="h-8 w-28" />
        </CardFooter>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="pt-6">
          <ErrorState
            title="Gagal Memuat Tagihan"
            message={error instanceof Error ? error.message : 'Terjadi kesalahan saat memuat tagihan pembayaran.'}
            onRetry={refetch}
          />
        </CardContent>
      </Card>
    );
  }

  // Invoice berstatus 'sent' adalah tagihan yang belum dibayar / menunggu konfirmasi
  const pendingInvoices = (invoices || []).filter((inv) => inv.status === 'sent');

  return (
    <Card className="flex flex-col justify-between" data-testid="widget-unpaid-invoices">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-primary" />
            <CardTitle>Tagihan & Pembayaran</CardTitle>
          </div>
          {pendingInvoices.length > 0 ? (
            <Badge variant="danger">{pendingInvoices.length} Perlu Dibayar</Badge>
          ) : (
            <Badge variant="success">Lunas</Badge>
          )}
        </div>
        <CardDescription>
          Status faktur langganan dan konfirmasi bukti bayar periode aktif Anda.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {pendingInvoices.length === 0 ? (
          <EmptyState
            title="Semua Tagihan Lunas!"
            description="Tidak ada tagihan yang tertunda saat ini. Layanan rekayasa Anda berjalan tanpa kendala."
            icon={<CheckCircle2 className="w-7 h-7 text-success" />}
            className="p-4"
          />
        ) : (
          <ul role="list" className="space-y-2.5">
            {pendingInvoices.slice(0, 2).map((inv) => (
              <li
                key={inv.id}
                className="p-3 rounded-md border border-border-subtle bg-surface-raised flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-sm font-semibold text-text truncate">
                      {inv.number}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-text mt-0.5 block">
                    {formatRupiah(inv.total)}
                  </span>
                  <span className="text-xs text-text-muted block">
                    Jatuh tempo: {formatDate(inv.due_date)}
                  </span>
                </div>
                <Link to="/billing" className="shrink-0">
                  <Button variant="primary" size="sm" className="cursor-pointer text-xs">
                    Bayar Sekarang
                  </Button>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      <CardFooter className="pt-2 border-t border-border-subtle">
        <Link to="/billing" className="w-full">
          <Button variant="ghost" size="sm" className="w-full justify-between cursor-pointer">
            <span>Buka Halaman Tagihan</span>
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
};

// --- Halaman Utama Dashboard Klien ---
export const HomePage: React.FC = () => {
  const session = useSession();
  const org = session.organization;
  const user = session.user;

  if (user?.staff_role) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-lg border border-border bg-surface-raised">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">
              Portal Langganan GiLabs
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">
            Selamat Datang, {user?.name || 'Klien'}!
          </h1>
          <p className="text-sm text-text-muted max-w-2xl">
            {org ? (
              <>
                Organisasi <span className="font-semibold text-text">{org.name}</span> saat ini memiliki kuota{' '}
                <span className="font-semibold text-text">{org.active_slot_limit} slot task aktif</span>.
              </>
            ) : (
              'Pantau status pengerjaan backlog, delivery rilis produk, dan tagihan aktif dalam satu tempat.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link to="/backlog">
            <Button variant="primary" size="sm" className="cursor-pointer">
              <ListTodo className="w-4 h-4 mr-2" />
              Ajukan Request
            </Button>
          </Link>
        </div>
      </div>

      {/* 4 Independent Widgets Grid */}
      <section aria-label="Widget Informasi Cepat Dashboard" className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <CapacityWidget />
        <PendingReviewWidget />
        <LatestReleaseWidget />
        <UnpaidInvoicesWidget />
      </section>
    </div>
  );
};

export default HomePage;
