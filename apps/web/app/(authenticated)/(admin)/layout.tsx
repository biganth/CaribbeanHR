"use client";

import React from "react";
import {
  Users,
  Building2,
  Layers,
  MapPin,
  Briefcase,
  Clock,
  UserPlus,
  ClipboardCheck,
  FolderOpen,
  FileText,
  Settings,
  BarChart3,
  Bird,
  SlidersHorizontal,
  Network,
  Bell,
  Megaphone,
  BookOpen,
  PenTool,
  Shield,
} from "lucide-react";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { AppShell, type NavGroupConfig } from "@/components/layout/app-shell";
import type { NavGroup } from "@/components/layout/command-menu";

const hrMenuItems = [
  { href: "/dashboard", title: "Dashboard", icon: BarChart3 },
  { href: "/employees", title: "Employees", icon: Users },
  { href: "/org-chart", title: "Org Chart", icon: Network },
  { href: "/departments", title: "Departments", icon: Building2 },
  { href: "/divisions", title: "Divisions", icon: Layers },
  { href: "/locations", title: "Locations", icon: MapPin },
  { href: "/job-titles", title: "Job Titles", icon: Briefcase },
  { href: "/time-off", title: "Time Off", icon: Clock },
  { href: "/onboarding", title: "Onboarding", icon: UserPlus },
  { href: "/announcements", title: "Announcements", icon: Megaphone },
  { href: "/resources", title: "Resources", icon: BookOpen },
  { href: "/change-requests", title: "Change Requests", icon: ClipboardCheck },
  { href: "/documents", title: "Documents", icon: FolderOpen },
  { href: "/documents/signatures", title: "E-Signatures", icon: PenTool },
  { href: "/reports", title: "Reports", icon: FileText },
  { href: "/audit-log", title: "Audit Log", icon: Shield },
];

const settingsMenuItems = [
  { href: "/settings", title: "Settings", icon: Settings },
  { href: "/settings/custom-fields", title: "Custom Fields", icon: SlidersHorizontal },
  { href: "/settings/notifications", title: "Notifications", icon: Bell },
  { href: "/settings/document-categories", title: "Doc Categories", icon: FolderOpen },
];

const navGroups: NavGroupConfig[] = [
  {
    title: "HR Module",
    items: hrMenuItems,
    isActive: (pathname, href) => {
      if (href === "/dashboard") return pathname === href;
      if (href === "/documents")
        return pathname.startsWith("/documents") && !pathname.startsWith("/documents/signatures");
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
    title: "HR Module",
    items: hrMenuItems.map((item) => ({ title: item.title, url: item.href, icon: item.icon })),
  },
  {
    title: "Settings",
    items: settingsMenuItems.map((item) => ({ title: item.title, url: item.href, icon: item.icon })),
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      title="Poultry Pro"
      subtitle="Human Resources"
      icon={Bird}
      navGroups={navGroups}
      commandNavGroups={commandNavGroups}
      headerChildren={<NotificationBell />}
    >
      {children}
    </AppShell>
  );
}
