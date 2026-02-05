import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

// Mock @poultry-pro/auth
const mockSignOut = vi.fn();
vi.mock("@poultry-pro/auth", () => ({
  createBrowserClient: () => ({
    auth: { signOut: mockSignOut },
  }),
}));

// Mock alert-dialog components
vi.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({
    children,
    open,
  }: {
    children: React.ReactNode;
    open: boolean;
    onOpenChange: (v: boolean) => void;
  }) =>
    open
      ? React.createElement("div", { "data-testid": "alert-dialog" }, children)
      : null,
  AlertDialogContent: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "alert-content" }, children),
  AlertDialogHeader: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "alert-header" }, children),
  AlertDialogTitle: ({ children }: { children: React.ReactNode }) =>
    React.createElement("h2", { "data-testid": "alert-title" }, children),
  AlertDialogDescription: ({ children }: { children: React.ReactNode }) =>
    React.createElement("p", { "data-testid": "alert-description" }, children),
  AlertDialogFooter: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "alert-footer" }, children),
  AlertDialogCancel: ({ children }: { children: React.ReactNode }) =>
    React.createElement("button", { "data-testid": "alert-cancel" }, children),
  AlertDialogAction: ({
    children,
    onClick,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
  }) =>
    React.createElement(
      "button",
      { "data-testid": "alert-action", onClick },
      children
    ),
}));

import { SignOutDialog } from "../sign-out-dialog";

describe("SignOutDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSignOut.mockResolvedValue({});
  });

  it("exports SignOutDialog as a named export", () => {
    expect(typeof SignOutDialog).toBe("function");
    expect(SignOutDialog.name).toBe("SignOutDialog");
  });

  it("passes open=false prop to AlertDialog when closed", () => {
    const result = SignOutDialog({
      open: false,
      onOpenChange: vi.fn(),
    }) as React.ReactElement;

    // The outermost element is the AlertDialog mock, with open=false
    expect(result.props.open).toBe(false);
  });

  it("renders dialog content when open is true", () => {
    const result = SignOutDialog({
      open: true,
      onOpenChange: vi.fn(),
    }) as React.ReactElement;

    expect(result).not.toBeNull();
    const treeStr = JSON.stringify(result);
    expect(treeStr).toContain("Sign out");
    expect(treeStr).toContain("Are you sure you want to sign out?");
    expect(treeStr).toContain("Cancel");
  });

  it("contains both title and confirmation description", () => {
    const result = SignOutDialog({
      open: true,
      onOpenChange: vi.fn(),
    }) as React.ReactElement;

    const treeStr = JSON.stringify(result);
    // Title text
    expect(treeStr).toContain("Sign out");
    // Description text
    expect(treeStr).toContain("Are you sure you want to sign out?");
  });

  it("contains Cancel and Sign out action buttons", () => {
    const result = SignOutDialog({
      open: true,
      onOpenChange: vi.fn(),
    }) as React.ReactElement;

    const treeStr = JSON.stringify(result);
    expect(treeStr).toContain("Cancel");
    // There should be two "Sign out" strings: title and action button
    const signOutMatches = treeStr.match(/Sign out/g);
    expect(signOutMatches?.length).toBeGreaterThanOrEqual(2);
  });
});
