import { describe, it, expect, beforeEach, vi } from "vitest";
import type { AuthContext } from "@poultry-pro/auth";
import type { ActionState } from "@poultry-pro/types";

// --- Hoisted mocks ---------------------------------------------------

const { mockWithAuth, mockRevalidatePath, mockDb, authMode } = vi.hoisted(
  () => {
    const mockRevalidatePath = vi.fn();

    const authMode = {
      current: "success" as "success" | "unauthorized" | "forbidden",
    };

    const fakeCtx: AuthContext = {
      userId: "user-123",
      email: "test@example.com",
      orgId: "org-456",
      employeeId: "emp-789",
      role: "employee",
      userMetadata: { full_name: "Test User" },
    };

    const mockWithAuth = vi.fn(
      <TIn, TOut>(
        action: (input: TIn, ctx: AuthContext) => Promise<TOut>,
        _options?: { permission?: string },
      ) => {
        return async (input: TIn): Promise<ActionState<TOut>> => {
          const start = performance.now();

          if (authMode.current === "unauthorized") {
            return {
              success: false,
              error: "Unauthorized",
              metadata: { executionTimeMs: performance.now() - start },
            };
          }
          if (authMode.current === "forbidden") {
            return {
              success: false,
              error: "Forbidden",
              metadata: { executionTimeMs: performance.now() - start },
            };
          }

          try {
            const data = await action(input, fakeCtx);
            return {
              success: true,
              data,
              metadata: { executionTimeMs: performance.now() - start },
            };
          } catch (err) {
            const message =
              err instanceof Error
                ? err.message
                : "An unexpected error occurred";
            return {
              success: false,
              error: message,
              metadata: { executionTimeMs: performance.now() - start },
            };
          }
        };
      },
    );

    // Chainable mock db that returns empty arrays by default
    function createChain(result: unknown[] = []) {
      const chain: Record<string, any> = {};
      for (const m of [
        "from",
        "where",
        "orderBy",
        "limit",
        "offset",
        "leftJoin",
        "set",
        "values",
      ]) {
        chain[m] = vi.fn(() => chain);
      }
      chain.returning = vi.fn(() => {
        const ret: Record<string, any> = {};
        ret.then = (resolve: (v: unknown) => void) => resolve(result);
        return ret;
      });
      chain.then = (resolve: (v: unknown) => void) => resolve(result);
      return chain;
    }

    const mockDb = {
      select: vi.fn(() => createChain()),
      insert: vi.fn(() => createChain()),
      update: vi.fn(() => createChain()),
      execute: vi.fn().mockResolvedValue([]),
      _createChain: createChain,
    };

    return { mockWithAuth, mockRevalidatePath, mockDb, authMode };
  },
);

// --- vi.mock calls ---------------------------------------------------

vi.mock("@poultry-pro/auth", () => ({
  withAuth: mockWithAuth,
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@poultry-pro/db", () => ({
  db: mockDb,
  organizations: {
    id: "id",
    name: "name",
    slug: "slug",
    domain: "domain",
    logo_url: "logo_url",
    address_line_1: "address_line_1",
    address_line_2: "address_line_2",
    city: "city",
    state_province: "state_province",
    country: "country",
    postal_code: "postal_code",
    phone: "phone",
    email: "email",
    timezone: "timezone",
    currency: "currency",
    settings: "settings",
    created_at: "created_at",
    updated_at: "updated_at",
    created_by: "created_by",
    updated_by: "updated_by",
    deleted_at: "deleted_at",
  },
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((...args: unknown[]) => ({ type: "eq", args })),
  and: vi.fn((...args: unknown[]) => ({ type: "and", args })),
  isNull: vi.fn((col: unknown) => ({ type: "isNull", col })),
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
}));

// --- Import after mocks ---------------------------------------------

import { getOrganization } from "../actions/get-organization";
import { updateOrganization } from "../actions/update-organization";
import { getSettings } from "../actions/get-settings";
import { updateSettings } from "../actions/update-settings";

// --- Helpers ---------------------------------------------------------

function mockSelectSequence(...results: unknown[][]) {
  for (const result of results) {
    mockDb.select.mockReturnValueOnce(mockDb._createChain(result));
  }
}

function mockUpdateResult(result: unknown[]) {
  mockDb.update.mockReturnValueOnce(mockDb._createChain(result));
}

function resetMocks() {
  mockDb.select.mockClear();
  mockDb.insert.mockClear();
  mockDb.update.mockClear();
  mockDb.execute.mockClear();
  mockRevalidatePath.mockClear();
  mockDb.select.mockImplementation(() => mockDb._createChain());
  mockDb.insert.mockImplementation(() => mockDb._createChain());
  mockDb.update.mockImplementation(() => mockDb._createChain());
  mockDb.execute.mockResolvedValue([]);
  authMode.current = "success";
}

// --- Sample data -----------------------------------------------------

const sampleOrg = {
  id: "org-456",
  name: "Barbados Poultry Ltd",
  slug: "barbados-poultry",
  domain: "barbadospoultry.com",
  logo_url: null,
  address_line_1: "123 Main St",
  address_line_2: null,
  city: "Bridgetown",
  state_province: "St. Michael",
  country: "Barbados",
  postal_code: "BB11000",
  phone: "+1-246-555-0100",
  email: "info@barbadospoultry.com",
  timezone: "America/Barbados",
  currency: "BBD",
  settings: {
    date_format: "DD/MM/YYYY",
    time_format: "12h",
    fiscal_year_start: 1,
    allowed_domains: ["barbadospoultry.com"],
    employee_number_prefix: "EMP",
      employee_number_next_seq: 1,
      employee_number_padding: 4,
  },
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  created_by: null,
  updated_by: null,
  deleted_at: null,
};

