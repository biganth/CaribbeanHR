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

// Mock the UserProvider to capture props via React element inspection
vi.mock("@/components/user-provider", () => ({
  UserProvider: vi.fn(),
}));

import AuthenticatedLayout from "./layout";
import { UserProvider } from "@/components/user-provider";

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

  it("wraps children in UserProvider with correct props", async () => {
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

    // The result is a React element with UserProvider as the type
    const element = result as React.ReactElement;
    expect(element.type).toBe(UserProvider);
    expect(element.props).toEqual(
      expect.objectContaining({
        displayName: "Test User",
        avatarUrl: "https://example.com/avatar.jpg",
        email: "test@example.com",
        children: "dashboard content",
      })
    );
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

    const element = result as React.ReactElement;
    expect(element.type).toBe(UserProvider);
    expect(element.props).toEqual(
      expect.objectContaining({
        displayName: "test@example.com",
        email: "test@example.com",
      })
    );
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

    const element = result as React.ReactElement;
    expect(element.type).toBe(UserProvider);
    expect(element.props).toEqual(
      expect.objectContaining({
        displayName: "User",
        email: undefined,
      })
    );
  });

  it("passes avatarUrl from user_metadata.picture when avatar_url is absent", async () => {
    mockGetUser.mockResolvedValue({
      data: {
        user: {
          id: "123",
          email: "test@example.com",
          user_metadata: {
            full_name: "Test User",
            picture: "https://example.com/picture.jpg",
          },
        },
      },
    });

    const result = await AuthenticatedLayout({
      children: "content" as unknown as React.ReactNode,
    });

    const element = result as React.ReactElement;
    expect(element.props.avatarUrl).toBe("https://example.com/picture.jpg");
  });

  it("prefers user_metadata.name over email for display name", async () => {
    mockGetUser.mockResolvedValue({
      data: {
        user: {
          id: "123",
          email: "test@example.com",
          user_metadata: {
            name: "Display Name",
          },
        },
      },
    });

    const result = await AuthenticatedLayout({
      children: "content" as unknown as React.ReactNode,
    });

    const element = result as React.ReactElement;
    expect(element.props.displayName).toBe("Display Name");
  });
});
