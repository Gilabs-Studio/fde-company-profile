import * as React from 'react';
import {
  LayoutDashboard,
  ListTodo,
  Rocket,
  CreditCard,
  Users,
  Palette,
  Building2,
  FolderGit2,
  User as UserIcon,
  Inbox,
  ScrollText,
} from 'lucide-react';
import type { Session } from './session/types';

export interface NavItem {
  id: string;
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: string;
  roles?: string[];
  badge?: string;
  section?: 'main' | 'management' | 'dev';
}

export const clientNavigationConfig: NavItem[] = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    href: '/',
    icon: LayoutDashboard,
    section: 'main',
  },
  {
    id: 'backlog',
    title: 'Backlog & Task',
    href: '/backlog',
    icon: ListTodo,
    permission: 'backlog:read',
    section: 'main',
  },
  {
    id: 'delivery',
    title: 'Catatan Rilis',
    href: '/releases',
    icon: Rocket,
    permission: 'delivery:read',
    section: 'main',
  },
  {
    id: 'billing',
    title: 'Tagihan & Paket',
    href: '/billing',
    icon: CreditCard,
    permission: 'billing:read',
    section: 'main',
  },
  {
    id: 'team',
    title: 'Anggota Tim',
    href: '/team',
    icon: Users,
    permission: 'team:manage',
    section: 'management',
  },
  {
    id: 'account',
    title: 'Akun & Profil',
    href: '/account',
    icon: UserIcon,
    section: 'management',
  },
  {
    id: 'example',
    title: 'Contoh Modul',
    href: '/example',
    icon: FolderGit2,
    section: 'management',
  },
];

export const staffNavigationConfig: NavItem[] = [
  {
    id: 'admin-queue',
    title: 'Antrean Tindakan',
    href: '/admin',
    icon: Inbox,
    section: 'main',
  },
  {
    id: 'admin-clients',
    title: 'Daftar Klien',
    href: '/admin/clients',
    icon: Building2,
    section: 'main',
  },
  {
    id: 'admin-audit',
    title: 'Log Audit',
    href: '/admin/audit-logs',
    icon: ScrollText,
    section: 'main',
  },
  {
    id: 'account',
    title: 'Akun & Profil',
    href: '/account',
    icon: UserIcon,
    section: 'management',
  },
];

const devNavItems: NavItem[] = [
  {
    id: 'dev-ui',
    title: 'Galeri Desain (Dev)',
    href: '/dev/ui',
    icon: Palette,
    badge: 'DEV',
    section: 'dev',
  },
];

/**
 * Filter item navigasi berdasarkan peran aktif pengguna (staf vs klien) dan environment.
 * Menegakkan aturan: staf hanya melihat menu konsol staf, klien hanya melihat menu portal klien.
 */
export function getNavigationItems(session: Session | null): NavItem[] {
  const isDev = import.meta.env.DEV;

  if (!session || session.status !== 'authenticated') {
    return isDev ? devNavItems : [];
  }

  // Jika staf: tampilkan HANYA menu staf
  if (session.user?.staff_role) {
    const items = [...staffNavigationConfig];
    if (isDev) {
      items.push(...devNavItems);
    }
    return items;
  }

  // Jika klien: saring berdasarkan izin
  const items = clientNavigationConfig.filter((item) => {
    if (item.permission) {
      const hasPerm =
        session.permissions.includes('*') ||
        session.permissions.includes(item.permission);
      if (!hasPerm) {
        return false;
      }
    }
    return true;
  });

  if (isDev) {
    items.push(...devNavItems);
  }

  return items;
}

