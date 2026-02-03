import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock next/headers cookies
const mockCookieStore = {
  get: vi.fn(),
  set: vi.fn(),
};

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => Promise.resolve(mockCookieStore)),
}));

// Mock NextResponse
const mockRedirect = vi.fn((url: string) => ({ redirected: true, url }));
vi.mock("next/server", () => ({
  NextResponse: {
    redirect: (url: string) => mockRedirect(url),
  },
}));

// Mock the auth package
const mockExchangeCodeForSession = vi.fn();
vi.mock("@poultry-pro/auth", () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      exchangeCodeForSession: mockExchangeCodeForSession,
    },
  })),
}));

// Import after mocks
const { GET } = await import("./route");

describe("GET /auth/callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("exchanges code for session and redirects to /dashboard on success", async () => {
    mockExchangeCodeForSession.mockResolvedValue({ error: null });

    const request = new Request("http://localhost:3000/auth/callback?code=abc123");
    const response = await GET(request);

    expect(mockExchangeCodeForSession).toHaveBeenCalledWith("abc123");
    expect(mockRedirect).toHaveBeenCalledWith("http://localhost:3000/dashboard");
  });

  it("redirects to /login when code exchange fails", async () => {
    mockExchangeCodeForSession.mockResolvedValue({
      error: new Error("invalid code"),
    });

    const request = new Request("http://localhost:3000/auth/callback?code=bad-code");
    const response = await GET(request);

    expect(mockExchangeCodeForSession).toHaveBeenCalledWith("bad-code");
    expect(mockRedirect).toHaveBeenCalledWith("http://localhost:3000/login");
  });

  it("redirects to /login when no code is provided", async () => {
    const request = new Request("http://localhost:3000/auth/callback");
    const response = await GET(request);

    expect(mockExchangeCodeForSession).not.toHaveBeenCalled();
    expect(mockRedirect).toHaveBeenCalledWith("http://localhost:3000/login");
  });
});
