import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

// All vi.mock factories must use inline functions (no referencing const above)
vi.mock("next/link", () => ({
  default: (props: Record<string, unknown>) =>
    React.createElement("a", { href: props.href, ...props }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/portal",
}));

vi.mock("@/features/notifications/components/notification-bell", () => ({
  NotificationBell: vi.fn((props: Record<string, unknown>) =>
    React.createElement("div", { "data-testid": "notification-bell", ...props })),
}));

vi.mock("@/components/layout/header", () => ({
  Header: vi.fn(({ children, ...props }: Record<string, unknown>) =>
    React.createElement("header", { "data-testid": "header", ...props }, children as React.ReactNode)),
}));

vi.mock("@/components/layout/search", () => ({
  Search: vi.fn(() => React.createElement("div", { "data-testid": "search" })),
}));

vi.mock("@/components/layout/search-provider", () => ({
  SearchProvider: vi.fn(({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "search-provider" }, children)),
}));

vi.mock("@/components/layout/command-menu", () => ({
  CommandMenu: vi.fn((props: Record<string, unknown>) =>
    React.createElement("div", { "data-testid": "command-menu", ...props })),
}));

const mockSetTheme = vi.fn();
vi.mock("next-themes", () => ({
  useTheme: () => ({ setTheme: mockSetTheme, theme: "light" }),
}));

vi.mock("@/components/theme-switch", () => ({
  ThemeSwitch: vi.fn(() => React.createElement("div", { "data-testid": "theme-switch" })),
}));

vi.mock("@/components/layout/profile-dropdown", () => ({
  ProfileDropdown: vi.fn(() => React.createElement("div", { "data-testid": "profile-dropdown" })),
}));

vi.mock("@/components/layout/nav-user", () => ({
  NavUser: vi.fn(() => React.createElement("div", { "data-testid": "nav-user" })),
}));

vi.mock("@/components/ui/sidebar", () => ({
  Sidebar: vi.fn(({ children }: { children: React.ReactNode }) =>
    React.createElement("nav", { "data-testid": "sidebar" }, children)),
  SidebarContent: vi.fn(({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "sidebar-content" }, children)),
  SidebarGroup: vi.fn(({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "sidebar-group" }, children)),
  SidebarGroupContent: vi.fn(({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "sidebar-group-content" }, children)),
  SidebarGroupLabel: vi.fn(({ children }: { children: React.ReactNode }) =>
    React.createElement("span", { "data-testid": "sidebar-group-label" }, children)),
  SidebarHeader: vi.fn(({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "sidebar-header" }, children)),
  SidebarMenu: vi.fn(({ children }: { children: React.ReactNode }) =>
    React.createElement("ul", { "data-testid": "sidebar-menu" }, children)),
  SidebarMenuButton: vi.fn(({ children, ...props }: Record<string, unknown>) =>
    React.createElement("button", props, children as React.ReactNode)),
  SidebarMenuItem: vi.fn(({ children }: { children: React.ReactNode }) =>
    React.createElement("li", { "data-testid": "sidebar-menu-item" }, children)),
  SidebarProvider: vi.fn(({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "sidebar-provider" }, children)),
  SidebarInset: vi.fn(({ children, ...props }: Record<string, unknown>) =>
    React.createElement("div", { "data-testid": "sidebar-inset", ...props }, children as React.ReactNode)),
  SidebarFooter: vi.fn(({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "sidebar-footer" }, children)),
  SidebarRail: vi.fn(() => React.createElement("div", { "data-testid": "sidebar-rail" })),
}));

import PortalLayout from "./layout";
import { CommandMenu } from "@/components/layout/command-menu";
import { SearchProvider } from "@/components/layout/search-provider";
import { Header } from "@/components/layout/header";
import { Search } from "@/components/layout/search";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { ThemeSwitch } from "@/components/theme-switch";
import { ProfileDropdown } from "@/components/layout/profile-dropdown";
import { NavUser } from "@/components/layout/nav-user";
import {
  SidebarProvider,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenuItem,
  SidebarFooter,
  SidebarRail,
  SidebarInset,
} from "@/components/ui/sidebar";

// Helper to find elements by type in a React element tree
function findByType(element: React.ReactElement, type: Function): React.ReactElement | null {
  if (element.type === type) return element;
  const children = React.Children.toArray(element.props.children);
  for (const child of children) {
    if (React.isValidElement(child)) {
      const found = findByType(child, type);
      if (found) return found;
    }
  }
  return null;
}

function findAllByType(element: React.ReactElement, type: Function): React.ReactElement[] {
  const results: React.ReactElement[] = [];
  if (element.type === type) results.push(element);
  const children = React.Children.toArray(element.props.children);
  for (const child of children) {
    if (React.isValidElement(child)) {
      results.push(...findAllByType(child, type));
    }
  }
  return results;
}

describe("PortalLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function render() {
    const child = React.createElement("div", { key: "child" }, "Page Content");
    return PortalLayout({ children: child }) as React.ReactElement;
  }

  it("wraps everything in SearchProvider", () => {
    const result = render();
    expect(result.type).toBe(SearchProvider);
  });

  it("renders SidebarProvider inside SearchProvider", () => {
    const result = render();
    const sidebarProvider = findByType(result, SidebarProvider);
    expect(sidebarProvider).not.toBeNull();
  });

  it("renders Header with Search, NotificationBell, ThemeSwitch, and ProfileDropdown", () => {
    const result = render();
    const header = findByType(result, Header);
    expect(header).not.toBeNull();
    expect(header!.props.fixed).toBe(true);

    // Header children: Search + div with NotificationBell, ThemeSwitch, ProfileDropdown
    const headerChildren = React.Children.toArray(header!.props.children);
    expect(headerChildren).toHaveLength(2);

    // First child is Search
    const search = headerChildren[0] as React.ReactElement;
    expect(search.type).toBe(Search);

    // Second child is the toolbar div
    const toolbar = headerChildren[1] as React.ReactElement;
    const toolbarChildren = React.Children.toArray(toolbar.props.children);
    expect(toolbarChildren).toHaveLength(3);
    expect((toolbarChildren[0] as React.ReactElement).type).toBe(NotificationBell);
    expect((toolbarChildren[1] as React.ReactElement).type).toBe(ThemeSwitch);
    expect((toolbarChildren[2] as React.ReactElement).type).toBe(ProfileDropdown);
  });

  it("passes viewAllHref to NotificationBell", () => {
    const result = render();
    const header = findByType(result, Header);
    const headerChildren = React.Children.toArray(header!.props.children);
    const toolbar = headerChildren[1] as React.ReactElement;
    const toolbarChildren = React.Children.toArray(toolbar.props.children);
    const notificationBell = toolbarChildren[0] as React.ReactElement;
    expect(notificationBell.props.viewAllHref).toBe("/portal/notifications");
  });

  it("renders NavUser in SidebarFooter", () => {
    const result = render();
    const footer = findByType(result, SidebarFooter);
    expect(footer).not.toBeNull();

    const navUser = findByType(footer!, NavUser);
    expect(navUser).not.toBeNull();
  });

  it("renders SidebarRail", () => {
    const result = render();
    const rail = findByType(result, SidebarRail);
    expect(rail).not.toBeNull();
  });

  it("renders two sidebar groups: Portal and Settings", () => {
    const result = render();
    const groups = findAllByType(result, SidebarGroup);
    expect(groups.length).toBe(2);

    const labels = findAllByType(result, SidebarGroupLabel);
    const labelTexts = labels.map((l) => {
      const children = React.Children.toArray(l.props.children);
      return children[0];
    });
    expect(labelTexts).toContain("Portal");
    expect(labelTexts).toContain("Settings");
  });

  it("renders 2 settings menu items in the Settings group", () => {
    const result = render();
    const groups = findAllByType(result, SidebarGroup);
    const settingsGroup = groups[1];

    const menuItems = findAllByType(settingsGroup, SidebarMenuItem);
    expect(menuItems.length).toBe(2);
  });

  it("renders 7 portal menu items", () => {
    const result = render();
    const groups = findAllByType(result, SidebarGroup);
    const portalGroup = groups[0];
    const menuItems = findAllByType(portalGroup, SidebarMenuItem);
    expect(menuItems.length).toBe(7);
  });

  it("renders children in main content area", () => {
    const result = render();
    const inset = findByType(result, SidebarInset);
    expect(inset).not.toBeNull();

    const children = React.Children.toArray(inset!.props.children);
    const main = children[1] as React.ReactElement;
    expect(main.type).toBe("main");

    const mainChildren = React.Children.toArray(main.props.children);
    const childDiv = mainChildren[0] as React.ReactElement;
    expect(childDiv.props.children).toBe("Page Content");
  });

  it("renders CommandMenu with nav groups and theme change handler", () => {
    const result = render();
    const commandMenu = findByType(result, CommandMenu);
    expect(commandMenu).not.toBeNull();
    expect(commandMenu!.props.navGroups).toHaveLength(2);
    expect(commandMenu!.props.navGroups[0].title).toBe("Portal");
    expect(commandMenu!.props.navGroups[1].title).toBe("Settings");
    expect(commandMenu!.props.onThemeChange).toBe(mockSetTheme);
  });

  it("passes correct nav items to CommandMenu", () => {
    const result = render();
    const commandMenu = findByType(result, CommandMenu);
    const portalItems = commandMenu!.props.navGroups[0].items;
    expect(portalItems[0]).toEqual(
      expect.objectContaining({ title: "Dashboard", url: "/portal" })
    );
    const settingsItems = commandMenu!.props.navGroups[1].items;
    expect(settingsItems[0]).toEqual(
      expect.objectContaining({ title: "Notifications", url: "/portal/settings/notifications" })
    );
  });
});
