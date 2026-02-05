import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  mockSelectSequence,
  createChain,
  drizzleOperators,
} from "../../../test-utils";

// --- Hoisted mocks ---------------------------------------------------

const { mockWithAuth, mockRevalidatePath, mockDb, authMode } =
  await vi.hoisted(async () => {
    const { createMockDb } = await import("../../../test-utils/mock-db");
    const { createMockAuth } = await import("../../../test-utils/mock-auth");
    const mockDb = createMockDb();
    // Add selectDistinct support
    mockDb.selectDistinct = vi.fn(() => createChain());
    const { mockWithAuth, mockRevalidatePath, authMode, fakeCtx } =
      createMockAuth();
    return { mockWithAuth, mockRevalidatePath, mockDb, authMode, fakeCtx };
  });

// --- vi.mock calls ---------------------------------------------------

vi.mock("@poultry-pro/auth", () => ({
  withAuth: mockWithAuth,
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@poultry-pro/db", () => ({
  db: mockDb,
  auditLog: {
    id: "id",
    orgId: "org_id",
    tableName: "table_name",
    action: "action",
    recordId: "record_id",
    oldData: "old_data",
    newData: "new_data",
    changedBy: "changed_by",
    createdAt: "created_at",
  },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import { listAuditLogs } from "../actions/list-audit-logs";

// --- Helpers ---------------------------------------------------------

function resetMocks() {
  mockDb.select.mockReset();
  mockDb.insert.mockReset();
  mockDb.update.mockReset();
  mockDb.delete.mockReset();
  mockDb.execute.mockReset();
  mockDb.transaction.mockReset();
  mockDb.selectDistinct.mockReset();
  mockDb.select.mockImplementation(() => createChain());
  mockDb.insert.mockImplementation(() => createChain());
  mockDb.update.mockImplementation(() => createChain());
  mockDb.delete.mockImplementation(() => createChain());
  mockDb.selectDistinct.mockImplementation(() => createChain());
  mockDb.execute.mockResolvedValue([]);
  mockDb.transaction.mockImplementation(
    async (callback: (tx: any) => Promise<any>) => callback(mockDb),
  );

  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

const fakeLog = {
  id: "log-1",
  orgId: "org-456",
  tableName: "hr_employees",
  action: "UPDATE",
  recordId: "emp-1",
  oldData: { status: "active" },
  newData: { status: "terminated" },
  changedBy: "user-123",
  createdAt: new Date("2026-01-15"),
};

// --- Tests -----------------------------------------------------------

describe("listAuditLogs", () => {
  beforeEach(resetMocks);

  it("returns paginated audit logs with table names", async () => {
    // Promise.all: [data select, count select], then selectDistinct for tableNames
    mockSelectSequence(mockDb, [fakeLog], [{ count: 1 }]);
    mockDb.selectDistinct.mockReturnValueOnce(
      createChain([{ tableName: "hr_employees" }, { tableName: "hr_departments" }]),
    );

    const result = await listAuditLogs({ limit: 50, offset: 0 });

    expect(result.success).toBe(true);
    expect(result.data!.data).toHaveLength(1);
    expect(result.data!.pagination.total).toBe(1);
    expect(result.data!.tableNames).toEqual(["hr_employees", "hr_departments"]);
  });

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await listAuditLogs({ limit: 50, offset: 0 });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden for non-admin users", async () => {
    authMode.current = "forbidden";
    const result = await listAuditLogs({ limit: 50, offset: 0 });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });
});
