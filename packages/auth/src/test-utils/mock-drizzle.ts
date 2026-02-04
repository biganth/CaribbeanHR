import { vi } from "vitest";

/**
 * Standard drizzle-orm mock operators for use with:
 * ```ts
 * vi.mock("drizzle-orm", () => drizzleOperators);
 * ```
 */
export const drizzleOperators = {
  eq: vi.fn((...args: unknown[]) => ({ type: "eq", args })),
  and: vi.fn((...args: unknown[]) => ({ type: "and", args })),
  or: vi.fn((...args: unknown[]) => ({ type: "or", args })),
  not: vi.fn((val: unknown) => ({ type: "not", val })),
  isNull: vi.fn((col: unknown) => ({ type: "isNull", col })),
  isNotNull: vi.fn((col: unknown) => ({ type: "isNotNull", col })),
  sql: Object.assign(
    (strings: TemplateStringsArray, ...values: unknown[]) => ({
      type: "sql",
      strings,
      values,
    }),
    {
      raw: (s: string) => ({ type: "sql_raw", value: s }),
    },
  ),
};
