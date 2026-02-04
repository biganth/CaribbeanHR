import { describe, it, expect, beforeEach, vi } from "vitest";
import type { AuthContext } from "@poultry-pro/auth";
import {
  mockSelectSequence,
  mockInsertResult,
  mockUpdateResult,
  resetMockDb,
} from "../../../test-utils";

// ---------------------------------------------------------------------------
// Hoisted mocks — must be synchronous for vi.mock factory access
// ---------------------------------------------------------------------------

const { mockDb, mockWithAuth, mockRevalidatePath, authMode, fakeCtx, drizzleOps } =
  vi.hoisted(() => {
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
        return async (input: TIn) => {
          const start = performance.now();
          if (authMode.current === "unauthorized") {
            return { success: false, error: "Unauthorized", metadata: { executionTimeMs: performance.now() - start } };
          }
          if (authMode.current === "forbidden") {
            return { success: false, error: "Forbidden", metadata: { executionTimeMs: performance.now() - start } };
          }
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
      for (const m of [
        "from", "where", "orderBy", "limit", "offset",
        "leftJoin", "innerJoin", "rightJoin", "fullJoin",
        "set", "values", "onConflictDoUpdate", "onConflictDoNothing",
        "groupBy", "having",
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

    const mockDb: Record<string, any> = {
      select: vi.fn(() => createChain()),
      insert: vi.fn(() => createChain()),
      update: vi.fn(() => createChain()),
      delete: vi.fn(() => createChain()),
      execute: vi.fn().mockResolvedValue([]),
      _createChain: createChain,
      transaction: vi.fn(async (callback: (tx: any) => Promise<any>) => callback(mockDb)),
    };

    // Drizzle operators inline for vi.mock factory
    const drizzleOps = {
      eq: vi.fn((...args: unknown[]) => ({ type: "eq", args })),
      and: vi.fn((...args: unknown[]) => ({ type: "and", args })),
      or: vi.fn((...args: unknown[]) => ({ type: "or", args })),
      isNull: vi.fn((col: unknown) => ({ type: "isNull", col })),
      ilike: vi.fn((...args: unknown[]) => ({ type: "ilike", args })),
      asc: vi.fn((col: unknown) => ({ type: "asc", col })),
      desc: vi.fn((col: unknown) => ({ type: "desc", col })),
      ne: vi.fn((...args: unknown[]) => ({ type: "ne", args })),
      gte: vi.fn((...args: unknown[]) => ({ type: "gte", args })),
      lte: vi.fn((...args: unknown[]) => ({ type: "lte", args })),
      aliasedTable: vi.fn((_table: unknown, aliasName: string) =>
        new Proxy({}, { get: (_t, prop) => `${aliasName}_${String(prop)}` }),
      ),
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
  timeOffRequests: {
    id: "id", employeeId: "employee_id", policyId: "policy_id",
    startDate: "start_date", endDate: "end_date", startHalf: "start_half",
    endHalf: "end_half", totalDays: "total_days", status: "status",
    employeeNotes: "employee_notes", approverNotes: "approver_notes",
    approverId: "approver_id", approvedAt: "approved_at", deniedAt: "denied_at",
    cancelledAt: "cancelled_at", cancelledBy: "cancelled_by",
    cancellationReason: "cancellation_reason", orgId: "org_id",
    createdAt: "created_at", updatedAt: "updated_at",
  },
  timeOffPolicies: {
    id: "id", orgId: "org_id", name: "name", code: "code",
    isActive: "is_active", colorHex: "color_hex", policyType: "policy_type",
    deletedAt: "deleted_at",
  },
  timeOffBalances: {
    id: "id", employeeId: "employee_id", policyId: "policy_id",
    balanceYear: "balance_year", openingBalance: "opening_balance",
    accrued: "accrued", used: "used", pending: "pending",
    adjustment: "adjustment", carryoverFromPrevious: "carryover_from_previous",
    carryoverExpired: "carryover_expired", orgId: "org_id",
  },
  timeOffApprovalHistory: {
    id: "id", requestId: "request_id", action: "action",
    actorId: "actor_id", notes: "notes", createdAt: "created_at",
  },
  timeOffCalendar: {
    id: "id", employeeId: "employee_id", requestId: "request_id",
    policyId: "policy_id", publicHolidayId: "public_holiday_id",
    date: "date", dayPortion: "day_portion", isPublicHoliday: "is_public_holiday",
    orgId: "org_id",
  },
  employees: {
    id: "id", firstName: "first_name", lastName: "last_name",
    reportsTo: "reports_to", departmentId: "department_id",
    orgId: "org_id", deletedAt: "deleted_at",
  },
  notifications: {
    id: "id", recipientId: "recipient_id", type: "type",
    title: "title", message: "message", actionUrl: "action_url",
    entityType: "entity_type", entityId: "entity_id",
    orgId: "org_id", createdBy: "created_by",
  },
}));

vi.mock("drizzle-orm", () => drizzleOps);

// ---------------------------------------------------------------------------
// Imports (after mocks)
// ---------------------------------------------------------------------------

import { createRequest } from "../actions/create-request";
import { updateRequestStatus } from "../actions/update-request-status";
import { getRequest } from "../actions/get-request";
import { listRequests } from "../actions/list-requests";

// ---------------------------------------------------------------------------
// Helpers — use centralized utilities where possible
// ---------------------------------------------------------------------------

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockReset();
  authMode.current = "success";
}

// ---------------------------------------------------------------------------
// Test data
// ---------------------------------------------------------------------------

const validUuid = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";
const validUuid2 = "b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e";
const validUuid3 = "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f";
const validUuid4 = "d4e5f6a7-b8c9-4d0e-1f2a-3b4c5d6e7f80";

const validCreateRequestInput = {
  employeeId: validUuid,
  policyId: validUuid2,
  startDate: "2026-03-01",
  endDate: "2026-03-05",
  startHalf: "full" as const,
  endHalf: "full" as const,
  totalDays: "5",
  employeeNotes: "Family vacation",
};

const fakePolicy = { id: validUuid2, isActive: true };
const fakePolicyInactive = { id: validUuid2, isActive: false };

const fakeBalance = {
  id: validUuid3,
  openingBalance: "20.00",
  accrued: "5.00",
  used: "3.00",
  pending: "2.00",
  adjustment: "0.00",
  carryoverFromPrevious: "0.00",
  carryoverExpired: "0.00",
};

const fakeEmployee = { firstName: "Jane", lastName: "Doe", reportsTo: validUuid4 };
const fakeEmployeeNoManager = { firstName: "Jane", lastName: "Doe", reportsTo: null };

const fakeRequest = {
  id: validUuid, employeeId: validUuid, policyId: validUuid2,
  startDate: "2026-03-01", endDate: "2026-03-05",
  startHalf: "full", endHalf: "full", totalDays: "5",
  status: "pending", employeeNotes: "Family vacation", orgId: "org-456",
};

const fakeApprovedRequest = { ...fakeRequest, status: "approved" };

// ---------------------------------------------------------------------------
// createRequest
// ---------------------------------------------------------------------------

describe("createRequest", () => {
  beforeEach(resetMocks);

  it("returns validation error for missing required fields", async () => {
    const result = await createRequest({} as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid UUID", async () => {
    const result = await createRequest({ ...validCreateRequestInput, employeeId: "not-a-uuid" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid date format", async () => {
    const result = await createRequest({ ...validCreateRequestInput, startDate: "03-01-2026" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid totalDays format", async () => {
    const result = await createRequest({ ...validCreateRequestInput, totalDays: "abc" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await createRequest(validCreateRequestInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when lacking permission", async () => {
    authMode.current = "forbidden";
    const result = await createRequest(validCreateRequestInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("throws error when policy not found", async () => {
    mockSelectSequence(mockDb, []);
    const result = await createRequest(validCreateRequestInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Time-off policy not found");
  });

  it("throws error when policy is not active", async () => {
    mockSelectSequence(mockDb, [fakePolicyInactive]);
    const result = await createRequest(validCreateRequestInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Time-off policy is not active");
  });

  it("throws error when no balance record found", async () => {
    mockSelectSequence(mockDb, [fakePolicy], []);
    const result = await createRequest(validCreateRequestInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("No balance record found for this employee and policy");
  });

  it("throws error when insufficient balance", async () => {
    const lowBalance = { ...fakeBalance, openingBalance: "2.00", accrued: "0.00", used: "0.00", pending: "0.00" };
    mockSelectSequence(mockDb, [fakePolicy], [lowBalance]);
    const result = await createRequest(validCreateRequestInput);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Insufficient balance");
  });

  it("throws error when employee not found", async () => {
    mockSelectSequence(mockDb, [fakePolicy], [fakeBalance], []);
    const result = await createRequest(validCreateRequestInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Employee not found");
  });

  it("creates request and sends manager notification", async () => {
    const createdRequest = { id: "new-req-id", ...validCreateRequestInput, status: "pending" };
    mockSelectSequence(mockDb, [fakePolicy], [fakeBalance], [fakeEmployee]);
    mockInsertResult(mockDb, [createdRequest]);

    const result = await createRequest(validCreateRequestInput);
    expect(result.success).toBe(true);
    expect(result.data).toEqual(createdRequest);
    expect(mockDb.transaction).toHaveBeenCalledTimes(1);
    expect(mockDb.insert).toHaveBeenCalled();
  });

  it("creates request without notification when no manager", async () => {
    const createdRequest = { id: "new-req-id", ...validCreateRequestInput, status: "pending" };
    mockSelectSequence(mockDb, [fakePolicy], [fakeBalance], [fakeEmployeeNoManager]);
    mockInsertResult(mockDb, [createdRequest]);

    const result = await createRequest(validCreateRequestInput);
    expect(result.success).toBe(true);
    expect(result.data).toEqual(createdRequest);
    expect(mockDb.transaction).toHaveBeenCalledTimes(1);
  });

  it("succeeds when balance exactly equals requested days", async () => {
    const exactBalance = {
      ...fakeBalance, openingBalance: "5.00", accrued: "0.00", used: "0.00",
      pending: "0.00", adjustment: "0.00", carryoverFromPrevious: "0.00", carryoverExpired: "0.00",
    };
    mockSelectSequence(mockDb, [fakePolicy], [exactBalance], [fakeEmployee]);
    mockInsertResult(mockDb, [{ id: "new-req-id", status: "pending" }]);

    const result = await createRequest(validCreateRequestInput);
    expect(result.success).toBe(true);
  });

  it("includes carryover and adjustment in balance calculation", async () => {
    // openingBalance(1) + accrued(1) + adjustment(2) + carryover(2) - used(0) - pending(0) - expired(1) = 5
    const balanceWithExtras = {
      ...fakeBalance, openingBalance: "1.00", accrued: "1.00", used: "0.00",
      pending: "0.00", adjustment: "2.00", carryoverFromPrevious: "2.00", carryoverExpired: "1.00",
    };
    mockSelectSequence(mockDb, [fakePolicy], [balanceWithExtras], [fakeEmployee]);
    mockInsertResult(mockDb, [{ id: "new-req-id", status: "pending" }]);

    const result = await createRequest(validCreateRequestInput);
    expect(result.success).toBe(true);
  });

  it("handles half-day totalDays calculation", async () => {
    const halfDayInput = {
      ...validCreateRequestInput, startHalf: "second_half" as const,
      endHalf: "full" as const, totalDays: "4.5",
    };
    mockSelectSequence(mockDb, [fakePolicy], [fakeBalance], [fakeEmployee]);
    mockInsertResult(mockDb, [{ id: "new-req-id", status: "pending" }]);

    const result = await createRequest(halfDayInput);
    expect(result.success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// updateRequestStatus
// ---------------------------------------------------------------------------

describe("updateRequestStatus", () => {
  beforeEach(resetMocks);

  it("returns validation error for missing id", async () => {
    const result = await updateRequestStatus({ status: "approved" } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid status value", async () => {
    const result = await updateRequestStatus({ id: validUuid, status: "invalid_status" as any });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await updateRequestStatus({ id: validUuid, status: "approved" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when lacking permission", async () => {
    authMode.current = "forbidden";
    const result = await updateRequestStatus({ id: validUuid, status: "approved" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("throws error when request not found", async () => {
    mockSelectSequence(mockDb, []);
    const result = await updateRequestStatus({ id: validUuid, status: "approved" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Time-off request not found");
  });

  it("throws error when balance record not found", async () => {
    mockSelectSequence(mockDb, [fakeRequest], [fakeEmployee], []);
    const result = await updateRequestStatus({ id: validUuid, status: "approved" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Balance record not found");
  });

  // --- APPROVE ---

  it("approves a pending request — moves pending→used, creates calendar, sends notification", async () => {
    const updatedReq = { ...fakeRequest, status: "approved" };
    mockSelectSequence(mockDb, [fakeRequest], [fakeEmployee], [fakeBalance]);
    mockUpdateResult(mockDb, [updatedReq]);

    const result = await updateRequestStatus({ id: validUuid, status: "approved", notes: "Enjoy your vacation" });
    expect(result.success).toBe(true);
    expect(result.data).toEqual(updatedReq);
    expect(mockDb.transaction).toHaveBeenCalledTimes(1);
    expect(mockDb.update).toHaveBeenCalled();
    expect(mockDb.insert).toHaveBeenCalled();
  });

  it("rejects approving a non-pending request", async () => {
    mockSelectSequence(mockDb, [fakeApprovedRequest], [fakeEmployee], [fakeBalance]);
    const result = await updateRequestStatus({ id: validUuid, status: "approved" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Only pending requests can be approved");
  });

  // --- DENY ---

  it("denies a pending request — decreases pending, sends notification", async () => {
    const updatedReq = { ...fakeRequest, status: "denied" };
    mockSelectSequence(mockDb, [fakeRequest], [fakeEmployee], [fakeBalance]);
    mockUpdateResult(mockDb, [updatedReq]);

    const result = await updateRequestStatus({ id: validUuid, status: "denied", notes: "Staffing shortage" });
    expect(result.success).toBe(true);
    expect(result.data).toEqual(updatedReq);
    expect(mockDb.transaction).toHaveBeenCalledTimes(1);
  });

  it("rejects denying a non-pending request", async () => {
    mockSelectSequence(mockDb, [fakeApprovedRequest], [fakeEmployee], [fakeBalance]);
    const result = await updateRequestStatus({ id: validUuid, status: "denied" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Only pending requests can be denied");
  });

  // --- WITHDRAW ---

  it("withdraws a pending request — decreases pending balance", async () => {
    const updatedReq = { ...fakeRequest, status: "withdrawn" };
    mockSelectSequence(mockDb, [fakeRequest], [fakeEmployee], [fakeBalance]);
    mockUpdateResult(mockDb, [updatedReq]);

    const result = await updateRequestStatus({ id: validUuid, status: "withdrawn" });
    expect(result.success).toBe(true);
    expect(result.data).toEqual(updatedReq);
    expect(mockDb.transaction).toHaveBeenCalledTimes(1);
  });

  it("rejects withdrawing a non-pending request", async () => {
    mockSelectSequence(mockDb, [fakeApprovedRequest], [fakeEmployee], [fakeBalance]);
    const result = await updateRequestStatus({ id: validUuid, status: "withdrawn" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Only pending requests can be withdrawn");
  });

  // --- CANCEL ---

  it("cancels an approved request — decreases used, deletes calendar, notifies manager", async () => {
    const updatedReq = { ...fakeApprovedRequest, status: "cancelled" };
    mockSelectSequence(mockDb, [fakeApprovedRequest], [fakeEmployee], [fakeBalance]);
    mockUpdateResult(mockDb, [updatedReq]);

    const result = await updateRequestStatus({ id: validUuid, status: "cancelled", notes: "Plans changed" });
    expect(result.success).toBe(true);
    expect(result.data).toEqual(updatedReq);
    expect(mockDb.transaction).toHaveBeenCalledTimes(1);
    expect(mockDb.delete).toHaveBeenCalled();
  });

  it("cancels an approved request — no notification when no manager", async () => {
    const updatedReq = { ...fakeApprovedRequest, status: "cancelled" };
    mockSelectSequence(mockDb, [fakeApprovedRequest], [fakeEmployeeNoManager], [fakeBalance]);
    mockUpdateResult(mockDb, [updatedReq]);

    const result = await updateRequestStatus({ id: validUuid, status: "cancelled", notes: "Plans changed" });
    expect(result.success).toBe(true);
    expect(mockDb.delete).toHaveBeenCalled();
  });

  it("rejects cancelling a non-approved request", async () => {
    mockSelectSequence(mockDb, [fakeRequest], [fakeEmployee], [fakeBalance]);
    const result = await updateRequestStatus({ id: validUuid, status: "cancelled" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Only approved requests can be cancelled");
  });

  it("rejects invalid status transition (draft)", async () => {
    mockSelectSequence(mockDb, [fakeRequest], [fakeEmployee], [fakeBalance]);
    const result = await updateRequestStatus({ id: validUuid, status: "draft" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Invalid status transition: draft");
  });
});

// ---------------------------------------------------------------------------
// getRequest
// ---------------------------------------------------------------------------

describe("getRequest", () => {
  beforeEach(resetMocks);

  it("returns validation error for missing id", async () => {
    const result = await getRequest({} as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns validation error for invalid UUID", async () => {
    const result = await getRequest({ id: "not-a-uuid" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await getRequest({ id: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when lacking permission", async () => {
    authMode.current = "forbidden";
    const result = await getRequest({ id: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("throws error when request not found", async () => {
    mockSelectSequence(mockDb, []);
    const result = await getRequest({ id: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Time-off request not found");
  });

  it("returns request with joined data and approval history", async () => {
    const row = {
      request: fakeRequest,
      employeeFirstName: "Jane", employeeLastName: "Doe",
      policyName: "Annual Leave", policyColorHex: "#3B82F6",
      approverFirstName: "Bob", approverLastName: "Manager",
    };
    const historyRecords = [{ id: "h1", action: "submitted", createdAt: new Date() }];
    mockSelectSequence(mockDb, [row], historyRecords);

    const result = await getRequest({ id: validUuid });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      ...fakeRequest,
      employeeFirstName: "Jane", employeeLastName: "Doe",
      policyName: "Annual Leave", approverName: "Bob Manager",
      approvalHistory: historyRecords,
    });
  });

  it("returns null approverName when no approver", async () => {
    const row = {
      request: fakeRequest,
      employeeFirstName: "Jane", employeeLastName: "Doe",
      policyName: "Annual Leave", policyColorHex: "#3B82F6",
      approverFirstName: null, approverLastName: null,
    };
    mockSelectSequence(mockDb, [row], []);
    const result = await getRequest({ id: validUuid });
    expect(result.success).toBe(true);
    expect(result.data?.approverName).toBeNull();
  });

  it("returns empty approval history when no records", async () => {
    const row = {
      request: fakeRequest,
      employeeFirstName: "Jane", employeeLastName: "Doe",
      policyName: "Annual Leave", policyColorHex: "#3B82F6",
      approverFirstName: null, approverLastName: null,
    };
    mockSelectSequence(mockDb, [row], []);
    const result = await getRequest({ id: validUuid });
    expect(result.success).toBe(true);
    expect(result.data?.approvalHistory).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// listRequests
// ---------------------------------------------------------------------------

describe("listRequests", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await listRequests({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when lacking permission", async () => {
    authMode.current = "forbidden";
    const result = await listRequests({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("returns empty list with pagination", async () => {
    mockSelectSequence(mockDb, [], [{ count: 0 }]);
    const result = await listRequests({});
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ data: [], pagination: { total: 0, hasMore: false } });
  });

  it("returns requests with pagination metadata", async () => {
    mockSelectSequence(mockDb,
      [{ id: "r1", status: "pending" }, { id: "r2", status: "approved" }],
      [{ count: 10 }],
    );
    const result = await listRequests({ limit: 2, offset: 0 });
    expect(result.success).toBe(true);
    expect(result.data?.data).toHaveLength(2);
    expect(result.data?.pagination.total).toBe(10);
    expect(result.data?.pagination.hasMore).toBe(true);
  });

  it("returns hasMore false when at end of results", async () => {
    mockSelectSequence(mockDb, [{ id: "r1" }], [{ count: 1 }]);
    const result = await listRequests({ limit: 20, offset: 0 });
    expect(result.success).toBe(true);
    expect(result.data?.pagination.hasMore).toBe(false);
  });

  it("applies filters (employeeId, status, date range)", async () => {
    mockSelectSequence(mockDb, [], [{ count: 0 }]);
    const result = await listRequests({
      employeeId: validUuid, status: "pending",
      startDate: "2026-01-01", endDate: "2026-12-31",
    });
    expect(result.success).toBe(true);
    expect(mockDb.select).toHaveBeenCalled();
  });

  it("applies policyId filter", async () => {
    mockSelectSequence(mockDb, [], [{ count: 0 }]);
    const result = await listRequests({ policyId: validUuid2 });
    expect(result.success).toBe(true);
    expect(mockDb.select).toHaveBeenCalled();
  });
});
