"use client";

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

export default function AdminLayout({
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
                Human Resources
              </span>
            </div>
          </div>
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
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/settings"}
              >
                <Link href="/settings">
                  <Settings className="h-4 w-4" />
                  <span>Settings</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/settings/custom-fields"}
              >
                <Link href="/settings/custom-fields">
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>Custom Fields</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/settings/notifications"}
              >
                <Link href="/settings/notifications">
                  <Bell className="h-4 w-4" />
                  <span>Notifications</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === "/settings/document-categories"}
              >
                <Link href="/settings/document-categories">
                  <FolderOpen className="h-4 w-4" />
                  <span>Doc Categories</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="flex flex-col min-w-0">
        <header className="flex h-12 shrink-0 items-center justify-between border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <NotificationBell />
        </header>
        <main className="flex-1 p-4 md:p-6 lg:p-8 min-w-0 overflow-x-auto">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
