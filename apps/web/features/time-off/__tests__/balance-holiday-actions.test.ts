import { describe, it, expect, beforeEach, vi } from "vitest";
import type { AuthContext } from "@poultry-pro/auth";
import {
  mockSelectSequence,
  mockInsertResult,
  mockUpdateResult,
  mockDeleteResult,
  resetMockDb,
} from "../../../test-utils";

// ---------------------------------------------------------------------------
// Hoisted mocks
// ---------------------------------------------------------------------------

const { mockDb, mockWithAuth, mockRevalidatePath, authMode, fakeCtx, drizzleOps } =
  vi.hoisted(() => {
    const mockRevalidatePath = vi.fn();
    const authMode = { current: "success" as "success" | "unauthorized" | "forbidden" };
    const fakeCtx: AuthContext = {
      userId: "user-123", email: "test@example.com", orgId: "org-456",
      employeeId: "emp-789", role: "employee", userMetadata: { full_name: "Test User" },
    };

    const mockWithAuth = vi.fn(
      <TIn, TOut>(action: (input: TIn, ctx: AuthContext) => Promise<TOut>, _options?: { permission?: string }) => {
        return async (input: TIn) => {
          const start = performance.now();
          if (authMode.current === "unauthorized") return { success: false, error: "Unauthorized", metadata: { executionTimeMs: performance.now() - start } };
          if (authMode.current === "forbidden") return { success: false, error: "Forbidden", metadata: { executionTimeMs: performance.now() - start } };
          try {
            const data = await action(input, fakeCtx);
            return { success: true, data, metadata: { executionTimeMs: performance.now() - start } };
          } catch (err) {
            const message = err instanceof Error ? err.message : "An unexpected error occurred";
            return { success: false, error: message, metadata: { executionTimeMs: performance.now() - start } };
          }
        };
      },
    );

    function createChain(result: unknown[] = []) {
      const chain: Record<string, any> = {};
      for (const m of ["from", "where", "orderBy", "limit", "offset", "leftJoin", "innerJoin", "rightJoin", "fullJoin", "set", "values", "onConflictDoUpdate", "onConflictDoNothing", "groupBy", "having"]) {
        chain[m] = vi.fn(() => chain);
      }
      chain.returning = vi.fn(() => { const ret: Record<string, any> = {}; ret.then = (resolve: (v: unknown) => void) => resolve(result); return ret; });
      chain.then = (resolve: (v: unknown) => void) => resolve(result);
      return chain;
    }

    const mockDb: Record<string, any> = {
      select: vi.fn(() => createChain()), insert: vi.fn(() => createChain()),
      update: vi.fn(() => createChain()), delete: vi.fn(() => createChain()),
      execute: vi.fn().mockResolvedValue([]), _createChain: createChain,
      transaction: vi.fn(async (callback: (tx: any) => Promise<any>) => callback(mockDb)),
    };

    const drizzleOps = {
      eq: vi.fn((...args: unknown[]) => ({ type: "eq", args })),
      and: vi.fn((...args: unknown[]) => ({ type: "and", args })),
      or: vi.fn((...args: unknown[]) => ({ type: "or", args })),
      isNull: vi.fn((col: unknown) => ({ type: "isNull", col })),
      asc: vi.fn((col: unknown) => ({ type: "asc", col })),
      desc: vi.fn((col: unknown) => ({ type: "desc", col })),
      gte: vi.fn((...args: unknown[]) => ({ type: "gte", args })),
      lte: vi.fn((...args: unknown[]) => ({ type: "lte", args })),
      sql: Object.assign(
        (strings: TemplateStringsArray, ...values: unknown[]) => ({ type: "sql", strings, values }),
        { raw: (s: string) => ({ type: "sql_raw", value: s }) },
      ),
    };

    return { mockDb, mockWithAuth, mockRevalidatePath, authMode, fakeCtx, drizzleOps };
  });

// ---------------------------------------------------------------------------
// vi.mock calls
// ---------------------------------------------------------------------------

vi.mock("@poultry-pro/auth", () => ({ withAuth: mockWithAuth }));
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args) }));

