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

// Mock next/link
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
  }: {
    href: string;
    children: React.ReactNode;
  }) => React.createElement("a", { href }, children),
}));

// Mock lucide-react icons
vi.mock("lucide-react", () => ({
  LogOut: () => React.createElement("span", null, "LogOutIcon"),
  Settings: () => React.createElement("span", null, "SettingsIcon"),
  User: () => React.createElement("span", null, "UserIcon"),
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

// Mock button
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: {
    children: React.ReactNode;
    [key: string]: unknown;
  }) => React.createElement("button", props, children),
}));

// Mock dropdown menu components
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "dropdown-menu" }, children),
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "dropdown-content" }, children),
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
    asChild?: boolean;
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

import { ProfileDropdown } from "../profile-dropdown";

describe("ProfileDropdown", () => {
  beforeEach(() => {
    mockShowSignOut = false;
    mockSetShowSignOut.mockClear();
    mockSignOutDialogCalls.length = 0;
  });

  it("exports ProfileDropdown as a named export", () => {
    expect(typeof ProfileDropdown).toBe("function");
    expect(ProfileDropdown.name).toBe("ProfileDropdown");
  });

  it("renders as a valid React element", () => {
    mockUseUser.mockReturnValue({
      displayName: "Jane Doe",
      avatarUrl: "https://example.com/avatar.jpg",
      email: "jane@example.com",
    });

    const element = React.createElement(ProfileDropdown);
    expect(React.isValidElement(element)).toBe(true);
  });

  it("computes initials from two-word display name", () => {
    mockUseUser.mockReturnValue({
      displayName: "Jane Doe",
      email: "jane@example.com",
    });

    const tree = ProfileDropdown({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain("JD");
  });

  it("computes single-letter initial for single-word name", () => {
    mockUseUser.mockReturnValue({
      displayName: "Admin",
      email: "admin@example.com",
    });

    const tree = ProfileDropdown({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    // "A" will be the fallback initial
    expect(treeStr).toContain('"A"');
  });

  it("includes Profile and Settings links", () => {
    mockUseUser.mockReturnValue({
      displayName: "Test User",
      email: "test@example.com",
    });

    const tree = ProfileDropdown({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain("/portal/profile");
    expect(treeStr).toContain("/settings");
    expect(treeStr).toContain("Profile");
    expect(treeStr).toContain("Settings");
  });

  it("includes sign out menu item with destructive styling", () => {
    mockUseUser.mockReturnValue({
      displayName: "Test User",
      email: "test@example.com",
    });

    const tree = ProfileDropdown({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain("Sign out");
    expect(treeStr).toContain("text-destructive");
  });

  it("displays user name and email in dropdown label", () => {
    mockUseUser.mockReturnValue({
      displayName: "Jane Doe",
      email: "jane@example.com",
    });

    const tree = ProfileDropdown({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain("Jane Doe");
    expect(treeStr).toContain("jane@example.com");
  });

  it("includes SignOutDialog in the render tree", () => {
    mockUseUser.mockReturnValue({
      displayName: "Test User",
      email: "test@example.com",
    });

    const tree = ProfileDropdown({}) as React.ReactElement;
    // The tree is a Fragment with [DropdownMenu, SignOutDialog]
    const children = tree.props.children as React.ReactElement[];
    const signOutElement = children[1];
    // The SignOutDialog mock is the type, and open should be false initially
    expect(signOutElement.props.open).toBe(false);
    expect(typeof signOutElement.props.onOpenChange).toBe("function");
  });
});
