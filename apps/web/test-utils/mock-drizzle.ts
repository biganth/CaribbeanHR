import { vi } from "vitest";

/**
 * Standard drizzle-orm mock — use with:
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
  ilike: vi.fn((...args: unknown[]) => ({ type: "ilike", args })),
  like: vi.fn((...args: unknown[]) => ({ type: "like", args })),
  asc: vi.fn((col: unknown) => ({ type: "asc", col })),
  desc: vi.fn((col: unknown) => ({ type: "desc", col })),
  ne: vi.fn((...args: unknown[]) => ({ type: "ne", args })),
  gt: vi.fn((...args: unknown[]) => ({ type: "gt", args })),
  gte: vi.fn((...args: unknown[]) => ({ type: "gte", args })),
  lt: vi.fn((...args: unknown[]) => ({ type: "lt", args })),
  lte: vi.fn((...args: unknown[]) => ({ type: "lte", args })),
  inArray: vi.fn((...args: unknown[]) => ({ type: "inArray", args })),
  notInArray: vi.fn((...args: unknown[]) => ({ type: "notInArray", args })),
  between: vi.fn((...args: unknown[]) => ({ type: "between", args })),
  count: vi.fn((col?: unknown) => ({ type: "count", col })),
  sum: vi.fn((col: unknown) => ({ type: "sum", col })),
  avg: vi.fn((col: unknown) => ({ type: "avg", col })),
  min: vi.fn((col: unknown) => ({ type: "min", col })),
  max: vi.fn((col: unknown) => ({ type: "max", col })),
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
  aliasedTable: vi.fn((_table: unknown, aliasName: string) =>
    new Proxy(
      {},
      { get: (_t, prop) => `${aliasName}_${String(prop)}` },
    ),
  ),
};

/**
 * Standard drizzle-orm/pg-core mock — use with:
 * ```ts
 * vi.mock("drizzle-orm/pg-core", () => pgCoreMock);
 * ```
 */
export const pgCoreMock = {
  alias: vi.fn((_table: unknown, aliasName: string) => {
    // Return a proxy that returns `alias_<field>` for any property access
    return new Proxy(
      {},
      {
        get: (_target, prop) => `${aliasName}_${String(prop)}`,
      },
    );
  }),
};
