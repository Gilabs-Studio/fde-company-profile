import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NotificationPreferencesList } from './NotificationPreferencesList';
import type { NotificationPreference } from '../types/notifications.types';

describe('NotificationPreferencesList', () => {
  const samplePrefs: NotificationPreference[] = [
    {
      key: 'request_status',
      label: 'Pembaruan Status Request',
      description: 'Notifikasi email status backlog.',
      category: 'backlog',
      enabled: true,
      is_security: false,
    },
    {
      key: 'password_reset',
      label: 'Atur Ulang Kata Sandi Akun',
      description: 'Email keamanan akun.',
      category: 'security',
      enabled: true,
      is_security: true,
    },
  ];

  it('renders preferences list with security badge for mandatory items', () => {
    render(
      <NotificationPreferencesList
        preferences={samplePrefs}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onToggle={vi.fn()}
      />
    );

    expect(screen.getByText('Pembaruan Status Request')).toBeInTheDocument();
    expect(screen.getByText('Atur Ulang Kata Sandi Akun')).toBeInTheDocument();
    expect(screen.getByText('Keamanan (Wajib)')).toBeInTheDocument();

    // Security switch must be disabled
    const securitySwitch = screen.getByLabelText('Atur Ulang Kata Sandi Akun');
    expect(securitySwitch).toBeDisabled();

    // Non-security switch must be enabled
    const reqStatusSwitch = screen.getByLabelText('Pembaruan Status Request');
    expect(reqStatusSwitch).not.toBeDisabled();
  });

  it('triggers onToggle when non-security switch is clicked', () => {
    const handleToggle = vi.fn();
    render(
      <NotificationPreferencesList
        preferences={samplePrefs}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onToggle={handleToggle}
      />
    );

    const reqStatusSwitch = screen.getByLabelText('Pembaruan Status Request');
    fireEvent.click(reqStatusSwitch);
    expect(handleToggle).toHaveBeenCalledWith('request_status', false);
  });

  it('renders loading skeleton and error states', () => {
    const { rerender } = render(
      <NotificationPreferencesList
        preferences={[]}
        isLoading={true}
        isError={false}
        onRetry={vi.fn()}
        onToggle={vi.fn()}
      />
    );

    expect(screen.queryByText('Pembaruan Status Request')).not.toBeInTheDocument();

    const mockRetry = vi.fn();
    rerender(
      <NotificationPreferencesList
        preferences={[]}
        isLoading={false}
        isError={true}
        errorMessage="Koneksi terputus"
        onRetry={mockRetry}
        onToggle={vi.fn()}
      />
    );

    expect(screen.getByText('Gagal Memuat Preferensi Notifikasi')).toBeInTheDocument();
    expect(screen.getByText('Koneksi terputus')).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /Coba Lagi/i });
    fireEvent.click(retryBtn);
    expect(mockRetry).toHaveBeenCalledTimes(1);
  });
});
