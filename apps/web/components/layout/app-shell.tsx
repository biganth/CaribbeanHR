"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { AppTitle } from "@/components/layout/app-title";
import { Header } from "@/components/layout/header";
import { Main } from "@/components/layout/main";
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

export interface NavMenuItem {
  href: string;
  title: string;
  icon: LucideIcon;
}

export interface NavGroupConfig {
  title: string;
  items: NavMenuItem[];
  isActive?: (pathname: string, href: string) => boolean;
}

interface AppShellProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  navGroups: NavGroupConfig[];
  commandNavGroups: NavGroup[];
  headerChildren?: React.ReactNode;
  children: React.ReactNode;
}

function defaultIsActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(href + "/");
}

export function AppShell({
  title,
  subtitle,
  icon,
  navGroups,
  commandNavGroups,
  headerChildren,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const { setTheme } = useTheme();

  return (
    <SearchProvider>
      <SidebarProvider>
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <AppTitle title={title} subtitle={subtitle} icon={icon} />
          </SidebarHeader>
          <SidebarContent>
            {navGroups.map((group) => (
              <SidebarGroup key={group.title}>
                <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {group.items.map((item) => {
                      const isActive = group.isActive
                        ? group.isActive(pathname, item.href)
                        : defaultIsActive(pathname, item.href);
                      return (
                        <SidebarMenuItem key={item.href}>
                          <SidebarMenuButton asChild isActive={isActive}>
                            <Link href={item.href}>
                              <item.icon className="h-4 w-4" />
                              <span>{item.title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </SidebarContent>
          <SidebarFooter>
            <NavUser />
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset
          className={cn(
            "@container/content flex flex-col min-w-0",
            "has-data-[layout=fixed]:h-svh",
            "peer-data-[variant=inset]:has-data-[layout=fixed]:h-[calc(100svh-(var(--spacing)*4))]"
          )}
        >
          <Header fixed>
            <div className="ml-auto flex items-center gap-2">
              <Search />
              {headerChildren}
              <ThemeSwitch />
              <ProfileDropdown />
            </div>
          </Header>
          <Main>{children}</Main>
        </SidebarInset>
      </SidebarProvider>
      <CommandMenu navGroups={commandNavGroups} onThemeChange={setTheme} />
    </SearchProvider>
  );
}
