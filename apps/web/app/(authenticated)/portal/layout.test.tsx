import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

const { mockAppShell, mockSetTheme } = vi.hoisted(() => {
  const React = require("react");
  return {
    mockAppShell: vi.fn(({ children, headerChildren, ...props }: Record<string, unknown>) =>
      React.createElement("div", { "data-testid": "app-shell", ...props },
        React.createElement("div", { "data-testid": "header-children" }, headerChildren as React.ReactNode),
        children as React.ReactNode
      )
    ),
    mockSetTheme: vi.fn(),
  };
});

vi.mock("next/navigation", () => ({
  usePathname: () => "/portal",
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ setTheme: mockSetTheme, theme: "light" }),
}));

vi.mock("@/features/notifications/components/notification-bell", () => ({
  NotificationBell: vi.fn((props: Record<string, unknown>) =>
    React.createElement("div", { "data-testid": "notification-bell", ...props })),
}));

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: mockAppShell,
}));

vi.mock("@/components/layout/command-menu", () => ({
  CommandMenu: vi.fn(),
}));

import PortalLayout from "./layout";
import { NotificationBell } from "@/features/notifications/components/notification-bell";

describe("PortalLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function render() {
    const child = React.createElement("div", { key: "child" }, "Page Content");
    return PortalLayout({ children: child }) as React.ReactElement;
  }

  it("renders AppShell with correct title and subtitle", () => {
    const result = render();
    expect(result.type).toBe(mockAppShell);
    expect(result.props.title).toBe("Poultry Pro");
    expect(result.props.subtitle).toBe("Employee Portal");
  });

  it("passes Bird icon to AppShell", () => {
    const result = render();
    expect(result.props.icon).toBeDefined();
    expect(typeof result.props.icon === "function" || typeof result.props.icon === "object").toBe(true);
  });

  it("passes two nav groups: Portal and Settings", () => {
    const result = render();
    expect(result.props.navGroups).toHaveLength(2);
    expect(result.props.navGroups[0].title).toBe("Portal");
    expect(result.props.navGroups[1].title).toBe("Settings");
  });

  it("passes 7 portal menu items and 2 settings items", () => {
    const result = render();
    expect(result.props.navGroups[0].items).toHaveLength(7);
    expect(result.props.navGroups[1].items).toHaveLength(2);
  });

  it("passes two command nav groups", () => {
    const result = render();
    expect(result.props.commandNavGroups).toHaveLength(2);
    expect(result.props.commandNavGroups[0].title).toBe("Portal");
    expect(result.props.commandNavGroups[1].title).toBe("Settings");
  });

  it("passes correct command nav items", () => {
    const result = render();
    const portalItems = result.props.commandNavGroups[0].items;
    expect(portalItems[0]).toEqual(
      expect.objectContaining({ title: "Dashboard", url: "/portal" })
    );
    const settingsItems = result.props.commandNavGroups[1].items;
    expect(settingsItems[0]).toEqual(
      expect.objectContaining({ title: "Notifications", url: "/portal/settings/notifications" })
    );
  });

  it("passes NotificationBell with viewAllHref as headerChildren", () => {
    const result = render();
    const headerChildren = result.props.headerChildren;
    expect(React.isValidElement(headerChildren)).toBe(true);
    const bell = headerChildren as React.ReactElement;
    expect(bell.type).toBe(NotificationBell);
    expect(bell.props.viewAllHref).toBe("/portal/notifications");
  });

  it("renders children inside AppShell", () => {
    const result = render();
    const children = React.Children.toArray(result.props.children);
    const content = children[0] as React.ReactElement;
    expect(content.props.children).toBe("Page Content");
  });

  it("Portal isActive handles dashboard exact match", () => {
    const result = render();
    const portalGroup = result.props.navGroups[0];
    expect(portalGroup.isActive("/portal", "/portal")).toBe(true);
    expect(portalGroup.isActive("/portal/profile", "/portal")).toBe(false);
  });

  it("Portal isActive handles prefix match for sub-pages", () => {
    const result = render();
    const portalGroup = result.props.navGroups[0];
    expect(portalGroup.isActive("/portal/profile", "/portal/profile")).toBe(true);
    expect(portalGroup.isActive("/portal/profile/edit", "/portal/profile")).toBe(true);
  });

  it("Settings isActive uses exact match", () => {
    const result = render();
    const settingsGroup = result.props.navGroups[1];
    expect(settingsGroup.isActive("/portal/settings/notifications", "/portal/settings/notifications")).toBe(true);
    expect(settingsGroup.isActive("/portal/settings/notifications/foo", "/portal/settings/notifications")).toBe(false);
  });
});
