import * as React from 'react';
import {
  Button,
  IconButton,
  Input,
  Textarea,
  Select,
  Checkbox,
  RadioGroup,
  Switch,
  FormField,
  FieldLabel,
  FieldDescription,
  FieldError,
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogContent,
  DialogFooter,
  ConfirmDialog,
  Drawer,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuDivider,
  Tabs,
  TabList,
  TabTrigger,
  TabPanel,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableEmpty,
  Pagination,
  Badge,
  StatusPill,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Avatar,
  Tooltip,
  useToast,
  Skeleton,
  Spinner,
  EmptyState,
  ErrorState,
  PageHeader,
} from '@/shared/ui';
import {
  Plus,
  Trash2,
  Settings,
  Mail,
  Search,
  MoreVertical,
  ExternalLink,
} from 'lucide-react';
import { formatRupiah, formatDate } from '@/shared/lib/format';

export const UIGalleryPage: React.FC = () => {
  const { toast } = useToast();

  // State dialogs and drawers
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false);
  const [drawerPosition, setDrawerPosition] = React.useState<'left' | 'right'>('right');

  // Form states
  const [switchState, setSwitchState] = React.useState(true);
  const [radioState, setRadioState] = React.useState('starter');
  const [currentPage, setCurrentPage] = React.useState(1);

  return (
    <div className="space-y-12 pb-16">
      {/* Header Halaman */}
      <PageHeader
        title="Galeri Sistem Desain Semantik"
        description="Dokumentasi interaktif seluruh 27 komponen shared UI dalam berbagai varian, ukuran, dan status."
        breadcrumbs={[
          { label: 'Portal', href: '/' },
          { label: 'Pengembangan', href: '#' },
          { label: 'Galeri UI', isCurrent: true },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                toast({
                  type: 'info',
                  title: 'Pemberitahuan Sistem',
                  description: 'Galeri UI siap diverifikasi untuk aksesibilitas dan responsivitas.',
                });
              }}
            >
              Uji Toast
            </Button>
            <Button
              variant="primary"
              size="sm"
              iconLeft={<Plus className="w-4 h-4" />}
              onClick={() => setIsDialogOpen(true)}
            >
              Buka Dialog
            </Button>
          </div>
        }
      />

      {/* 1. Buttons & IconButtons */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-text border-b border-border pb-2">
          1. Tombol (Button & IconButton)
        </h2>
        <Card>
          <CardHeader>
            <CardTitle>Varian Tombol</CardTitle>
            <CardDescription>
              Seluruh varian tombol memakai token semantik dengan kursor pointer dan active scale micro-interaction.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="link">Link</Button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Ukuran Kecil (sm)</Button>
              <Button size="md">Ukuran Standar (md, min 44px)</Button>
              <Button size="lg">Ukuran Besar (lg)</Button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button isLoading loadingText="Memproses...">
                Loading State
              </Button>
              <Button disabled>Disabled</Button>
              <Button iconLeft={<Plus className="w-4 h-4" />}>Dengan Icon Kiri</Button>
              <Button iconRight={<ExternalLink className="w-4 h-4" />}>Dengan Icon Kanan</Button>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-border-subtle">
              <div className="flex items-center gap-2">
                <span className="text-sm text-text-muted">IconButton:</span>
                <IconButton aria-label="Tambah data" variant="primary" size="md">
                  <Plus className="w-5 h-5" />
                </IconButton>
                <IconButton aria-label="Hapus data" variant="destructive" size="md">
                  <Trash2 className="w-5 h-5" />
                </IconButton>
                <IconButton aria-label="Pengaturan" variant="outline" size="md">
                  <Settings className="w-5 h-5" />
                </IconButton>
                <IconButton aria-label="Profil bulat" variant="secondary" shape="circle" size="md">
                  <Mail className="w-5 h-5" />
                </IconButton>
                <IconButton aria-label="Sedang memuat" isLoading size="md">
                  <Settings className="w-5 h-5" />
                </IconButton>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* 2. Formulir & Input */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-text border-b border-border pb-2">
          2. Formulir & Kontrol Masukan (Form Controls)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Input, Textarea & Select</CardTitle>
              <CardDescription>
                Mendukung auto-select on focus dan validasi numerik otomatis.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField id="input-normal">
                <FieldLabel>Nama Lengkap</FieldLabel>
                <Input placeholder="Contoh: Kevin Sanjaya" defaultValue="Kevin Sanjaya" />
                <FieldDescription>Masukkan nama resmi penanggung jawab akun.</FieldDescription>
              </FormField>

              <FormField id="input-with-icon">
                <FieldLabel>Cari Task</FieldLabel>
                <Input
                  prefixIcon={<Search className="w-4 h-4" />}
                  placeholder="Ketik kata kunci pencarian..."
                />
              </FormField>

              <FormField id="input-error" isError isRequired>
                <FieldLabel>Email Perusahaan</FieldLabel>
                <Input defaultValue="email-tidak-valid" isError />
                <FieldError>Format email tidak valid. Gunakan format nama@perusahaan.com.</FieldError>
              </FormField>

              <FormField id="textarea-field">
                <FieldLabel>Deskripsi Kebutuhan</FieldLabel>
                <Textarea placeholder="Tuliskan rincian request fitur atau perbaikan..." rows={3} />
              </FormField>

              <FormField id="select-field">
                <FieldLabel>Pilihan Paket Layanan</FieldLabel>
                <Select
                  options={[
                    { value: 'starter', label: 'Starter (1 Task Aktif - Rp7.500.000/bln)' },
                    { value: 'growth', label: 'Growth (2 Task Aktif - Rp15.000.000/bln)' },
                    { value: 'scale', label: 'Scale (4 Task Aktif - Rp30.000.000/bln)' },
                  ]}
                  defaultValue="growth"
                />
              </FormField>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Checkbox, Radio & Switch</CardTitle>
              <CardDescription>
                Elemen kontrol boolean dan opsi tunggal dengan aksesibilitas keyboard penuh.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-text">Pilihan Checkbox</h4>
                <Checkbox
                  label="Aktifkan Notifikasi Email"
                  description="Terima ringkasan rilis mingguan dan update task via email."
                  defaultChecked
                />
                <Checkbox
                  label="Otorisasi Penagihan Otomatis"
                  description="Izinkan staf memproses konfirmasi transfer lebih cepat."
                />
                <Checkbox
                  label="Opsi Nonaktif (Disabled)"
                  description="Pengaturan ini dikunci oleh kebijakan organisasi."
                  disabled
                />
              </div>

              <div className="space-y-3 pt-3 border-t border-border-subtle">
                <h4 className="text-sm font-semibold text-text">Pilihan RadioGroup</h4>
                <RadioGroup
                  name="subscription-plan"
                  value={radioState}
                  onChange={setRadioState}
                  options={[
                    {
                      value: 'starter',
                      label: 'Paket Starter',
                      description: 'Kapasitas 1 task aktif, cocok untuk sprint awal.',
                    },
                    {
                      value: 'growth',
                      label: 'Paket Growth',
                      description: 'Kapasitas 2 task aktif simultan, alur engineering cepat.',
                    },
                    {
                      value: 'scale',
                      label: 'Paket Scale',
                      description: 'Kapasitas 4 task aktif simultan untuk akselerasi produk.',
                    },
                  ]}
                />
              </div>

              <div className="space-y-3 pt-3 border-t border-border-subtle">
                <h4 className="text-sm font-semibold text-text">Toggle Switch</h4>
                <Switch
                  checked={switchState}
                  onCheckedChange={setSwitchState}
                  label="Mode Maintenance Organisasi"
                  description="Hanya staf admin yang dapat memperbarui backlog saat aktif."
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* 3. Overlays & Dialogs */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-text border-b border-border pb-2">
          3. Modal, Dialog & Drawer
        </h2>
        <Card>
          <CardHeader>
            <CardTitle>Interaksi Modal & Drawer</CardTitle>
            <CardDescription>
              Fokus terkurung (focus trap), penekanan Escape menutup modal, dan fokus kembali ke pemicu.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-4">
            <Button variant="primary" onClick={() => setIsDialogOpen(true)}>
              Buka Dialog Standar
            </Button>
            <Button variant="destructive" onClick={() => setIsConfirmOpen(true)}>
              Buka ConfirmDialog Destruktif
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setDrawerPosition('left');
                setIsDrawerOpen(true);
              }}
            >
              Buka Drawer Kiri
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setDrawerPosition('right');
                setIsDrawerOpen(true);
              }}
            >
              Buka Drawer Kanan
            </Button>

            <DropdownMenu
              trigger={
                <Button variant="outline" iconRight={<MoreVertical className="w-4 h-4" />}>
                  Opsi Dropdown
                </Button>
              }
            >
              <DropdownMenuItem
                icon={<Settings className="w-4 h-4" />}
                onClick={() =>
                  toast({ type: 'info', title: 'Menu Dipilih', description: 'Pengaturan Akun' })
                }
              >
                Pengaturan
              </DropdownMenuItem>
              <DropdownMenuItem
                icon={<Mail className="w-4 h-4" />}
                onClick={() =>
                  toast({ type: 'info', title: 'Menu Dipilih', description: 'Kirim Undangan' })
                }
              >
                Undang Anggota
              </DropdownMenuItem>
              <DropdownMenuDivider />
              <DropdownMenuItem
                variant="danger"
                icon={<Trash2 className="w-4 h-4" />}
                onClick={() => setIsConfirmOpen(true)}
              >
                Hapus Entitas
              </DropdownMenuItem>
            </DropdownMenu>
          </CardContent>
        </Card>
      </section>

      {/* 4. Tabs & Tabel Responsif */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-text border-b border-border pb-2">
          4. Tabs & Tabel Responsif
        </h2>
        <Card>
          <CardHeader>
            <CardTitle>Tabs & Tabel Terintegrasi</CardTitle>
            <CardDescription>
              Tabel memiliki scroll horizontal terisolasi yang tidak membuat seluruh layar bergeser.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="all">
              <TabList>
                <TabTrigger value="all">Semua Task (12)</TabTrigger>
                <TabTrigger value="active">Sedang Dikerjakan (2)</TabTrigger>
                <TabTrigger value="done">Selesai (10)</TabTrigger>
              </TabList>

              <TabPanel value="all">
                <Table containerClassName="mt-2">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kode & Judul Task</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Nilai Estimasi</TableHead>
                      <TableHead>Tanggal Update</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="font-medium">
                        <div>REQ-0024: Integrasi Autentikasi Google SSO</div>
                        <div className="text-xs text-text-muted">Diminta oleh Kevin Sanjaya</div>
                      </TableCell>
                      <TableCell>
                        <StatusPill status="active">Sedang Dikerjakan</StatusPill>
                      </TableCell>
                      <TableCell>{formatRupiah(7500000)}</TableCell>
                      <TableCell>{formatDate('2026-11-24T05:00:00Z')}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          Detail
                        </Button>
                      </TableCell>
                    </TableRow>

                    <TableRow>
                      <TableCell className="font-medium">
                        <div>REQ-0023: Optimasi Bundle & LCP Dashboard</div>
                        <div className="text-xs text-text-muted">Diminta oleh Tim Eng</div>
                      </TableCell>
                      <TableCell>
                        <StatusPill status="success">Selesai</StatusPill>
                      </TableCell>
                      <TableCell>{formatRupiah(15000000)}</TableCell>
                      <TableCell>{formatDate('2026-11-23T10:00:00Z')}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          Detail
                        </Button>
                      </TableCell>
                    </TableRow>

                    <TableRow>
                      <TableCell className="font-medium">
                        <div>REQ-0022: Notifikasi Email Mingguan</div>
                        <div className="text-xs text-text-muted">Diminta oleh Staf GiLabs</div>
                      </TableCell>
                      <TableCell>
                        <StatusPill status="pending">Menunggu Review</StatusPill>
                      </TableCell>
                      <TableCell>{formatRupiah(5000000)}</TableCell>
                      <TableCell>{formatDate('2026-11-20T12:00:00Z')}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          Detail
                        </Button>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>

                <Pagination
                  currentPage={currentPage}
                  totalPages={5}
                  totalItems={48}
                  pageSize={10}
                  onPageChange={setCurrentPage}
                  className="mt-4"
                />
              </TabPanel>

              <TabPanel value="active">
                <Table containerClassName="mt-2">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kode & Judul</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell>REQ-0024: Integrasi Autentikasi Google SSO</TableCell>
                      <TableCell>
                        <StatusPill status="active">Aktif</StatusPill>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TabPanel>

              <TabPanel value="done">
                <Table containerClassName="mt-2">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kode & Judul</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableEmpty colSpan={2} message="Belum ada task yang diselesaikan minggu ini." />
                  </TableBody>
                </Table>
              </TabPanel>
            </Tabs>
          </CardContent>
        </Card>
      </section>

      {/* 5. Status, Badges, Avatar & Tooltips */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-text border-b border-border pb-2">
          5. Badge, StatusPill, Avatar & Tooltip
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Badge & StatusPill</CardTitle>
              <CardDescription>Penanda status dengan skema warna semantik GiLabs.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary">Primary</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="success">Sukses</Badge>
                <Badge variant="warning">Peringatan</Badge>
                <Badge variant="danger">Gagal</Badge>
                <Badge variant="info">Informasi</Badge>
                <Badge variant="neutral">Netral</Badge>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border-subtle">
                <StatusPill status="active">Aktif</StatusPill>
                <StatusPill status="pending">Menunggu</StatusPill>
                <StatusPill status="success">Selesai</StatusPill>
                <StatusPill status="warning">Peringatan</StatusPill>
                <StatusPill status="danger">Batal</StatusPill>
                <StatusPill status="info">Terkirim</StatusPill>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Avatar & Tooltip</CardTitle>
              <CardDescription>Avatar inisial teks dan tooltip informatif saat hover.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar name="Kevin Sanjaya" size="sm" status="online" />
                <Avatar name="Ahmad Dahlan" size="md" status="busy" />
                <Avatar name="Siti Rahma" size="lg" status="away" />
                <Avatar name="GiLabs System" size="xl" status="offline" />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-border-subtle">
                <Tooltip content="Tooltip posisi atas" position="top">
                  <Button variant="outline" size="sm">
                    Hover Atas
                  </Button>
                </Tooltip>
                <Tooltip content="Tooltip posisi bawah" position="bottom">
                  <Button variant="outline" size="sm">
                    Hover Bawah
                  </Button>
                </Tooltip>
                <Tooltip content="Tooltip posisi kiri" position="left">
                  <Button variant="outline" size="sm">
                    Hover Kiri
                  </Button>
                </Tooltip>
                <Tooltip content="Tooltip posisi kanan" position="right">
                  <Button variant="outline" size="sm">
                    Hover Kanan
                  </Button>
                </Tooltip>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* 6. Umpan Balik Async (4 Keadaan UX) */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-text border-b border-border pb-2">
          6. Standar UX: 4 Keadaan Async (Loading, Empty, Error, Success)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Loading Skeleton */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Spinner size="sm" />
                <span>1. Loading State</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-24 w-full rounded-md" />
              <div className="flex gap-2">
                <Skeleton className="h-9 w-20" />
                <Skeleton className="h-9 w-20" />
              </div>
            </CardContent>
          </Card>

          {/* Empty State */}
          <EmptyState
            title="Belum Ada Request"
            description="Mulai tambahkan request pertama Anda ke dalam backlog untuk diproses oleh tim kami."
            actionLabel="Buat Request Baru"
            onAction={() =>
              toast({ type: 'success', title: 'Aksi Diklik', description: 'Form request terbuka.' })
            }
          />

          {/* Error State */}
          <ErrorState
            title="Koneksi Terputus"
            message="Gagal sinkronisasi data dengan server. Periksa jaringan Anda dan coba kembali."
            onRetry={() => {
              toast({ type: 'info', title: 'Mencoba Kembali', description: 'Memuat ulang data...' });
            }}
          />
        </div>
      </section>

      {/* Dialogs and Drawers mounted on page */}
      <Dialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        aria-labelledby="sample-dialog-title"
        aria-describedby="sample-dialog-desc"
      >
        <DialogHeader>
          <DialogTitle id="sample-dialog-title">Konfirmasi Pengaturan</DialogTitle>
          <DialogDescription id="sample-dialog-desc">
            Ini adalah modal dialog semantik yang memanfaatkan browser native dialog dengan focus containment.
          </DialogDescription>
        </DialogHeader>
        <DialogContent>
          <p className="text-sm text-text leading-relaxed">
            Menekan tombol <code>Escape</code> atau mengklik area backdrop luar akan menutup dialog ini
            secara otomatis dan mengembalikan fokus ke tombol pemicu awal.
          </p>
        </DialogContent>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setIsDialogOpen(false)}>
            Tutup
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setIsDialogOpen(false);
              toast({
                type: 'success',
                title: 'Berhasil Disimpan',
                description: 'Perubahan Anda telah berhasil diterapkan.',
              });
            }}
          >
            Simpan Perubahan
          </Button>
        </DialogFooter>
      </Dialog>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        title="Hapus Request dari Backlog?"
        description="Tindakan ini akan menghapus request dan seluruh riwayat pengerjaan secara permanen. Data yang telah dihapus tidak dapat dipulihkan."
        confirmLabel="Ya, Hapus Permanen"
        cancelLabel="Batal"
        isDestructive
        onConfirm={() => {
          setIsConfirmOpen(false);
          toast({
            type: 'error',
            title: 'Request Dihapus',
            description: 'Item berhasil dihapus dari backlog.',
          });
        }}
      />

      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        position={drawerPosition}
        title={`Panel Detail (${drawerPosition === 'left' ? 'Kiri' : 'Kanan'})`}
      >
        <div className="space-y-4">
          <p className="text-sm text-text-muted leading-relaxed">
            Drawer samping ini dapat digunakan untuk menampilkan ringkasan detail task, riwayat invoice, atau
            navigasi mobile tanpa berpindah halaman.
          </p>
          <div className="p-4 rounded-md bg-surface-raised border border-border-subtle space-y-2">
            <h4 className="text-xs font-semibold uppercase text-text-muted tracking-wider">
              Metrik Ringkas
            </h4>
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Kapasitas:</span>
              <span className="font-semibold text-text">2 Slot</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-text-muted">Estimasi Biaya:</span>
              <span className="font-semibold text-text">{formatRupiah(15000000)}</span>
            </div>
          </div>
          <Button variant="primary" className="w-full" onClick={() => setIsDrawerOpen(false)}>
            Selesai Meninjau
          </Button>
        </div>
      </Drawer>
    </div>
  );
};

export default UIGalleryPage;
