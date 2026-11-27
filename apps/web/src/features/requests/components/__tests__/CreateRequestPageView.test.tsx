// @vitest-environment jsdom
import * as React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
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

    fireEvent.change(screen.getByLabelText('Deskripsi Project (Mendukung Markdown)'), {
      target: { value: 'Portal pemesanan jadwal dokter dengan pengingat otomatis.' },
    });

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

    expect(screen.getByText('1. Sinkron Kalender Dokter')).toBeTruthy();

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
    expect(payload.roadmap_items).toHaveLength(1);
    expect(payload.roadmap_items[0].kind).toBe('integration');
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

  it('menampilkan animasi ketik placeholder deskripsi landing page katalog produk dan contoh judul fitur sederhana (Buku Besar, Kasir)', () => {
    vi.useFakeTimers();
    try {
      render(
        <CreateRequestPageView
          onSubmit={vi.fn()}
          onCancel={vi.fn()}
          isLoading={false}
        />
      );

      const descOverlay = screen.getByTestId('typing-placeholder-textarea');
      expect(descOverlay.textContent).toContain('Contoh:');

      for (let step = 0; step < 75; step += 1) {
        act(() => {
          vi.advanceTimersByTime(30);
        });
      }
      expect(descOverlay.textContent).toContain('landing page dengan isi katalog produk');

      // Tombol Jeda contoh menghentikan animasi tanpa aria-pressed (WCAG 2.2.2)
      const pauseBtn = screen.getByRole('button', { name: 'Jeda contoh' });
      expect(pauseBtn.getAttribute('aria-pressed')).toBeNull();
      fireEvent.click(pauseBtn);
      expect(screen.getByRole('button', { name: 'Putar contoh' })).toBeTruthy();

      // Saat user mengetik deskripsi, overlay langsung hilang
      fireEvent.change(screen.getByLabelText('Deskripsi Project (Mendukung Markdown)'), {
        target: { value: 'Landing page toko kue kering' },
      });
      expect(screen.queryByTestId('typing-placeholder-textarea')).toBeNull();

      // Buka modal Tambah Fitur dan pastikan contoh sederhana (Buku Besar, Kasir, Katalog Produk) tampil & beranimasi
      fireEvent.click(screen.getByRole('button', { name: /Tambah Fitur/i }));
      fireEvent.click(screen.getByRole('button', { name: 'Putar contoh' }));
      for (let step = 0; step < 20; step += 1) {
        act(() => {
          vi.advanceTimersByTime(30);
        });
      }
      const featureOverlay = screen.getByTestId('typing-placeholder-input');
      expect(featureOverlay.textContent).toContain('Buku Besar');
      expect(
        screen.getByText(/Tulis nama menu atau bagian fitur secara singkat — misal: Buku Besar, Kasir, Katalog Produk/i)
      ).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });
});