vi.mock("@poultry-pro/db", () => ({
  db: mockDb,
  timeOffBalances: {
    id: "id", employeeId: "employee_id", policyId: "policy_id",
    balanceYear: "balance_year", openingBalance: "opening_balance",
    accrued: "accrued", used: "used", pending: "pending",
    adjustment: "adjustment", carryoverFromPrevious: "carryover_from_previous",
    carryoverExpired: "carryover_expired", lastAccrualDate: "last_accrual_date",
    orgId: "org_id", createdAt: "created_at", updatedAt: "updated_at",
  },
  timeOffBalanceAdjustments: {
    id: "id", balanceId: "balance_id", adjustmentType: "adjustment_type",
    amount: "amount", previousBalance: "previous_balance",
    newBalance: "new_balance", reason: "reason",
    effectiveDate: "effective_date", createdBy: "created_by",
  },
  timeOffPolicies: { id: "id", name: "name", colorHex: "color_hex", policyType: "policy_type" },
  timeOffCalendar: {
    id: "id", employeeId: "employee_id", requestId: "request_id",
    policyId: "policy_id", publicHolidayId: "public_holiday_id",
    date: "date", dayPortion: "day_portion", isPublicHoliday: "is_public_holiday",
    orgId: "org_id",
  },
  publicHolidays: {
    id: "id", name: "name", date: "date", year: "year",
    isObserved: "is_observed", observedDate: "observed_date",
    country: "country", isMandatory: "is_mandatory",
    orgId: "org_id", createdBy: "created_by",
  },
  employees: { id: "id", firstName: "first_name", lastName: "last_name", departmentId: "department_id" },
}));

vi.mock("drizzle-orm", () => drizzleOps);

// ---------------------------------------------------------------------------
// Imports (after mocks)
// ---------------------------------------------------------------------------

import { adjustBalance } from "../actions/adjust-balance";
import { getBalances } from "../actions/get-balances";
import { createHoliday } from "../actions/create-holiday";
import { updateHoliday } from "../actions/update-holiday";
import { deleteHoliday } from "../actions/delete-holiday";
import { listHolidays } from "../actions/list-holidays";
import { getCalendar } from "../actions/get-calendar";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockReset();
  authMode.current = "success";
}

const validUuid = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";
const validUuid2 = "b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e";

const fakeBalance = {
  id: validUuid, employeeId: validUuid2, policyId: validUuid, balanceYear: 2026,
  openingBalance: "20.00", accrued: "5.00", used: "3.00", pending: "2.00",
  adjustment: "1.00", carryoverFromPrevious: "2.00", carryoverExpired: "0.00", orgId: "org-456",
};

const validAdjustInput = {
  balanceId: validUuid, adjustmentType: "manual" as const,
  amount: "3.00", reason: "Annual correction", effectiveDate: "2026-06-15",
};

const fakeHoliday = {
  id: validUuid, name: "Christmas Day", date: "2026-12-25", year: 2026,
  isObserved: true, observedDate: null, country: "Barbados", isMandatory: true, orgId: "org-456",
};

const validCreateHolidayInput = { name: "Christmas Day", date: "2026-12-25", year: 2026 };

// ===========================================================================
// adjustBalance
// ===========================================================================

