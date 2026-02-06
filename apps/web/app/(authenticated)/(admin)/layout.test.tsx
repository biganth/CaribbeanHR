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
  usePathname: () => "/dashboard",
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

import AdminLayout from "./layout";
import { NotificationBell } from "@/features/notifications/components/notification-bell";

describe("AdminLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function render() {
    const child = React.createElement("div", { key: "child" }, "Page Content");
    return AdminLayout({ children: child }) as React.ReactElement;
  }

  it("renders AppShell with correct title and subtitle", () => {
    const result = render();
    // The returned element's type is the mock, props contain what we passed
    expect(result.type).toBe(mockAppShell);
    expect(result.props.title).toBe("Poultry Pro");
    expect(result.props.subtitle).toBe("Human Resources");
  });

  it("passes Bird icon to AppShell", () => {
    const result = render();
    expect(result.props.icon).toBeDefined();
    // Lucide icons are forwardRef objects with a render function
    expect(typeof result.props.icon === "function" || typeof result.props.icon === "object").toBe(true);
  });

  it("passes two nav groups: HR Module and Settings", () => {
    const result = render();
    expect(result.props.navGroups).toHaveLength(2);
    expect(result.props.navGroups[0].title).toBe("HR Module");
    expect(result.props.navGroups[1].title).toBe("Settings");
  });

  it("passes 16 HR menu items and 4 settings items", () => {
    const result = render();
    expect(result.props.navGroups[0].items).toHaveLength(16);
    expect(result.props.navGroups[1].items).toHaveLength(4);
  });

  it("passes two command nav groups", () => {
    const result = render();
    expect(result.props.commandNavGroups).toHaveLength(2);
    expect(result.props.commandNavGroups[0].title).toBe("HR Module");
    expect(result.props.commandNavGroups[1].title).toBe("Settings");
  });

  it("passes correct command nav items", () => {
    const result = render();
    const hrItems = result.props.commandNavGroups[0].items;
    expect(hrItems[0]).toEqual(
      expect.objectContaining({ title: "Dashboard", url: "/dashboard" })
    );
    const settingsItems = result.props.commandNavGroups[1].items;
    expect(settingsItems[0]).toEqual(
      expect.objectContaining({ title: "Settings", url: "/settings" })
    );
  });

  it("passes NotificationBell as headerChildren", () => {
    const result = render();
    const headerChildren = result.props.headerChildren;
    expect(React.isValidElement(headerChildren)).toBe(true);
    expect((headerChildren as React.ReactElement).type).toBe(NotificationBell);
  });

  it("renders children inside AppShell", () => {
    const result = render();
    const children = React.Children.toArray(result.props.children);
    const content = children[0] as React.ReactElement;
    expect(content.props.children).toBe("Page Content");
  });

  it("HR Module isActive handles dashboard exact match", () => {
    const result = render();
    const hrGroup = result.props.navGroups[0];
    expect(hrGroup.isActive("/dashboard", "/dashboard")).toBe(true);
    expect(hrGroup.isActive("/dashboard/foo", "/dashboard")).toBe(false);
  });

  it("HR Module isActive handles documents vs signatures", () => {
    const result = render();
    const hrGroup = result.props.navGroups[0];
    expect(hrGroup.isActive("/documents", "/documents")).toBe(true);
    expect(hrGroup.isActive("/documents/123", "/documents")).toBe(true);
    expect(hrGroup.isActive("/documents/signatures", "/documents")).toBe(false);
  });

  it("Settings isActive uses exact match", () => {
    const result = render();
    const settingsGroup = result.props.navGroups[1];
    expect(settingsGroup.isActive("/settings", "/settings")).toBe(true);
    expect(settingsGroup.isActive("/settings/foo", "/settings")).toBe(false);
  });
});
