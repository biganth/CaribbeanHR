import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

// Mock next/headers cookies
const mockCookieStore = {
  get: vi.fn(),
  set: vi.fn(),
};

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => Promise.resolve(mockCookieStore)),
}));

// Mock next/navigation redirect
const mockRedirect = vi.fn();
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    mockRedirect(url);
    throw new Error("NEXT_REDIRECT");
  },
}));

// Mock the auth package
const mockGetUser = vi.fn();
vi.mock("@poultry-pro/auth", () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      getUser: mockGetUser,
    },
  })),
}));

// Mock UserProvider as passthrough
vi.mock("@/components/user-provider", () => ({
  UserProvider: ({ children }: { children: React.ReactNode }) => children,
}));

import AuthenticatedLayout from "./layout";

describe("AuthenticatedLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects to /login when there is no session", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    await expect(
      AuthenticatedLayout({ children: "child content" as unknown as React.ReactNode })
    ).rejects.toThrow("NEXT_REDIRECT");

    expect(mockRedirect).toHaveBeenCalledWith("/login");
  });

  it("renders children wrapped in UserProvider when user is authenticated", async () => {
    mockGetUser.mockResolvedValue({
      data: {
        user: {
          id: "123",
          email: "test@example.com",
          user_metadata: {
            full_name: "Test User",
            avatar_url: "https://example.com/avatar.jpg",
          },
        },
      },
    });

    const result = await AuthenticatedLayout({
      children: "dashboard content" as unknown as React.ReactNode,
    });

    // Check that result is a React element with expected UserProvider props
    expect(result).toBeTruthy();
    expect(React.isValidElement(result)).toBe(true);
    if (React.isValidElement(result)) {
      expect(result.props).toMatchObject({
        displayName: "Test User",
        avatarUrl: "https://example.com/avatar.jpg",
        email: "test@example.com",
        children: "dashboard content",
      });
    }
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it("uses email as display name when full_name is not available", async () => {
    mockGetUser.mockResolvedValue({
      data: {
        user: {
          id: "123",
          email: "test@example.com",
          user_metadata: {},
        },
      },
    });

    const result = await AuthenticatedLayout({
      children: "content" as unknown as React.ReactNode,
    });

    expect(result).toBeTruthy();
    if (React.isValidElement(result)) {
      expect(result.props).toMatchObject({
        displayName: "test@example.com",
        email: "test@example.com",
      });
    }
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it("falls back to 'User' when no name or email is available", async () => {
    mockGetUser.mockResolvedValue({
      data: {
        user: {
          id: "123",
          email: null,
          user_metadata: {},
        },
      },
    });

    const result = await AuthenticatedLayout({
      children: "content" as unknown as React.ReactNode,
    });

    expect(result).toBeTruthy();
    if (React.isValidElement(result)) {
      expect(result.props.displayName).toBe("User");
      expect(result.props.email).toBeUndefined();
    }
  });
});