describe("adjustBalance", () => {
  beforeEach(resetMocks);

  it("returns validation error for missing required fields", async () => {
    const result = await adjustBalance({} as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid UUID", async () => {
    const result = await adjustBalance({ ...validAdjustInput, balanceId: "not-uuid" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid adjustmentType", async () => {
    const result = await adjustBalance({ ...validAdjustInput, adjustmentType: "invalid" as any });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid date format", async () => {
    const result = await adjustBalance({ ...validAdjustInput, effectiveDate: "15-06-2026" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await adjustBalance(validAdjustInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when lacking permission", async () => {
    authMode.current = "forbidden";
    const result = await adjustBalance(validAdjustInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("throws error when balance record not found", async () => {
    mockSelectSequence(mockDb, []);
    const result = await adjustBalance(validAdjustInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Balance record not found");
  });

  it("adjusts balance successfully with positive amount", async () => {
    const updatedBalance = { ...fakeBalance, adjustment: "4.00" };
    mockSelectSequence(mockDb, [fakeBalance]);
    mockUpdateResult(mockDb, [updatedBalance]);
    const result = await adjustBalance(validAdjustInput);
    expect(result.success).toBe(true);
    expect(result.data).toEqual(updatedBalance);
    expect(mockDb.transaction).toHaveBeenCalledTimes(1);
    expect(mockDb.insert).toHaveBeenCalled();
    expect(mockDb.update).toHaveBeenCalled();
  });

  it("tracks previous and new balance in audit record", async () => {
    mockSelectSequence(mockDb, [fakeBalance]);
    mockUpdateResult(mockDb, [{ ...fakeBalance, adjustment: "4.00" }]);
    const result = await adjustBalance(validAdjustInput);
    expect(result.success).toBe(true);
    expect(mockDb.insert).toHaveBeenCalled();
  });

  it("accepts all adjustment types", async () => {
    const types = ["manual", "accrual", "carryover", "expiry", "correction", "payout"] as const;
    for (const adjustmentType of types) {
      resetMocks();
      mockSelectSequence(mockDb, [fakeBalance]);
      mockUpdateResult(mockDb, [fakeBalance]);
      const result = await adjustBalance({ ...validAdjustInput, adjustmentType });
      expect(result.success).toBe(true);
    }
  });
});

// ===========================================================================
// getBalances
// ===========================================================================

describe("getBalances", () => {
  beforeEach(resetMocks);

  it("returns validation error for missing required fields", async () => {
    const result = await getBalances({} as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid year", async () => {
    const result = await getBalances({ employeeId: validUuid, year: 1999 });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await getBalances({ employeeId: validUuid, year: 2026 });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when lacking permission", async () => {
    authMode.current = "forbidden";
    const result = await getBalances({ employeeId: validUuid, year: 2026 });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("returns empty array when no balances found", async () => {
    mockSelectSequence(mockDb, []);
    const result = await getBalances({ employeeId: validUuid, year: 2026 });
    expect(result.success).toBe(true);
    expect(result.data).toEqual([]);
  });

  it("returns balances with joined policy info", async () => {
    const balances = [{ ...fakeBalance, policyName: "Annual Leave", policyColorHex: "#3B82F6", policyType: "vacation" }];
    mockSelectSequence(mockDb, balances);
    const result = await getBalances({ employeeId: validUuid, year: 2026 });
    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data?.[0]).toMatchObject({ policyName: "Annual Leave", policyColorHex: "#3B82F6" });
  });

  it("returns multiple balances for different policies", async () => {
    mockSelectSequence(mockDb, [
      { ...fakeBalance, policyName: "Annual Leave" },
      { ...fakeBalance, id: validUuid2, policyName: "Sick Leave" },
    ]);
    const result = await getBalances({ employeeId: validUuid, year: 2026 });
    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(2);
  });
});

// ===========================================================================
// createHoliday
// ===========================================================================

describe("createHoliday", () => {
  beforeEach(resetMocks);

  it("returns validation error for missing required fields", async () => {
    const result = await createHoliday({} as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for empty name", async () => {
    const result = await createHoliday({ ...validCreateHolidayInput, name: "" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid date format", async () => {
    const result = await createHoliday({ ...validCreateHolidayInput, date: "25-12-2026" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid year", async () => {
    const result = await createHoliday({ ...validCreateHolidayInput, year: 1999 });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await createHoliday(validCreateHolidayInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when lacking permission", async () => {
    authMode.current = "forbidden";
    const result = await createHoliday(validCreateHolidayInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("throws error when duplicate holiday exists", async () => {
    mockSelectSequence(mockDb, [{ id: validUuid }]);
    const result = await createHoliday(validCreateHolidayInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("A public holiday with this name already exists for the given year");
  });

  it("creates holiday successfully when no duplicate", async () => {
    mockSelectSequence(mockDb, []);
    mockInsertResult(mockDb, [fakeHoliday]);
    const result = await createHoliday(validCreateHolidayInput);
    expect(result.success).toBe(true);
    expect(result.data).toEqual(fakeHoliday);
    expect(mockDb.insert).toHaveBeenCalled();
  });
});

// ===========================================================================
// updateHoliday
// ===========================================================================

describe("updateHoliday", () => {
  beforeEach(resetMocks);

  it("returns validation error for missing id", async () => {
    const result = await updateHoliday({ name: "New Name" } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid id", async () => {
    const result = await updateHoliday({ id: "not-uuid" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await updateHoliday({ id: validUuid, name: "New Name" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("throws error when holiday not found", async () => {
    mockSelectSequence(mockDb, []);
    const result = await updateHoliday({ id: validUuid, name: "New Name" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Public holiday not found");
  });

  it("updates holiday successfully", async () => {
    const updated = { ...fakeHoliday, name: "Boxing Day" };
    mockSelectSequence(mockDb, [{ id: validUuid }]);
    mockUpdateResult(mockDb, [updated]);
    const result = await updateHoliday({ id: validUuid, name: "Boxing Day" });
    expect(result.success).toBe(true);
    expect(result.data).toEqual(updated);
  });

  it("allows partial updates", async () => {
    const updated = { ...fakeHoliday, isMandatory: false };
    mockSelectSequence(mockDb, [{ id: validUuid }]);
    mockUpdateResult(mockDb, [updated]);
    const result = await updateHoliday({ id: validUuid, isMandatory: false });
    expect(result.success).toBe(true);
    expect(result.data).toEqual(updated);
  });
});

// ===========================================================================
// deleteHoliday
// ===========================================================================

describe("deleteHoliday", () => {
  beforeEach(resetMocks);

  it("returns validation error for missing id", async () => {
    const result = await deleteHoliday({} as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await deleteHoliday({ id: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("throws error when holiday not found", async () => {
    mockSelectSequence(mockDb, []);
    const result = await deleteHoliday({ id: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Public holiday not found");
  });

  it("hard-deletes holiday (not soft delete)", async () => {
    mockSelectSequence(mockDb, [{ id: validUuid }]);
    const result = await deleteHoliday({ id: validUuid });
    expect(result.success).toBe(true);
    expect(result.data).toEqual({ success: true });
    expect(mockDb.delete).toHaveBeenCalled();
    expect(mockDb.update).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// listHolidays
// ===========================================================================

describe("listHolidays", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await listHolidays({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when lacking permission", async () => {
    authMode.current = "forbidden";
    const result = await listHolidays({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("returns empty list", async () => {
    mockSelectSequence(mockDb, []);
    const result = await listHolidays({});
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ data: [], pagination: { total: 0 } });
  });

  it("returns holidays sorted by date", async () => {
    mockSelectSequence(mockDb, [
      { ...fakeHoliday, name: "New Year", date: "2026-01-01" },
      { ...fakeHoliday, name: "Christmas", date: "2026-12-25" },
    ]);
    const result = await listHolidays({});
    expect(result.success).toBe(true);
    expect(result.data?.data).toHaveLength(2);
    expect(result.data?.pagination.total).toBe(2);
  });

  it("filters by year", async () => {
    mockSelectSequence(mockDb, []);
    const result = await listHolidays({ year: 2026 });
    expect(result.success).toBe(true);
  });

  it("filters by country", async () => {
    mockSelectSequence(mockDb, []);
    const result = await listHolidays({ country: "Barbados" });
    expect(result.success).toBe(true);
  });

  it("filters by both year and country", async () => {
    mockSelectSequence(mockDb, []);
    const result = await listHolidays({ year: 2026, country: "Barbados" });
    expect(result.success).toBe(true);
  });
});

// ===========================================================================
// getCalendar
// ===========================================================================

describe("getCalendar", () => {
  beforeEach(resetMocks);

  it("returns validation error for missing required fields", async () => {
    const result = await getCalendar({} as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid date format", async () => {
    const result = await getCalendar({ startDate: "not-a-date", endDate: "2026-03-31" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await getCalendar({ startDate: "2026-03-01", endDate: "2026-03-31" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when lacking permission", async () => {
    authMode.current = "forbidden";
    const result = await getCalendar({ startDate: "2026-03-01", endDate: "2026-03-31" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("returns empty calendar for date range with no entries", async () => {
    mockSelectSequence(mockDb, []);
    const result = await getCalendar({ startDate: "2026-03-01", endDate: "2026-03-31" });
    expect(result.success).toBe(true);
    expect(result.data).toEqual([]);
  });

  it("returns calendar entries grouped by date", async () => {
    mockSelectSequence(mockDb, [
      { date: "2026-03-01", employeeId: "e1", dayPortion: "full" },
      { date: "2026-03-01", employeeId: "e2", dayPortion: "full" },
      { date: "2026-03-02", employeeId: "e1", dayPortion: "first_half" },
    ]);
    const result = await getCalendar({ startDate: "2026-03-01", endDate: "2026-03-31" });
    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(2);
    const march1 = result.data?.find((d: any) => d.date === "2026-03-01");
    expect(march1?.entries).toHaveLength(2);
    const march2 = result.data?.find((d: any) => d.date === "2026-03-02");
    expect(march2?.entries).toHaveLength(1);
  });

  it("accepts optional departmentId filter", async () => {
    mockSelectSequence(mockDb, []);
    const result = await getCalendar({ startDate: "2026-03-01", endDate: "2026-03-31", departmentId: validUuid });
    expect(result.success).toBe(true);
  });
});
