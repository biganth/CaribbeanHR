import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

// Mock jose before importing
vi.mock("jose", () => ({
  createRemoteJWKSet: vi.fn(() => "mock-jwks"),
  jwtVerify: vi.fn(),
}));

import { verifyJwt, resetJWKSCache } from "../jwt";
import { jwtVerify } from "jose";

const mockJwtVerify = vi.mocked(jwtVerify);

describe("verifyJwt", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co";
    resetJWKSCache();
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it("returns verified payload for valid token", async () => {
    mockJwtVerify.mockResolvedValue({
      payload: {
        sub: "user-123",
        email: "test@example.com",
        role: "authenticated",
        iss: "https://test.supabase.co/auth/v1",
      },
      protectedHeader: { alg: "ES256" },
      key: {} as CryptoKey,
    });

    const result = await verifyJwt("valid-token");
    expect(result).toEqual({
      payload: expect.objectContaining({ sub: "user-123" }),
      sub: "user-123",
      email: "test@example.com",
      role: "authenticated",
    });
  });

  it("returns null for invalid token", async () => {
    mockJwtVerify.mockRejectedValue(new Error("invalid signature"));
    const result = await verifyJwt("bad-token");
    expect(result).toBeNull();
  });

  it("returns null when payload has no sub", async () => {
    mockJwtVerify.mockResolvedValue({
      payload: { email: "test@example.com" },
      protectedHeader: { alg: "ES256" },
      key: {} as CryptoKey,
    });

    const result = await verifyJwt("no-sub-token");
    expect(result).toBeNull();
  });

  it("throws when SUPABASE_URL is missing", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    await expect(verifyJwt("any-token")).rejects.toThrow(
      "Missing NEXT_PUBLIC_SUPABASE_URL"
    );
  });
});
