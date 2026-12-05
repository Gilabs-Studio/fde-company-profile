// @vitest-environment jsdom
import * as React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act, waitFor } from '@testing-library/react';
import { CreateRequestPageView } from '../CreateRequestPageView';

vi.mock('@/i18n/routing', () => ({
  Link: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
});

describe('CreateRequestPageView', () => {
  it('mendukung dropdown Nama Project, opsi Lainnya, fitur awal berkategori, gaya custom blur, dan 3 warna', async () => {
    const onSubmit = vi.fn();
    const onCancel = vi.fn();

    render(
      <CreateRequestPageView
        onSubmit={onSubmit}
        onCancel={onCancel}
        isLoading={false}
      />
    );

    fireEvent.change(screen.getByLabelText('Nama Project'), {
      target: { value: '__other__' },
    });
    fireEvent.change(screen.getByLabelText('Nama project kustom'), {
      target: { value: 'Portal Reservasi Klinik' },
    });

    fireEvent.change(screen.getByLabelText('Deskripsi Project'), {
      target: { value: 'Portal pemesanan jadwal dokter dengan pengingat otomatis.' },
    });

    // Secara default fitur konsultasi tim developer sudah terisi
    expect(screen.getByText('1. Diskusi Fitur Bareng Tim Developer')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Tambah Fitur/i }));
    fireEvent.change(screen.getByLabelText('Nama fitur awal'), {
      target: { value: 'Sinkron Kalender Dokter' },
    });
    fireEvent.change(screen.getByLabelText('Kategori fitur awal'), {
      target: { value: 'integration' },
    });
    fireEvent.change(screen.getByLabelText('Deskripsi fitur awal'), {
      target: { value: 'Hubungkan Google Calendar per poli.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Fitur' }));

    expect(screen.getByText('2. Sinkron Kalender Dokter')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Custom / Kustom' }));
    fireEvent.change(screen.getByLabelText('Catatan gaya UI kustom'), {
      target: { value: 'Gaya editorial minimalis clean' },
    });
    expect(screen.getByText('Gaya UI Kustom')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Modul Fitur' }));
    expect(screen.getByText('Semua Fitur Terpilih')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Kirim Project' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const payload = onSubmit.mock.calls[0][0];
    expect(payload.title).toBe('Portal Reservasi Klinik');
    expect(payload.ui_style).toBe('custom');
    expect(payload.ui_style_note).toBe('Gaya editorial minimalis clean');
    expect(payload.roadmap_items).toHaveLength(2);
    expect(payload.roadmap_items[0].kind).toBe('question');
    expect(payload.roadmap_items[1].kind).toBe('integration');
    expect(payload.color_theme.startsWith('#')).toBe(true);
    expect(payload.secondary_color.startsWith('#')).toBe(true);
    expect(payload.accent_color.startsWith('#')).toBe(true);
  });

  it('membedakan UI preview Clean (borderless), Normal, Modern (spotlight + trend bar), dan Glassmorphic (glass panels)', () => {
    const { container } = render(
      <CreateRequestPageView
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        isLoading={false}
      />
    );

    const previewRoot = () => container.querySelector('[data-preview-style]');

    // Default clean: tanpa border sidebar, pakai preview-clean-card
    expect(previewRoot()?.getAttribute('data-preview-style')).toBe('clean');
    expect(container.querySelector('.preview-clean-card')).toBeTruthy();
    expect(container.querySelector('.preview-modern-spotlight')).toBeNull();

    // Switch ke Normal
    fireEvent.click(screen.getByRole('button', { name: 'Normal' }));
    expect(previewRoot()?.getAttribute('data-preview-style')).toBe('normal');
    expect(container.querySelector('.preview-clean-card')).toBeNull();
    expect(container.querySelector('.preview-modern-card')).toBeNull();

    // Switch ke Modern
    fireEvent.click(screen.getByRole('button', { name: 'Modern' }));
    expect(previewRoot()?.getAttribute('data-preview-style')).toBe('modern');
    expect(container.querySelector('.preview-modern-spotlight')).toBeTruthy();
    expect(container.querySelector('.preview-modern-card')).toBeTruthy();
    expect(screen.getByText('Live Trend')).toBeTruthy();

    // Switch ke Glassmorphic
    fireEvent.click(screen.getByRole('button', { name: 'Glassmorphic' }));
    expect(previewRoot()?.getAttribute('data-preview-style')).toBe('glassmorphic');
    expect(container.querySelector('.preview-glass-backdrop')).toBeTruthy();
    expect(container.querySelectorAll('.preview-glass-panel').length).toBeGreaterThanOrEqual(4);
  });

  it('tidak menampilkan tombol Naikkan/Turunkan dan mendukung drag/keyboard reorder pada handle fitur awal', () => {
    const onSubmit = vi.fn();
    render(
      <CreateRequestPageView
        onSubmit={onSubmit}
        onCancel={vi.fn()}
        isLoading={false}
      />
    );

    // Hapus fitur default terlebih dahulu untuk menguji urutan 2 fitur kustom
    fireEvent.click(screen.getByRole('button', { name: /Hapus Diskusi Fitur Bareng Tim Developer/i }));
    expect(screen.getByRole('button', { name: 'Pakai Diskusi Bareng Tim' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Tambah Fitur/i }));
    fireEvent.change(screen.getByLabelText('Nama fitur awal'), { target: { value: 'Fitur Pertama' } });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Fitur' }));

    fireEvent.click(screen.getByRole('button', { name: /Tambah Fitur/i }));
    fireEvent.change(screen.getByLabelText('Nama fitur awal'), { target: { value: 'Fitur Kedua' } });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Fitur' }));

    expect(screen.queryByRole('button', { name: /Naikkan/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Turunkan/i })).toBeNull();

    const handleSecond = screen.getByRole('button', {
      name: /Seret atau tekan panah atas\/bawah untuk mengurutkan Fitur Kedua/i,
    });
    fireEvent.keyDown(handleSecond, { key: 'ArrowUp' });

    const listItems = screen.getByRole('list', { name: 'Daftar fitur awal dapat diurutkan' }).querySelectorAll('li');
    expect(listItems[0].textContent).toContain('1. Fitur Kedua');
    expect(listItems[1].textContent).toContain('2. Fitur Pertama');
  });

  it('menampilkan animasi ketik placeholder deskripsi landing page katalog produk, copywriting tanpa Markdown, dan contoh judul fitur sederhana (Buku Besar, Kasir)', () => {
    vi.useFakeTimers();
    try {
      render(
        <CreateRequestPageView
          onSubmit={vi.fn()}
          onCancel={vi.fn()}
          isLoading={false}
        />
      );

      expect(screen.queryByText(/Markdown/i)).toBeNull();
      expect(screen.getByText('1. Diskusi Fitur Bareng Tim Developer')).toBeTruthy();

      const descOverlay = screen.getByTestId('typing-placeholder-textarea');
      expect(descOverlay.textContent).toContain('Contoh:');

      for (let step = 0; step < 75; step += 1) {
        act(() => {
          vi.advanceTimersByTime(30);
        });
      }
      expect(descOverlay.textContent).toContain('landing page dengan isi katalog produk');

      // Saat user mengetik deskripsi, overlay langsung hilang
      fireEvent.change(screen.getByLabelText('Deskripsi Project'), {
        target: { value: 'Landing page toko kue kering' },
      });
      expect(screen.queryByTestId('typing-placeholder-textarea')).toBeNull();

      // Buka modal Tambah Fitur dan pastikan contoh sederhana (Buku Besar, Kasir, Katalog Produk) tampil & beranimasi
      fireEvent.click(screen.getByRole('button', { name: /Tambah Fitur/i }));
      for (let step = 0; step < 20; step += 1) {
        act(() => {
          vi.advanceTimersByTime(30);
        });
      }
      const featureOverlay = screen.getByTestId('typing-placeholder-input');
      expect(featureOverlay.textContent).toContain('Buku Besar');
      expect(
        screen.getByText(/Contoh singkat: Buku Besar, Kasir, Katalog Produk/i)
      ).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('memvalidasi dan mengirim tautan Google Drive beserta input tertunda saat submit', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <CreateRequestPageView
        onSubmit={onSubmit}
        onCancel={vi.fn()}
        isLoading={false}
      />
    );

    fireEvent.change(screen.getByLabelText('Deskripsi Project'), {
      target: { value: 'Aplikasi manajemen gudang multi lokasi untuk tim operasional.' },
    });

    const driveInput = screen.getByLabelText('Tautan Google Drive');
    fireEvent.change(driveInput, { target: { value: 'https://example.com/not-drive' } });
    fireEvent.click(screen.getByRole('button', { name: /Tambah Link/i }));
    expect(screen.getByRole('alert').textContent).toContain('Google Drive yang valid');

    const firstUrl = 'https://drive.google.com/drive/folders/folder-123';
    const secondUrl = 'https://docs.google.com/document/d/doc-456/edit';
    fireEvent.change(driveInput, { target: { value: firstUrl } });
    fireEvent.click(screen.getByRole('button', { name: /Tambah Link/i }));

    const addedLink = screen.getByRole('link', { name: firstUrl }) as HTMLAnchorElement;
    expect(addedLink.href).toBe(firstUrl);
    expect(addedLink.target).toBe('_blank');

    // Pending valid link in input is also preserved when submitting
    fireEvent.change(driveInput, { target: { value: secondUrl } });
    fireEvent.click(screen.getByRole('button', { name: 'Kirim Project' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0][0].reference_gdrive_links).toEqual([
      firstUrl,
      secondUrl,
    ]);
  });
});
