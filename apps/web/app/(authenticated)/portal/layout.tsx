"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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

export default function PortalLayout({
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
                    <span className="truncate text-xs">Employee Portal</span>
                  </div>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Portal</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {portalMenuItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={
                          item.href === "/portal"
                            ? pathname === item.href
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
              <NotificationBell viewAllHref="/portal/notifications" />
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
