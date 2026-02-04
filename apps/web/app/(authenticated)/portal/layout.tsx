"use client";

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

import { NotificationBell } from "@/features/notifications/components/notification-bell";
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
  SidebarTrigger,
  SidebarFooter,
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

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2 px-4 py-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Bird className="h-4 w-4" />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-semibold">Poultry Pro</span>
              <span className="truncate text-xs text-muted-foreground">
                Employee Portal
              </span>
            </div>
          </div>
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
        </SidebarContent>
        <SidebarFooter>
          <SidebarGroup>
            <SidebarGroupLabel>Settings</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === "/portal/settings/notifications"}
                  >
                    <Link href="/portal/settings/notifications">
                      <Bell className="h-4 w-4" />
                      <span>Notifications</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === "/portal/settings/privacy"}
                  >
                    <Link href="/portal/settings/privacy">
                      <Shield className="h-4 w-4" />
                      <span>Privacy</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="flex flex-col min-w-0">
        <header className="flex h-12 shrink-0 items-center justify-between border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <NotificationBell viewAllHref="/portal/notifications" />
        </header>
        <main className="flex-1 p-4 md:p-6 lg:p-8 min-w-0 overflow-x-auto">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
