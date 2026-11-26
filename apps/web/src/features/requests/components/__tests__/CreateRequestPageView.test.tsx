// @vitest-environment jsdom
import * as React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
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

    // Pilih "Lainnya" lalu ketik nama project kustom
    fireEvent.change(screen.getByLabelText('Nama Project'), {
      target: { value: '__other__' },
    });
    fireEvent.change(screen.getByLabelText('Nama project kustom'), {
      target: { value: 'Portal Reservasi Klinik' },
    });

    // Isi deskripsi project
    fireEvent.change(screen.getByLabelText('Deskripsi Project'), {
      target: { value: 'Portal pemesanan jadwal dokter dengan pengingat otomatis.' },
    });

    // Tambah fitur awal berkategori lewat tombol dialog minimalis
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

    // Pilih gaya UI Custom dan isi catatan
    fireEvent.click(screen.getByRole('button', { name: 'Custom / Kustom' }));
    fireEvent.change(screen.getByLabelText('Catatan gaya UI kustom'), {
      target: { value: 'Gaya editorial minimalis clean' },
    });
    expect(screen.getByText('Gaya UI Kustom')).toBeTruthy();

    // Uji interaksi tab pada pratinjau
    fireEvent.click(screen.getByRole('button', { name: 'Modul Fitur' }));
    expect(screen.getByText('Semua Fitur Terpilih')).toBeTruthy();

    // Submit form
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
});
