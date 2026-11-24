import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Building2,
  Plus,
  Search,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { adminService } from './admin.service';
import type { StaffOrg, CreateOrgDTO } from './admin.types';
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
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogContent,
  DialogFooter,
} from '@/shared/ui/dialog';
import { FormField, FieldLabel, FieldError, FieldDescription } from '@/shared/ui/form-field';
import { formatDate } from '@/shared/lib/format';

export const ClientsListPage: React.FC = () => {
  const queryClient = useQueryClient();

  // Search & Filter State
  const [searchTerm, setSearchTerm] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [page, setPage] = React.useState(1);
  const perPage = 10;

  // Debounce search
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Create Client Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [activeSlotLimit, setActiveSlotLimit] = React.useState(2);
  const [ownerEmail, setOwnerEmail] = React.useState('');
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({});
  const [serverError, setServerError] = React.useState<string | null>(null);

  // Auto-generate slug from name if slug hasn't been manually edited
  const [isSlugTouched, setIsSlugTouched] = React.useState(false);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    if (!isSlugTouched) {
      const generated = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      setSlug(generated);
    }
  };

  // Orgs Query
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['staff', 'orgs', { q: debouncedSearch, status: statusFilter, page, perPage }],
    queryFn: () =>
      adminService.listOrgs({
        q: debouncedSearch,
        status: statusFilter,
        page,
        per_page: perPage,
      }),
  });

  const orgs = data?.data ?? [];
  const meta = data?.meta;
  const totalPages = meta?.total ? Math.ceil(meta.total / perPage) : 1;

  // Create Client Mutation
  const createMutation = useMutation({
    mutationFn: async (payload: { org: CreateOrgDTO; email: string }) => {
      const newOrg = await adminService.createOrg(payload.org);
      await adminService.inviteFirstOwner(newOrg.id, payload.email);
      return newOrg;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff', 'orgs'] });
      setIsCreateModalOpen(false);
      resetForm();
    },
    onError: (err: Error) => {
      setServerError(err.message || 'Gagal membuat klien baru.');
    },
  });

  const resetForm = () => {
    setName('');
    setSlug('');
    setActiveSlotLimit(2);
    setOwnerEmail('');
    setFormErrors({});
    setServerError(null);
    setIsSlugTouched(false);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!name.trim()) {
      errors.name = 'Nama organisasi wajib diisi.';
    }
    if (!slug.trim()) {
      errors.slug = 'Slug organisasi wajib diisi.';
    } else if (!/^[a-z0-9-]+$/.test(slug)) {
      errors.slug = 'Slug hanya boleh berisi huruf kecil, angka, dan tanda strip (-).';
    }
    if (!activeSlotLimit || activeSlotLimit < 1) {
      errors.activeSlotLimit = 'Kapasitas slot minimal 1.';
    }
    if (!ownerEmail.trim()) {
      errors.ownerEmail = 'Email pemilik pertama wajib diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) {
      errors.ownerEmail = 'Format email tidak valid.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (!validateForm()) return;

    createMutation.mutate({
      org: {
        name: name.trim(),
        slug: slug.trim(),
        active_slot_limit: activeSlotLimit,
      },
      email: ownerEmail.trim(),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daftar Klien"
        description="Kelola seluruh akun organisasi klien yang terdaftar, kuota slot aktif, dan status langganan."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              resetForm();
              setIsCreateModalOpen(true);
            }}
            className="cursor-pointer"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Buat Klien Baru
          </Button>
        }
      />

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
          <Input
            placeholder="Cari berdasarkan nama atau slug klien..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="w-full sm:w-48">
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'Semua Status' },
              { value: 'active', label: 'Aktif' },
              { value: 'suspended', label: 'Ditangguhkan' },
            ]}
          />
        </div>
      </div>

      {/* Main Content States */}
      {isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}

      {isError && (
        <ErrorState
          title="Gagal Memuat Daftar Klien"
          message={(error as Error)?.message || 'Terjadi kesalahan saat memuat data organisasi.'}
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && orgs.length === 0 && (
        <EmptyState
          icon={<Building2 className="w-10 h-10 text-text-muted" />}
          title="Tidak Ada Klien Ditemukan"
          description={
            debouncedSearch || statusFilter !== 'all'
              ? 'Tidak ada organisasi yang cocok dengan kriteria pencarian atau filter yang dipilih.'
              : 'Belum ada organisasi klien yang terdaftar dalam sistem.'
          }
          actionNode={
            <Button
              variant="primary"
              onClick={() => {
                resetForm();
                setIsCreateModalOpen(true);
              }}
              className="cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Buat Klien Pertama
            </Button>
          }
          className="py-12"
        />
      )}

      {!isLoading && !isError && orgs.length > 0 && (
        <div className="space-y-4">
          <div className="border border-border rounded-lg overflow-hidden bg-surface">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Organisasi Klien</TableHead>
                  <TableHead>Slug Domain</TableHead>
                  <TableHead>Kapasitas Slot</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Terdaftar Sejak</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orgs.map((org: StaffOrg) => {
                  const isActive = org.status === 'active';
                  return (
                    <TableRow key={org.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-md bg-surface-raised border border-border flex items-center justify-center font-bold text-xs text-text">
                            {org.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-semibold text-text block leading-tight">
                              {org.name}
                            </span>
                            <span className="font-mono text-xs text-text-muted">
                              {org.id.slice(0, 8)}...
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-text-muted">
                        {org.slug}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" size="sm">
                          {org.active_slot_limit} Slot Task
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={isActive ? 'success' : 'danger'} size="sm">
                          {isActive ? 'Aktif' : 'Ditangguhkan'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-text-muted">
                        {formatDate(org.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Link
                          to={`/admin/clients/${org.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold text-primary hover:bg-surface-raised transition-colors cursor-pointer"
                        >
                          Lihat Detail
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}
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

      {/* Modal Buat Klien Baru */}
      <Dialog
        isOpen={isCreateModalOpen}
        onClose={() => {
          if (!createMutation.isPending) {
            setIsCreateModalOpen(false);
          }
        }}
        size="md"
      >
        <DialogHeader>
          <DialogTitle>Buat Organisasi Klien Baru</DialogTitle>
          <DialogDescription>
            Daftarkan organisasi baru ke sistem. Email undangan aktivasi akan otomatis dikirimkan ke pemilik pertama.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreateSubmit}>
          <DialogContent className="space-y-4">
            {serverError && (
              <div className="p-3 bg-danger/10 text-danger text-xs rounded-md flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <FormField isRequired isError={!!formErrors.name}>
              <FieldLabel>Nama Organisasi</FieldLabel>
              <Input
                placeholder="Contoh: PT Maju Bersama Digital"
                value={name}
                onChange={handleNameChange}
                autoFocus
              />
              {formErrors.name && <FieldError>{formErrors.name}</FieldError>}
            </FormField>

            <FormField isRequired isError={!!formErrors.slug}>
              <FieldLabel>Slug Domain Organisasi</FieldLabel>
              <Input
                placeholder="contoh: maju-bersama"
                value={slug}
                onChange={(e) => {
                  setIsSlugTouched(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                }}
              />
              <FieldDescription>
                Digunakan sebagai identitas rute dan isolasi sub-entitas (hanya huruf kecil, angka, dan strip).
              </FieldDescription>
              {formErrors.slug && <FieldError>{formErrors.slug}</FieldError>}
            </FormField>

            <FormField isRequired isError={!!formErrors.activeSlotLimit}>
              <FieldLabel>Kapasitas Slot Task Aktif</FieldLabel>
              <Input
                type="number"
                min={1}
                max={50}
                value={activeSlotLimit}
                onChange={(e) => setActiveSlotLimit(parseInt(e.target.value, 10) || 1)}
              />
              <FieldDescription>
                Jumlah maksimal task bersamaan yang dapat dikerjakan untuk klien ini.
              </FieldDescription>
              {formErrors.activeSlotLimit && (
                <FieldError>{formErrors.activeSlotLimit}</FieldError>
              )}
            </FormField>

            <FormField isRequired isError={!!formErrors.ownerEmail}>
              <FieldLabel>Email Pemilik Pertama (First Owner)</FieldLabel>
              <Input
                type="email"
                placeholder="owner@klien.com"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
              />
              <FieldDescription>
                Tautan penerimaan undangan akan dikirimkan ke email ini untuk mengonfigurasi kata sandi.
              </FieldDescription>
              {formErrors.ownerEmail && (
                <FieldError>{formErrors.ownerEmail}</FieldError>
              )}
            </FormField>
          </DialogContent>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCreateModalOpen(false)}
              disabled={createMutation.isPending}
              className="cursor-pointer"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={createMutation.isPending}
              className="cursor-pointer"
            >
              Buat & Kirim Undangan
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
};

export default ClientsListPage;
