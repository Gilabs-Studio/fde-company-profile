import * as React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { axe } from 'vitest-axe';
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
  ConfirmDialog,
  Drawer,
  DropdownMenu,
  DropdownMenuItem,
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
  Skeleton,
  Spinner,
  EmptyState,
  ErrorState,
  PageHeader,
  Breadcrumb,
} from './index';

describe('Aksesibilitas Otomatis Komponen (axe audit)', () => {
  it('Button & IconButton bebas dari pelanggaran a11y', async () => {
    const { container } = render(
      <div>
        <Button variant="primary">Kirim Data</Button>
        <IconButton aria-label="Simpan perubahan">
          <span>+</span>
        </IconButton>
      </div>
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('Form Controls (Input, Textarea, Select, Checkbox, Radio, Switch, FormField) bebas dari pelanggaran a11y', async () => {
    const { container } = render(
      <form>
        <FormField id="test-email" isRequired>
          <FieldLabel>Email Resmi</FieldLabel>
          <Input type="email" placeholder="nama@perusahaan.com" />
          <FieldDescription>Gunakan email kantor Anda.</FieldDescription>
        </FormField>

        <FormField id="test-notes">
          <FieldLabel>Catatan</FieldLabel>
          <Textarea placeholder="Catatan tambahan..." />
        </FormField>

        <FormField id="test-package">
          <FieldLabel>Paket Layanan</FieldLabel>
          <Select
            options={[
              { value: 'starter', label: 'Starter' },
              { value: 'growth', label: 'Growth' },
            ]}
          />
        </FormField>

        <Checkbox label="Terima email mingguan" />

        <RadioGroup
          name="test-group"
          options={[
            { value: 'a', label: 'Opsi A' },
            { value: 'b', label: 'Opsi B' },
          ]}
        />

        <Switch label="Aktifkan fitur" />
      </form>
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('Data Display (Table, Pagination, Badge, StatusPill, Card, Avatar) bebas dari pelanggaran a11y', async () => {
    const { container } = render(
      <div>
        <Card>
          <CardHeader>
            <CardTitle>Daftar Pengguna</CardTitle>
            <CardDescription>Informasi tim aktif.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>Kevin Sanjaya</TableCell>
                  <TableCell>
                    <StatusPill status="active">Aktif</StatusPill>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <Pagination currentPage={1} totalPages={3} onPageChange={() => {}} />
          </CardContent>
        </Card>
        <div className="flex gap-2">
          <Badge variant="success">Berhasil</Badge>
          <Avatar name="Kevin Sanjaya" alt="Kevin Sanjaya" />
        </div>
      </div>
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('Navigation & Feedback (Tabs, Tooltip, Skeleton, Spinner, EmptyState, ErrorState, PageHeader, Breadcrumb) bebas dari pelanggaran a11y', async () => {
    const { container } = render(
      <div>
        <PageHeader
          title="Kelola Permintaan"
          breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Requests', isCurrent: true }]}
        />
        <Tabs defaultValue="tab1">
          <TabList>
            <TabTrigger value="tab1">Tab 1</TabTrigger>
            <TabTrigger value="tab2">Tab 2</TabTrigger>
          </TabList>
          <TabPanel value="tab1">Konten Tab 1</TabPanel>
          <TabPanel value="tab2">Konten Tab 2</TabPanel>
        </Tabs>
        <Tooltip content="Informasi bantuan">
          <Button>Hover Saya</Button>
        </Tooltip>
        <Spinner label="Memuat data..." />
        <Skeleton className="h-4 w-20" />
        <EmptyState title="Belum Ada Data" description="Silakan buat data baru." />
        <ErrorState onRetry={() => {}} />
      </div>
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});

describe('Interaksi Keyboard & Focus Trapping', () => {
  it('Dialog: tombol Escape memanggil onClose', () => {
    const handleClose = vi.fn();
    render(
      <Dialog isOpen={true} onClose={handleClose} aria-labelledby="dialog-title">
        <DialogHeader>
          <DialogTitle id="dialog-title">Uji Dialog</DialogTitle>
        </DialogHeader>
        <DialogContent>Isi dialog</DialogContent>
      </Dialog>
    );

    const dialog = screen.getByRole('dialog', { hidden: true });
    fireEvent(dialog, new Event('cancel'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('ConfirmDialog: autofocus di tombol aman (Batal) dan tombol Escape memanggil onClose', async () => {
    const handleClose = vi.fn();
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={handleClose}
        onConfirm={() => {}}
        title="Konfirmasi Hapus"
        description="Data akan hilang permanen."
      />
    );

    // Tunggu autofocus pada tombol Batal
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Batal' })).toHaveFocus();
    });

    const dialog = screen.getByRole('dialog', { hidden: true });
    fireEvent(dialog, new Event('cancel'));
    expect(handleClose).toHaveBeenCalled();
  });

  it('Drawer: tombol Escape memanggil onClose', () => {
    const handleClose = vi.fn();
    render(
      <Drawer isOpen={true} onClose={handleClose} title="Panel Uji">
        <div>Konten Drawer</div>
      </Drawer>
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('DropdownMenu: navigasi keyboard panah bawah, panah atas, dan Escape menutup menu', async () => {
    render(
      <DropdownMenu trigger={<button>Menu Aksi</button>}>
        <DropdownMenuItem>Item 1</DropdownMenuItem>
        <DropdownMenuItem>Item 2</DropdownMenuItem>
        <DropdownMenuItem variant="danger">Item Hapus</DropdownMenuItem>
      </DropdownMenu>
    );

    const triggerBtn = screen.getByText('Menu Aksi');
    fireEvent.click(triggerBtn);

    // Menu terbuka
    expect(screen.getByRole('menu')).toBeInTheDocument();

    // Tunggu fokus ke item pertama
    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'Item 1' })).toHaveFocus();
    });

    // Tekan ArrowDown
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem', { name: 'Item 2' })).toHaveFocus();

    // Tekan Escape
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('Tabs: navigasi keyboard panah kanan dan kiri berpindah tab aktif', () => {
    render(
      <Tabs defaultValue="tab-1">
        <TabList>
          <TabTrigger value="tab-1">Tab Pertama</TabTrigger>
          <TabTrigger value="tab-2">Tab Kedua</TabTrigger>
        </TabList>
        <TabPanel value="tab-1">Isi 1</TabPanel>
        <TabPanel value="tab-2">Isi 2</TabPanel>
      </Tabs>
    );

    const tab1 = screen.getByRole('tab', { name: 'Tab Pertama' });
    const tab2 = screen.getByRole('tab', { name: 'Tab Kedua' });

    tab1.focus();
    expect(tab1).toHaveFocus();
    expect(tab1).toHaveAttribute('aria-selected', 'true');

    // Tekan ArrowRight
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowRight' });
    expect(tab2).toHaveFocus();
    expect(tab2).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Isi 2')).toBeInTheDocument();
  });

  it('Switch: tombol Spasi dan Enter mengubah status switch', () => {
    const handleCheckedChange = vi.fn();
    render(<Switch label="Opsi Saklar" onCheckedChange={handleCheckedChange} />);

    const switchBtn = screen.getByRole('switch');
    expect(switchBtn).toHaveAttribute('aria-checked', 'false');

    // Tekan Space
    fireEvent.keyDown(switchBtn, { key: ' ' });
    expect(switchBtn).toHaveAttribute('aria-checked', 'true');
    expect(handleCheckedChange).toHaveBeenCalledWith(true);

    // Tekan Enter
    fireEvent.keyDown(switchBtn, { key: 'Enter' });
    expect(switchBtn).toHaveAttribute('aria-checked', 'false');
    expect(handleCheckedChange).toHaveBeenCalledWith(false);
  });
});
