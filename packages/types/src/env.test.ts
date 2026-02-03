import { describe, it, expect } from "vitest";
import { envSchema } from "./env";

describe("envSchema", () => {
  const validEnv = {
    DATABASE_URL: "postgresql://postgres:postgres@localhost:54322/postgres",
    NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test-key",
    SUPABASE_SECRET_KEY: "sb_secret_test-key",
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    GOOGLE_CLIENT_ID: "test-client-id",
    GOOGLE_CLIENT_SECRET: "test-client-secret",
  };

  it("accepts valid environment variables", () => {
    const result = envSchema.safeParse(validEnv);
    expect(result.success).toBe(true);
  });

  it("rejects missing DATABASE_URL", () => {
    const { DATABASE_URL, ...rest } = validEnv;
    const result = envSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  it("rejects invalid URL for DATABASE_URL", () => {
    const result = envSchema.safeParse({ ...validEnv, DATABASE_URL: "not-a-url" });
    expect(result.success).toBe(false);
  });

  it("rejects empty NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", () => {
    const result = envSchema.safeParse({ ...validEnv, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "" });
    expect(result.success).toBe(false);
  });

  it("accepts postgresql:// protocol in DATABASE_URL", () => {
    const result = envSchema.safeParse({
      ...validEnv,
      DATABASE_URL: "postgresql://user:pass@host:5432/db",
    });
    expect(result.success).toBe(true);
  });

  it("accepts postgres:// protocol in DATABASE_URL", () => {
    const result = envSchema.safeParse({
      ...validEnv,
      DATABASE_URL: "postgres://user:pass@host:5432/db",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing fields", () => {
    const result = envSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
