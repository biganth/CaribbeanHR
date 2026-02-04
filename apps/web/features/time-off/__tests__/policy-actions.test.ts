import { describe, it, expect, beforeEach, vi } from "vitest";
import type { AuthContext } from "@poultry-pro/auth";
import {
  mockSelectSequence,
  mockInsertResult,
  mockUpdateResult,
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
      ilike: vi.fn((...args: unknown[]) => ({ type: "ilike", args })),
      asc: vi.fn((col: unknown) => ({ type: "asc", col })),
      desc: vi.fn((col: unknown) => ({ type: "desc", col })),
      ne: vi.fn((...args: unknown[]) => ({ type: "ne", args })),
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
  timeOffPolicies: {
    id: "id", orgId: "org_id", name: "name", code: "code", description: "description",
    policyType: "policy_type", accrualType: "accrual_type", accrualAmount: "accrual_amount",
    accrualUnit: "accrual_unit", accrualStartDate: "accrual_start_date",
    maxBalance: "max_balance", maxCarryover: "max_carryover",
    carryoverExpiryMonths: "carryover_expiry_months", minIncrement: "min_increment",
    waitingPeriodDays: "waiting_period_days", requiresApproval: "requires_approval",
    requiresDocumentation: "requires_documentation", minNoticeDays: "min_notice_days",
    maxConsecutiveDays: "max_consecutive_days", isPaid: "is_paid",
    payPercentage: "pay_percentage", isStatutory: "is_statutory",
    statutoryMinimum: "statutory_minimum", colorHex: "color_hex",
    displayOrder: "display_order", isActive: "is_active", deletedAt: "deleted_at",
    createdBy: "created_by", updatedBy: "updated_by", createdAt: "created_at", updatedAt: "updated_at",
  },
}));

vi.mock("drizzle-orm", () => drizzleOps);

// ---------------------------------------------------------------------------
// Imports (after mocks)
// ---------------------------------------------------------------------------

import { createPolicy } from "../actions/create-policy";
import { updatePolicy } from "../actions/update-policy";
import { deletePolicy } from "../actions/delete-policy";
import { getPolicy } from "../actions/get-policy";
import { listPolicies } from "../actions/list-policies";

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

const validCreatePolicyInput = { name: "Annual Leave", code: "AL", policyType: "vacation" as const };
const fakePolicy = { id: validUuid, name: "Annual Leave", code: "AL", policyType: "vacation", isActive: true, orgId: "org-456" };

// ---------------------------------------------------------------------------
// createPolicy
// ---------------------------------------------------------------------------

