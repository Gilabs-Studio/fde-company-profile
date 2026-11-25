import * as React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import {
  SessionProvider,
  useSession,
  RequireAuth,
  RequirePermission,
  isInternalPath,
  sanitizeReturnUrl,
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
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('menyediakan data sesi saat initialSession diberikan', () => {
    render(
      <SessionProvider
        initialSession={{
          status: 'authenticated',
          user: { id: 'u1', email: 'user@test.id', name: 'Budi Test' },
          organization: {
            id: 'o1',
            name: 'PT Maju Terus',
            slug: 'maju-terus',
            status: 'active',
            active_slot_limit: 2,
          },
        }}
      >
        <TestConsumer />
      </SessionProvider>
    );

    expect(screen.getByTestId('user-name').textContent).toBe('Budi Test');
    expect(screen.getByTestId('org-name').textContent).toBe('PT Maju Terus');
    expect(screen.getByTestId('status').textContent).toBe('authenticated');
  });

  it('melakukan bootstrap nyata via GET /auth/me dan mengubah status ke authenticated', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          user: { id: 'usr-1', email: 'owner@solusi.id', name: 'Owner Solusi', staff_role: '' },
          org: { id: 'org-1', name: 'PT Solusi Digital', slug: 'solusi', status: 'active', active_slot_limit: 2 },
          role: 'client_owner',
          permissions: ['team:manage', 'org:update'],
        },
      }),
    });

    render(
      <SessionProvider>
        <TestConsumer />
      </SessionProvider>
    );

    expect(screen.getByTestId('status').textContent).toBe('loading');

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('authenticated');
    });

    expect(screen.getByTestId('user-name').textContent).toBe('Owner Solusi');
    expect(screen.getByTestId('org-name').textContent).toBe('PT Solusi Digital');
  });

  it('mengubah status ke unauthenticated jika GET /auth/me mengembalikan 401', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({
        success: false,
        error: { code: 'UNAUTHORIZED' },
      }),
    });

    render(
      <SessionProvider>
        <TestConsumer />
      </SessionProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('unauthenticated');
    });

    expect(screen.getByTestId('user-name').textContent).toBe('');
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

  it('RequireAuth mengarahkan ke halaman login jika unauthenticated dengan return_url tersanitasi', () => {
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

  describe('Kebijakan Redirect Jalur Internal (Open Redirect Protection)', () => {
    it('menerima jalur internal yang valid', () => {
      expect(isInternalPath('/team')).toBe(true);
      expect(isInternalPath('/account?tab=security')).toBe(true);
      expect(isInternalPath('/releases/v1.0')).toBe(true);
      expect(isInternalPath('/')).toBe(true);
    });

    it('menolak URL eksternal, protocol-relative, dan skema berbahaya', () => {
      expect(isInternalPath('https://evil.com')).toBe(false);
      expect(isInternalPath('http://attacker.org/login')).toBe(false);
      expect(isInternalPath('//malicious.com')).toBe(false);
      expect(isInternalPath('/\\evil.com')).toBe(false);
      expect(isInternalPath('javascript:alert(1)')).toBe(false);
      expect(isInternalPath('data:text/html,hack')).toBe(false);
      expect(isInternalPath('')).toBe(false);
      expect(isInternalPath(null)).toBe(false);
      expect(isInternalPath(undefined)).toBe(false);
    });

    it('sanitizeReturnUrl mengembalikan fallback jika input berbahaya', () => {
      expect(sanitizeReturnUrl('/team')).toBe('/team');
      expect(sanitizeReturnUrl('https://evil.com')).toBe('/');
      expect(sanitizeReturnUrl('//evil.com', '/dashboard')).toBe('/dashboard');
      expect(sanitizeReturnUrl(null, '/home')).toBe('/home');
    });
  });
});
