"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
import { useTheme } from "next-themes";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { Header } from "@/components/layout/header";
import { Search } from "@/components/layout/search";
import { SearchProvider } from "@/components/layout/search-provider";
import { CommandMenu, type NavGroup } from "@/components/layout/command-menu";
import { ThemeSwitch } from "@/components/theme-switch";
import { ProfileDropdown } from "@/components/layout/profile-dropdown";
import { NavUser } from "@/components/layout/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarInset,
  SidebarFooter,
  SidebarRail,
} from "@/components/ui/sidebar";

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

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { setTheme } = useTheme();

  return (
    <SearchProvider>
      <SidebarProvider>
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg" className="cursor-default hover:bg-transparent active:bg-transparent">
                  <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                    <Bird className="size-4" />
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">Poultry Pro</span>
                    <span className="truncate text-xs">Human Resources</span>
                  </div>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>HR Module</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {hrMenuItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={
                          item.href === "/dashboard"
                            ? pathname === item.href
                            : item.href === "/documents"
                              ? pathname.startsWith("/documents") &&
                                !pathname.startsWith("/documents/signatures")
                              : pathname.startsWith(item.href)
                        }
                      >
                        <Link href={item.href}>
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            <SidebarGroup>
              <SidebarGroupLabel>Settings</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {settingsMenuItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={pathname === item.href}
                      >
                        <Link href={item.href}>
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <NavUser />
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset className="flex flex-col min-w-0">
          <Header fixed>
            <Search />
            <div className="ml-auto flex items-center gap-2">
              <NotificationBell />
              <ThemeSwitch />
              <ProfileDropdown />
            </div>
          </Header>
          <main className="flex-1 p-4 md:p-6 lg:p-8 min-w-0 overflow-x-auto">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
      <CommandMenu navGroups={commandNavGroups} onThemeChange={setTheme} />
    </SearchProvider>
  );
}
