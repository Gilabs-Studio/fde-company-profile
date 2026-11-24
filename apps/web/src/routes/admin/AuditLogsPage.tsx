import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ScrollText,
  Filter,
  RotateCcw,
} from 'lucide-react';
import { adminService } from './admin.service';
import type { StaffAuditLog } from './admin.types';
import { PageHeader } from '@/shared/ui/page-header';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Select } from '@/shared/ui/select';
import { Badge } from '@/shared/ui/badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/shared/ui/table';
import { Skeleton } from '@/shared/ui/skeleton';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Pagination } from '@/shared/ui/pagination';
import { formatDate } from '@/shared/lib/format';

const COMMON_ACTIONS = [
  { value: 'all', label: 'Semua Aksi Mutasi' },
  { value: 'AUTH_LOGIN', label: 'AUTH_LOGIN (Masuk)' },
  { value: 'AUTH_LOGOUT', label: 'AUTH_LOGOUT (Keluar)' },
  { value: 'AUTH_PASSWORD_CHANGE', label: 'AUTH_PASSWORD_CHANGE' },
  { value: 'STAFF_ORG_CREATE', label: 'STAFF_ORG_CREATE (Buat Klien)' },
  { value: 'STAFF_ORG_UPDATE', label: 'STAFF_ORG_UPDATE (Ubah Klien)' },
  { value: 'TEAM_INVITE_SENT', label: 'TEAM_INVITE_SENT (Kirim Undangan)' },
  { value: 'TEAM_ROLE_CHANGED', label: 'TEAM_ROLE_CHANGED (Ubah Peran)' },
  { value: 'TEAM_MEMBER_REMOVED', label: 'TEAM_MEMBER_REMOVED (Hapus Anggota)' },
  { value: 'REQUEST_CREATED', label: 'REQUEST_CREATED (Buat Request)' },
  { value: 'REQUEST_STATUS_CHANGED', label: 'REQUEST_STATUS_CHANGED (Ubah Status)' },
  { value: 'RELEASE_PUBLISHED', label: 'RELEASE_PUBLISHED (Publikasi Rilis)' },
  { value: 'PAYMENT_CONFIRMED', label: 'PAYMENT_CONFIRMED (Konfirmasi Bayar)' },
  { value: 'PAYMENT_REJECTED', label: 'PAYMENT_REJECTED (Tolak Bayar)' },
];

export const AuditLogsPage: React.FC = () => {
  const [orgIdFilter, setOrgIdFilter] = React.useState('');
  const [actionFilter, setActionFilter] = React.useState('all');
  const [fromDate, setFromDate] = React.useState('');
  const [toDate, setToDate] = React.useState('');
  const [page, setPage] = React.useState(1);
  const perPage = 20;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      'staff',
      'audit-logs',
      { org_id: orgIdFilter, action: actionFilter, from: fromDate, to: toDate, page, perPage },
    ],
    queryFn: () =>
      adminService.listAuditLogs({
        org_id: orgIdFilter || undefined,
        action: actionFilter,
        from: fromDate || undefined,
        to: toDate || undefined,
        page,
        per_page: perPage,
      }),
  });

  const logs = data?.data ?? [];
  const meta = data?.meta;
  const totalPages = meta?.total ? Math.ceil(meta.total / perPage) : 1;

  const handleResetFilters = () => {
    setOrgIdFilter('');
    setActionFilter('all');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  const getActionBadgeVariant = (action: string): 'primary' | 'secondary' | 'warning' | 'danger' | 'success' => {
    if (action.includes('REJECT') || action.includes('REMOVED') || action.includes('VOID')) {
      return 'danger';
    }
    if (action.includes('CREATE') || action.includes('CONFIRMED') || action.includes('PUBLISHED')) {
      return 'success';
    }
    if (action.includes('UPDATE') || action.includes('CHANGED')) {
      return 'warning';
    }
    return 'secondary';
  };

  const formatDetails = (raw: unknown): string => {
    if (!raw || raw === '{}' || raw === 'null') return '-';
    if (typeof raw === 'object') {
      try {
        return Object.entries(raw as Record<string, unknown>)
          .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
          .join(', ');
      } catch {
        return JSON.stringify(raw);
      }
    }
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        if (typeof parsed === 'object' && parsed !== null) {
          return Object.entries(parsed)
            .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
            .join(', ');
        }
        return raw;
      } catch {
        return raw;
      }
    }
    return String(raw);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Log Audit Sistem"
        description="Rekam jejak mutasi data, aktivitas administratif staf, dan peristiwa keamanan lintas organisasi."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetFilters}
            className="cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 mr-1.5" />
            Reset Filter
          </Button>
        }
      />

      {/* Filter Bar */}
      <div className="p-4 border border-border rounded-lg bg-surface-raised/30 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-text">
          <Filter className="w-4 h-4 text-primary" />
          <span>Filter Log Audit</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-muted mb-1">
              Organisasi (Org ID)
            </label>
            <Input
              placeholder="Filter berdasarkan Org ID..."
              value={orgIdFilter}
              onChange={(e) => {
                setOrgIdFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-muted mb-1">
              Jenis Aksi
            </label>
            <Select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              options={COMMON_ACTIONS}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-muted mb-1">
              Dari Tanggal
            </label>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-muted mb-1">
              Sampai Tanggal
            </label>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>
      </div>

      {/* Main Content States */}
      {isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      )}

      {isError && (
        <ErrorState
          title="Gagal Memuat Log Audit"
          message={(error as Error)?.message || 'Terjadi kesalahan saat memuat data riwayat audit.'}
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && logs.length === 0 && (
        <EmptyState
          icon={<ScrollText className="w-10 h-10 text-text-muted" />}
          title="Tidak Ada Catatan Log Audit"
          description={
            orgIdFilter || actionFilter !== 'all' || fromDate || toDate
              ? 'Tidak ada aktivitas mutasi yang cocok dengan kriteria filter saat ini.'
              : 'Belum ada catatan log audit yang terekam dalam sistem.'
          }
          className="py-12"
        />
      )}

      {!isLoading && !isError && logs.length > 0 && (
        <div className="space-y-4">
          <div className="border border-border rounded-lg overflow-hidden bg-surface">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Waktu</TableHead>
                  <TableHead>Aksi</TableHead>
                  <TableHead>Aktor / Pengguna</TableHead>
                  <TableHead>Organisasi</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Rincian Perubahan</TableHead>
                  <TableHead className="text-right">IP Address</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log: StaffAuditLog) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs text-text-muted whitespace-nowrap">
                      {formatDate(log.created_at)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getActionBadgeVariant(log.action)} size="sm">
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-text">
                      {log.user_id ? log.user_id.slice(0, 8) + '...' : 'Sistem'}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-text-muted">
                      {log.org_id ? log.org_id.slice(0, 8) + '...' : '-'}
                    </TableCell>
                    <TableCell className="text-xs text-text">
                      <span className="font-medium">{log.target_type}</span>
                      <span className="font-mono text-text-muted block text-xs">
                        {log.target_id.slice(0, 8)}...
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-text-muted max-w-xs truncate" title={typeof log.details === 'string' ? log.details : JSON.stringify(log.details)}>
                      {formatDetails(log.details)}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-text-muted text-right">
                      {log.ip_address || '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="flex justify-end pt-2">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AuditLogsPage;
