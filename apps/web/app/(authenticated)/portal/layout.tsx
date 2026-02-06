"use client";

import React from "react";
import {
  Home,
  Bell,
  User,
  Users,
  Megaphone,
  BookOpen,
  FileText,
  Shield,
  Bird,
} from "lucide-react";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { AppShell, type NavGroupConfig } from "@/components/layout/app-shell";
import type { NavGroup } from "@/components/layout/command-menu";

const portalMenuItems = [
  { href: "/portal", title: "Dashboard", icon: Home },
  { href: "/portal/profile", title: "My Profile", icon: User },
  { href: "/portal/notifications", title: "Notifications", icon: Bell },
  { href: "/portal/directory", title: "Directory", icon: Users },
  { href: "/portal/documents", title: "Documents", icon: FileText },
  { href: "/portal/announcements", title: "Announcements", icon: Megaphone },
  { href: "/portal/resources", title: "Resources", icon: BookOpen },
];

const settingsMenuItems = [
  { href: "/portal/settings/notifications", title: "Notifications", icon: Bell },
  { href: "/portal/settings/privacy", title: "Privacy", icon: Shield },
];

const navGroups: NavGroupConfig[] = [
  {
    title: "Portal",
    items: portalMenuItems,
    isActive: (pathname, href) => {
      if (href === "/portal") return pathname === href;
      return pathname === href || pathname.startsWith(href + "/");
    },
  },
  {
    title: "Settings",
    items: settingsMenuItems,
    isActive: (pathname, href) => pathname === href,
  },
];

const commandNavGroups: NavGroup[] = [
  {
    title: "Portal",
    items: portalMenuItems.map((item) => ({ title: item.title, url: item.href, icon: item.icon })),
  },
  {
    title: "Settings",
    items: settingsMenuItems.map((item) => ({ title: item.title, url: item.href, icon: item.icon })),
  },
];

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      title="Poultry Pro"
      subtitle="Employee Portal"
      icon={Bird}
      navGroups={navGroups}
      commandNavGroups={commandNavGroups}
      headerChildren={<NotificationBell viewAllHref="/portal/notifications" />}
    >
      {children}
    </AppShell>
  );
}
