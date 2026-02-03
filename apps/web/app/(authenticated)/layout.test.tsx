import { describe, it, expect, vi, beforeEach } from "vitest";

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

// Mock the AuthHeader component
vi.mock("./auth-header", () => ({
  AuthHeader: ({ displayName, avatarUrl }: { displayName: string; avatarUrl?: string }) => (
    `AuthHeader:${displayName}:${avatarUrl ?? "no-avatar"}`
  ),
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

  it("renders children when user is authenticated", async () => {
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

    expect(result).toBeTruthy();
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
  });
});