describe("createPolicy", () => {
  beforeEach(resetMocks);

  it("returns validation error for missing required fields", async () => {
    const result = await createPolicy({} as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for empty name", async () => {
    const result = await createPolicy({ ...validCreatePolicyInput, name: "" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for empty code", async () => {
    const result = await createPolicy({ ...validCreatePolicyInput, code: "" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid policyType", async () => {
    const result = await createPolicy({ ...validCreatePolicyInput, policyType: "invalid" as any });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await createPolicy(validCreatePolicyInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when lacking permission", async () => {
    authMode.current = "forbidden";
    const result = await createPolicy(validCreatePolicyInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("throws error when duplicate code exists", async () => {
    mockSelectSequence(mockDb, [{ id: validUuid }]);
    const result = await createPolicy(validCreatePolicyInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("A time-off policy with this code already exists in your organization");
  });

  it("creates policy successfully when no duplicate", async () => {
    mockSelectSequence(mockDb, []);
    mockInsertResult(mockDb, [fakePolicy]);
    const result = await createPolicy(validCreatePolicyInput);
    expect(result.success).toBe(true);
    expect(result.data).toEqual(fakePolicy);
    expect(mockDb.insert).toHaveBeenCalled();
  });

  it("accepts all policy types", async () => {
    const types = ["vacation", "sick", "personal", "bereavement", "maternity", "paternity", "unpaid", "public_holiday", "compensatory", "other"] as const;
    for (const policyType of types) {
      resetMocks();
      mockSelectSequence(mockDb, []);
      mockInsertResult(mockDb, [{ ...fakePolicy, policyType }]);
      const result = await createPolicy({ ...validCreatePolicyInput, policyType });
      expect(result.success).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// updatePolicy
// ---------------------------------------------------------------------------

describe("updatePolicy", () => {
  beforeEach(resetMocks);

  it("returns validation error for missing id", async () => {
    const result = await updatePolicy({ name: "New Name" } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid id", async () => {
    const result = await updatePolicy({ id: "not-uuid", name: "New Name" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await updatePolicy({ id: validUuid, name: "New Name" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("throws error when policy not found", async () => {
    mockSelectSequence(mockDb, []);
    const result = await updatePolicy({ id: validUuid, name: "New Name" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Policy not found");
  });

  it("throws error when updating to a duplicate code", async () => {
    mockSelectSequence(mockDb, [{ ...fakePolicy, code: "OLD" }], [{ id: validUuid2 }]);
    const result = await updatePolicy({ id: validUuid, code: "EXISTING" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("A time-off policy with this code already exists in your organization");
  });

  it("skips duplicate check when code unchanged", async () => {
    const updated = { ...fakePolicy, name: "Updated Name" };
    mockSelectSequence(mockDb, [fakePolicy]);
    mockUpdateResult(mockDb, [updated]);
    const result = await updatePolicy({ id: validUuid, name: "Updated Name" });
    expect(result.success).toBe(true);
    expect(result.data).toEqual(updated);
    expect(mockDb.select).toHaveBeenCalledTimes(1);
  });

  it("updates policy successfully with new code", async () => {
    const updated = { ...fakePolicy, code: "NEW_CODE" };
    mockSelectSequence(mockDb, [fakePolicy], []);
    mockUpdateResult(mockDb, [updated]);
    const result = await updatePolicy({ id: validUuid, code: "NEW_CODE" });
    expect(result.success).toBe(true);
    expect(result.data).toEqual(updated);
  });

  it("allows partial updates", async () => {
    const updated = { ...fakePolicy, isActive: false };
    mockSelectSequence(mockDb, [fakePolicy]);
    mockUpdateResult(mockDb, [updated]);
    const result = await updatePolicy({ id: validUuid, isActive: false });
    expect(result.success).toBe(true);
    expect(result.data).toEqual(updated);
  });
});

// ---------------------------------------------------------------------------
// deletePolicy
// ---------------------------------------------------------------------------

describe("deletePolicy", () => {
  beforeEach(resetMocks);

  it("returns validation error for missing id", async () => {
    const result = await deletePolicy({} as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await deletePolicy({ id: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("throws error when policy not found", async () => {
    mockSelectSequence(mockDb, []);
    const result = await deletePolicy({ id: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Policy not found");
  });

  it("soft-deletes policy by setting deletedAt", async () => {
    mockSelectSequence(mockDb, [{ id: validUuid }]);
    const result = await deletePolicy({ id: validUuid });
    expect(result.success).toBe(true);
    expect(result.data).toEqual({ success: true });
    expect(mockDb.update).toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// getPolicy
// ---------------------------------------------------------------------------

describe("getPolicy", () => {
  beforeEach(resetMocks);

  it("returns validation error for missing id", async () => {
    const result = await getPolicy({} as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid UUID", async () => {
    const result = await getPolicy({ id: "not-a-uuid" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await getPolicy({ id: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when lacking permission", async () => {
    authMode.current = "forbidden";
    const result = await getPolicy({ id: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("throws error when policy not found", async () => {
    mockSelectSequence(mockDb, []);
    const result = await getPolicy({ id: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Policy not found");
  });

  it("returns policy when found", async () => {
    mockSelectSequence(mockDb, [fakePolicy]);
    const result = await getPolicy({ id: validUuid });
    expect(result.success).toBe(true);
    expect(result.data).toEqual(fakePolicy);
  });
});

// ---------------------------------------------------------------------------
// listPolicies
// ---------------------------------------------------------------------------

describe("listPolicies", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await listPolicies({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when lacking permission", async () => {
    authMode.current = "forbidden";
    const result = await listPolicies({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("returns empty list with pagination", async () => {
    mockSelectSequence(mockDb, [], [{ count: 0 }]);
    const result = await listPolicies({});
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ data: [], pagination: { total: 0, hasMore: false } });
  });

  it("returns policies with pagination metadata", async () => {
    mockSelectSequence(mockDb, [fakePolicy, { ...fakePolicy, id: validUuid2 }], [{ count: 5 }]);
    const result = await listPolicies({ limit: 2, offset: 0 });
    expect(result.success).toBe(true);
    expect(result.data?.data).toHaveLength(2);
    expect(result.data?.pagination.total).toBe(5);
    expect(result.data?.pagination.hasMore).toBe(true);
  });

  it("returns hasMore false at end of results", async () => {
    mockSelectSequence(mockDb, [fakePolicy], [{ count: 1 }]);
    const result = await listPolicies({ limit: 20, offset: 0 });
    expect(result.success).toBe(true);
    expect(result.data?.pagination.hasMore).toBe(false);
  });

  it("applies search filter", async () => {
    mockSelectSequence(mockDb, [], [{ count: 0 }]);
    const result = await listPolicies({ search: "annual" });
    expect(result.success).toBe(true);
  });

  it("applies policyType filter", async () => {
    mockSelectSequence(mockDb, [], [{ count: 0 }]);
    const result = await listPolicies({ policyType: "vacation" });
    expect(result.success).toBe(true);
  });

  it("applies isActive filter", async () => {
    mockSelectSequence(mockDb, [], [{ count: 0 }]);
    const result = await listPolicies({ isActive: true });
    expect(result.success).toBe(true);
  });

  it("applies sorting", async () => {
    mockSelectSequence(mockDb, [], [{ count: 0 }]);
    const result = await listPolicies({ sortBy: "name", sortOrder: "desc" });
    expect(result.success).toBe(true);
  });

  it("returns validation error for limit exceeding max", async () => {
    const result = await listPolicies({ limit: 200 });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });
});
