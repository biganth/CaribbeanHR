import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

// Mock @supabase/ssr before importing
vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(() => ({ auth: {} })),
}));

import { createServerClient } from "../supabase/server";

describe("createServerClient", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test-key";
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it("throws when SUPABASE_URL is missing", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    const cookieStore = {
      get: vi.fn(),
      set: vi.fn(),
      remove: vi.fn(),
    };
    expect(() => createServerClient(cookieStore)).toThrow(
      "Missing NEXT_PUBLIC_SUPABASE_URL"
    );
  });

  it("throws when PUBLISHABLE_KEY is missing", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const cookieStore = {
      get: vi.fn(),
      set: vi.fn(),
      remove: vi.fn(),
    };
    expect(() => createServerClient(cookieStore)).toThrow(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
    );
  });

  it("returns a Supabase client when env vars are set", () => {
    const cookieStore = {
      get: vi.fn(),
      set: vi.fn(),
      remove: vi.fn(),
    };
    const client = createServerClient(cookieStore);
    expect(client).toBeDefined();
    expect(client).toHaveProperty("auth");
  });
});
