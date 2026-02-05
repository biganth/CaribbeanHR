import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

// Mock useState to return a controlled value
let mockShowSignOut = false;
const mockSetShowSignOut = vi.fn();
vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    default: actual,
    useState: (initial: unknown) => {
      // Only mock the boolean state (showSignOut)
      if (initial === false) return [mockShowSignOut, mockSetShowSignOut];
      return actual.useState(initial);
    },
  };
});

// Mock useUser
const mockUseUser = vi.fn();
vi.mock("@/components/user-provider", () => ({
  useUser: () => mockUseUser(),
}));

// Mock useSidebar
const mockUseSidebar = vi.fn();
vi.mock("@/components/ui/sidebar", () => ({
  SidebarMenu: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "sidebar-menu" }, children),
  SidebarMenuButton: ({
    children,
    size,
    className,
  }: {
    children: React.ReactNode;
    size?: string;
    className?: string;
  }) =>
    React.createElement(
      "button",
      { "data-testid": "sidebar-menu-button", "data-size": size, className },
      children
    ),
  SidebarMenuItem: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "sidebar-menu-item" }, children),
  useSidebar: () => mockUseSidebar(),
}));

// Mock lucide-react icons
vi.mock("lucide-react", () => ({
  ChevronsUpDown: () => React.createElement("span", null, "ChevronsUpDownIcon"),
  LogOut: () => React.createElement("span", null, "LogOutIcon"),
  Settings: () => React.createElement("span", null, "SettingsIcon"),
  Bell: () => React.createElement("span", null, "BellIcon"),
}));

// Mock avatar
vi.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "avatar" }, children),
  AvatarImage: ({ src, alt }: { src?: string; alt: string }) =>
    React.createElement("img", { src, alt }),
  AvatarFallback: ({ children }: { children: React.ReactNode }) =>
    React.createElement("span", { "data-testid": "avatar-fallback" }, children),
}));

// Mock dropdown menu components
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "dropdown-menu" }, children),
  DropdownMenuContent: ({
    children,
    side,
  }: {
    children: React.ReactNode;
    side?: string;
    align?: string;
    className?: string;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "dropdown-content", "data-side": side },
      children
    ),
  DropdownMenuGroup: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "dropdown-group" }, children),
  DropdownMenuItem: ({
    children,
    onClick,
    className,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    className?: string;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "dropdown-item", onClick, className },
      children
    ),
  DropdownMenuLabel: ({
    children,
  }: {
    children: React.ReactNode;
    className?: string;
  }) =>
    React.createElement("div", { "data-testid": "dropdown-label" }, children),
  DropdownMenuSeparator: () =>
    React.createElement("hr", { "data-testid": "dropdown-separator" }),
  DropdownMenuTrigger: ({
    children,
  }: {
    children: React.ReactNode;
    asChild?: boolean;
  }) =>
    React.createElement("div", { "data-testid": "dropdown-trigger" }, children),
}));

// Mock SignOutDialog
const mockSignOutDialogCalls: Array<{ open: boolean }> = [];
vi.mock("../sign-out-dialog", () => ({
  SignOutDialog: (props: { open: boolean; onOpenChange: (v: boolean) => void }) => {
    mockSignOutDialogCalls.push({ open: props.open });
    return props.open
      ? React.createElement("div", { "data-testid": "sign-out-dialog" }, "Sign Out Dialog")
      : null;
  },
}));

import { NavUser } from "../nav-user";

describe("NavUser", () => {
  beforeEach(() => {
    mockShowSignOut = false;
    mockSetShowSignOut.mockClear();
    mockSignOutDialogCalls.length = 0;
    mockUseSidebar.mockReturnValue({ isMobile: false });
  });

  it("exports NavUser as a named export", () => {
    expect(typeof NavUser).toBe("function");
    expect(NavUser.name).toBe("NavUser");
  });

  it("renders as a valid React element", () => {
    mockUseUser.mockReturnValue({
      displayName: "Jane Doe",
      avatarUrl: "https://example.com/avatar.jpg",
      email: "jane@example.com",
    });

    const element = React.createElement(NavUser);
    expect(React.isValidElement(element)).toBe(true);
  });

  it("computes initials from two-word display name", () => {
    mockUseUser.mockReturnValue({
      displayName: "Jane Doe",
      email: "jane@example.com",
    });

    const tree = NavUser({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain("JD");
  });

  it("computes single-letter initial for single-word name", () => {
    mockUseUser.mockReturnValue({
      displayName: "Admin",
      email: "admin@example.com",
    });

    const tree = NavUser({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain('"A"');
  });

  it("displays user name and email", () => {
    mockUseUser.mockReturnValue({
      displayName: "Jane Doe",
      email: "jane@example.com",
    });

    const tree = NavUser({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain("Jane Doe");
    expect(treeStr).toContain("jane@example.com");
  });

  it("includes Account and Notifications menu items", () => {
    mockUseUser.mockReturnValue({
      displayName: "Test User",
      email: "test@example.com",
    });

    const tree = NavUser({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain("Account");
    expect(treeStr).toContain("Notifications");
  });

  it("includes sign out menu item with destructive styling", () => {
    mockUseUser.mockReturnValue({
      displayName: "Test User",
      email: "test@example.com",
    });

    const tree = NavUser({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain("Sign out");
    expect(treeStr).toContain("text-destructive");
  });

  it("uses SidebarMenuButton with size lg", () => {
    mockUseUser.mockReturnValue({
      displayName: "Test User",
      email: "test@example.com",
    });

    const tree = NavUser({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain('"lg"');
  });

  it("includes ChevronsUpDown icon", () => {
    mockUseUser.mockReturnValue({
      displayName: "Test User",
      email: "test@example.com",
    });

    const tree = NavUser({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    // Mocked icons don't serialize their type name, but we can verify the icon's className
    expect(treeStr).toContain("ml-auto size-4");
  });

  it("sets dropdown side to 'top' on desktop", () => {
    mockUseSidebar.mockReturnValue({ isMobile: false });
    mockUseUser.mockReturnValue({
      displayName: "Test User",
      email: "test@example.com",
    });

    const tree = NavUser({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain('"top"');
  });

  it("sets dropdown side to 'bottom' on mobile", () => {
    mockUseSidebar.mockReturnValue({ isMobile: true });
    mockUseUser.mockReturnValue({
      displayName: "Test User",
      email: "test@example.com",
    });

    const tree = NavUser({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain('"bottom"');
  });

  it("includes SignOutDialog in the render tree", () => {
    mockUseUser.mockReturnValue({
      displayName: "Test User",
      email: "test@example.com",
    });

    const tree = NavUser({}) as React.ReactElement;
    // The tree is a Fragment with [SidebarMenu, SignOutDialog]
    const children = tree.props.children as React.ReactElement[];
    const signOutElement = children[1];
    expect(signOutElement.props.open).toBe(false);
    expect(typeof signOutElement.props.onOpenChange).toBe("function");
  });
});
