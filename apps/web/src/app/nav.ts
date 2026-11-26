import * as React from "react";
import {
  LayoutDashboard,
  MessageSquare,
  CreditCard,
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
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    section: "main",
  },
  {
    id: "workspace",
    title: "Workspace",
    href: "/workspace",
    icon: MessageSquare,
    section: "main",
  },
  {
    id: "billing",
    title: "Billing",
    href: "/billing",
    icon: CreditCard,
    permission: "billing:read",
    section: "main",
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