// --- Tests -----------------------------------------------------------

describe("getOrganization", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await getOrganization({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns error when organization not found", async () => {
    mockSelectSequence([]);
    const result = await getOrganization({});
    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("returns organization successfully", async () => {
    mockSelectSequence([sampleOrg]);
    const result = await getOrganization({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Barbados Poultry Ltd");
      expect(result.data.timezone).toBe("America/Barbados");
    }
  });
});

describe("updateOrganization", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await updateOrganization({ name: "New Name" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when missing permission", async () => {
    authMode.current = "forbidden";
    const result = await updateOrganization({ name: "New Name" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("returns fieldErrors for invalid email", async () => {
    const result = await updateOrganization({ email: "not-an-email" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
    expect(result.fieldErrors).toBeDefined();
  });

  it("returns fieldErrors for invalid currency length", async () => {
    const result = await updateOrganization({ currency: "ABCD" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when organization not found", async () => {
    mockSelectSequence([]);
    const result = await updateOrganization({ name: "New Name" });
    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("updates organization successfully", async () => {
    const updated = { ...sampleOrg, name: "New Poultry Co" };
    mockSelectSequence([sampleOrg]);
    mockUpdateResult([updated]);

    const result = await updateOrganization({ name: "New Poultry Co" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("New Poultry Co");
    }
  });

  it("updates multiple fields at once", async () => {
    const updated = {
      ...sampleOrg,
      name: "Updated Corp",
      timezone: "America/New_York",
      currency: "USD",
    };
    mockSelectSequence([sampleOrg]);
    mockUpdateResult([updated]);

    const result = await updateOrganization({
      name: "Updated Corp",
      timezone: "America/New_York",
      currency: "USD",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.timezone).toBe("America/New_York");
      expect(result.data.currency).toBe("USD");
    }
  });
});

describe("getSettings", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await getSettings({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns error when organization not found", async () => {
    mockSelectSequence([]);
    const result = await getSettings({});
    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("returns settings with defaults when settings column is empty", async () => {
    mockSelectSequence([{ settings: {} }]);
    const result = await getSettings({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.date_format).toBe("DD/MM/YYYY");
      expect(result.data.time_format).toBe("12h");
      expect(result.data.fiscal_year_start).toBe(1);
      expect(result.data.allowed_domains).toEqual([]);
      expect(result.data.employee_number_prefix).toBe("EMP");
      expect(result.data.employee_number_next_seq).toBe(1);
      expect(result.data.employee_number_padding).toBe(4);
    }
  });

  it("returns settings with stored values", async () => {
    mockSelectSequence([
      {
        settings: {
          date_format: "YYYY-MM-DD",
          time_format: "24h",
          fiscal_year_start: 4,
          allowed_domains: ["example.com"],
          employee_number_prefix: "PP",
          employee_number_next_seq: 100,
          employee_number_padding: 4,
        },
      },
    ]);
    const result = await getSettings({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.date_format).toBe("YYYY-MM-DD");
      expect(result.data.time_format).toBe("24h");
      expect(result.data.fiscal_year_start).toBe(4);
      expect(result.data.allowed_domains).toEqual(["example.com"]);
    }
  });

  it("returns settings with defaults when settings column is null", async () => {
    mockSelectSequence([{ settings: null }]);
    const result = await getSettings({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.date_format).toBe("DD/MM/YYYY");
    }
  });
});

describe("updateSettings", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await updateSettings({ date_format: "YYYY-MM-DD" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when missing permission", async () => {
    authMode.current = "forbidden";
    const result = await updateSettings({ date_format: "YYYY-MM-DD" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("returns fieldErrors for invalid date_format", async () => {
    const result = await updateSettings({
      date_format: "INVALID" as any,
    });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns fieldErrors for invalid fiscal_year_start", async () => {
    const result = await updateSettings({ fiscal_year_start: 13 });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when organization not found", async () => {
    mockSelectSequence([]);
    const result = await updateSettings({ date_format: "YYYY-MM-DD" });
    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("merges new settings with existing settings", async () => {
    const existingSettings = {
      date_format: "DD/MM/YYYY",
      time_format: "12h",
      fiscal_year_start: 1,
      allowed_domains: ["example.com"],
      employee_number_prefix: "EMP",
      employee_number_next_seq: 1,
      employee_number_padding: 4,
    };

    const mergedSettings = {
      ...existingSettings,
      date_format: "YYYY-MM-DD",
      time_format: "24h",
    };

    mockSelectSequence([{ settings: existingSettings }]);
    mockUpdateResult([{ settings: mergedSettings }]);

    const result = await updateSettings({
      date_format: "YYYY-MM-DD",
      time_format: "24h",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.date_format).toBe("YYYY-MM-DD");
      expect(result.data.time_format).toBe("24h");
      // Existing values preserved
      expect(result.data.fiscal_year_start).toBe(1);
      expect(result.data.allowed_domains).toEqual(["example.com"]);
    }
  });

  it("applies defaults when existing settings is null", async () => {
    const mergedSettings = {
      date_format: "DD/MM/YYYY",
      time_format: "12h",
      fiscal_year_start: 4,
      allowed_domains: [],
      employee_number_prefix: "EMP",
      employee_number_next_seq: 1,
      employee_number_padding: 4,
    };

    mockSelectSequence([{ settings: null }]);
    mockUpdateResult([{ settings: mergedSettings }]);

    const result = await updateSettings({ fiscal_year_start: 4 });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.fiscal_year_start).toBe(4);
    }
  });
});
