import * as React from "react";
import {
  CalendarRange,
  FolderArchive,
  LayoutDashboard,
  CreditCard,
  Server,
  Users,
  Settings,
} from "lucide-react";

export interface NavItem {
  id: string;
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: string;
  section?: "main" | "management";
}

export const clientNavigationConfig: NavItem[] = [
  {
    id: "dashboard",
    title: "Project",
    href: "/dashboard",
    icon: LayoutDashboard,
    section: "main",
  },
  {
    id: "schedule",
    title: "Timeline",
    href: "/schedule",
    icon: CalendarRange,
    section: "main",
  },
  {
    id: "assets",
    title: "Asset",
    href: "/assets",
    icon: FolderArchive,
    section: "main",
  },
  {
    id: "apps",
    title: "Deploy & Aplikasi",
    href: "/apps",
    icon: Server,
    section: "main",
  },
  {
    id: "billing",
    title: "Billing",
    href: "/billing",
    icon: CreditCard,
    permission: "billing:read",
    section: "management",
  },
  {
    id: "team",
    title: "Team",
    href: "/team",
    icon: Users,
    permission: "team:manage",
    section: "management",
  },
  {
    id: "account",
    title: "Pengaturan",
    href: "/account",
    icon: Settings,
    section: "management",
  },
];

export function getNavigationItems(): NavItem[] {
  return clientNavigationConfig;
}
