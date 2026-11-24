import * as React from 'react';
import {
  LayoutDashboard,
  ListTodo,
  Rocket,
  CreditCard,
  Users,
  Palette,
  ShieldCheck,
  FolderGit2,
  User as UserIcon,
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

export const navigationConfig: NavItem[] = [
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
  {
    id: 'staff-console',
    title: 'Konsol Staf',
    href: '/staff/orgs',
    icon: ShieldCheck,
    roles: ['staff_admin', 'staff_engineer'],
    section: 'management',
  },
  // Galeri Dev UI: hanya muncul pada lingkungan pengembangan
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
 * Filter item navigasi berdasarkan sesi aktif pengguna dan environment.
 */
export function getNavigationItems(session: Session | null): NavItem[] {
  const isDev = import.meta.env.DEV;

  return navigationConfig.filter((item) => {
    // Saring item dev jika bukan mode pengembangan
    if (item.section === 'dev' && !isDev) {
      return false;
    }

    if (!session || session.status !== 'authenticated') {
      return item.section === 'dev' && isDev;
    }

    // Periksa peran jika dispesifikasikan
    if (item.roles && item.roles.length > 0) {
      const isOwner =
        session.permissions.includes('*') ||
        session.permissions.includes('team:manage') ||
        session.permissions.includes('org:update');
      const userRole =
        session.user?.staff_role || (isOwner ? 'client_owner' : 'client_member');
      if (!item.roles.includes(userRole)) {
        return false;
      }
    }

    // Periksa izin jika dispesifikasikan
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
}
