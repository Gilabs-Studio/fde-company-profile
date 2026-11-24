import * as React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import {
  SessionProvider,
  useSession,
  RequireAuth,
  RequirePermission,
} from './index';

const TestConsumer: React.FC = () => {
  const session = useSession();
  return (
    <div>
      <span data-testid="user-name">{session.user?.name}</span>
      <span data-testid="org-name">{session.organization?.name}</span>
      <span data-testid="status">{session.status}</span>
    </div>
  );
};

describe('SessionContext and SessionProvider', () => {
  it('menyediakan data sesi bawaan saat di-render dalam SessionProvider', () => {
    render(
      <SessionProvider>
        <TestConsumer />
      </SessionProvider>
    );

    expect(screen.getByTestId('user-name').textContent).toBe('Kevin Sanjaya');
    expect(screen.getByTestId('org-name').textContent).toBe('PT Teknologi Hebat');
    expect(screen.getByTestId('status').textContent).toBe('authenticated');
  });

  it('RequireAuth menampilkan konten anak jika status terotentikasi', () => {
    render(
      <MemoryRouter>
        <SessionProvider initialSession={{ status: 'authenticated' }}>
          <RequireAuth>
            <div data-testid="protected-content">Konten Rahasia</div>
          </RequireAuth>
        </SessionProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
  });

  it('RequireAuth mengarahkan ke halaman login jika unauthenticated', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <SessionProvider initialSession={{ status: 'unauthenticated', user: null, organization: null }}>
          <Routes>
            <Route
              path="/dashboard"
              element={
                <RequireAuth>
                  <div>Dashboard</div>
                </RequireAuth>
              }
            />
            <Route path="/login" element={<div data-testid="login-page">Halaman Login</div>} />
          </Routes>
        </SessionProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId('login-page')).toBeInTheDocument();
  });

  it('RequirePermission menampilkan 403 jika izin tidak terpenuhi', () => {
    render(
      <MemoryRouter>
        <SessionProvider initialSession={{ permissions: ['backlog:read'] }}>
          <RequirePermission permission="billing:manage">
            <div data-testid="billing-content">Kelola Tagihan</div>
          </RequirePermission>
        </SessionProvider>
      </MemoryRouter>
    );

    expect(screen.queryByTestId('billing-content')).not.toBeInTheDocument();
    expect(screen.getByText(/403 - Akses Ditolak/)).toBeInTheDocument();
  });

  it('RequirePermission menampilkan konten jika izin terpenuhi', () => {
    render(
      <MemoryRouter>
        <SessionProvider initialSession={{ permissions: ['backlog:read', 'billing:manage'] }}>
          <RequirePermission permission="billing:manage">
            <div data-testid="billing-content">Kelola Tagihan</div>
          </RequirePermission>
        </SessionProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId('billing-content')).toBeInTheDocument();
  });
});
