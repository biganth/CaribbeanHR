import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { isLocalDev } from "../utils";

describe("isLocalDev", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("returns true when NODE_ENV is development", () => {
    process.env.NODE_ENV = "development";
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    expect(isLocalDev()).toBe(true);
  });

  it("returns true when SUPABASE_URL includes localhost", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
    expect(isLocalDev()).toBe(true);
  });

  it("returns false in production with remote URL", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.co";
    expect(isLocalDev()).toBe(false);
  });

  it("returns false when no env vars are set", () => {
    process.env.NODE_ENV = "production";
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    expect(isLocalDev()).toBe(false);
  });
});
