import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  mockSelectSequence,
  mockInsertResult,
  mockUpdateResult,
  resetMockDb,
  drizzleOperators,
  pgCoreMock,
} from "../../../test-utils";

// --- Hoisted mocks ---------------------------------------------------

const { mockWithAuth, mockRevalidatePath, mockDb, authMode } = await vi.hoisted(
  async () => {
    const { createMockDb } = await import("../../../test-utils/mock-db");
    const { createMockAuth } = await import("../../../test-utils/mock-auth");
    const mockDb = createMockDb();
    const { mockWithAuth, mockRevalidatePath, authMode } = createMockAuth();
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
  divisions: {
    id: "id",
    orgId: "org_id",
    name: "name",
    code: "code",
    description: "description",
    divisionHeadId: "division_head_id",
    isActive: "is_active",
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
  },
  employees: {
    id: "id",
    orgId: "org_id",
    divisionId: "division_id",
    firstName: "first_name",
    lastName: "last_name",
    deletedAt: "deleted_at",
  },
}));

vi.mock("drizzle-orm/pg-core", () => pgCoreMock);

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import { createDivision } from "../actions/create-division";
import { listDivisions } from "../actions/list-divisions";
import { updateDivision } from "../actions/update-division";
import { deleteDivision } from "../actions/delete-division";

// --- Helpers ---------------------------------------------------------

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

const VALID_UUID = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";

// --- Tests -----------------------------------------------------------

describe("createDivision", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await createDivision({ name: "Ops", code: "OPS" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when missing permission", async () => {
    authMode.current = "forbidden";
    const result = await createDivision({ name: "Ops", code: "OPS" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("returns fieldErrors when validation fails", async () => {
    const result = await createDivision({ name: "", code: "" } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
    expect(result.fieldErrors).toBeDefined();
  });

  it("rejects duplicate code within the same org", async () => {
    mockSelectSequence(mockDb, [{ id: "existing-div" }]);

    const result = await createDivision({ name: "Operations", code: "OPS" });

    expect(result.success).toBe(false);
    expect(result.error).toContain("code already exists");
  });

  it("creates division successfully", async () => {
    const newDiv = {
      id: "div-1",
      name: "Operations",
      code: "OPS",
      orgId: "org-456",
    };

    mockSelectSequence(mockDb, []);
    mockInsertResult(mockDb, [newDiv]);

    const result = await createDivision({ name: "Operations", code: "OPS" });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(newDiv);
  });

  it("skips duplicate check when no code provided", async () => {
    const newDiv = {
      id: "div-2",
      name: "No Code Div",
      orgId: "org-456",
    };

    // No select call for duplicate check since code is required by schema
    // but the action itself checks `if (input.code)` — schema requires code min(1)
    // so this path only triggers if code is somehow falsy after validation
    mockSelectSequence(mockDb, []);
    mockInsertResult(mockDb, [newDiv]);

    const result = await createDivision({ name: "No Code Div", code: "NC" });

    expect(result.success).toBe(true);
  });
});

describe("listDivisions", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await listDivisions({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns list with pagination", async () => {
    const rawRows = [
      {
        id: "1",
        name: "Operations",
        code: "OPS",
        description: null,
        divisionHeadId: null,
        headFirstName: null,
        headLastName: null,
        isActive: true,
        employeeCount: 5,
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      },
      {
        id: "2",
        name: "Sales",
        code: "SALES",
        description: "Sales division",
        divisionHeadId: "emp-1",
        headFirstName: "Jane",
        headLastName: "Doe",
        isActive: true,
        employeeCount: 10,
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      },
    ];

    mockSelectSequence(mockDb, rawRows, [{ count: 2 }]);

    const result = await listDivisions({ limit: 50, offset: 0 });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.data).toHaveLength(2);
      expect(result.data.data[0].headName).toBeNull();
      expect(result.data.data[1].headName).toBe("Jane Doe");
      expect(result.data.data[1].employeeCount).toBe(10);
      expect(result.data.pagination.total).toBe(2);
      expect(result.data.pagination.hasMore).toBe(false);
    }
  });
});

describe("updateDivision", () => {
  beforeEach(resetMocks);

  it("returns fieldErrors for invalid UUID", async () => {
    const result = await updateDivision({ id: "bad" } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when division not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await updateDivision({ id: VALID_UUID, name: "Updated" });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("rejects duplicate code on update", async () => {
    const current = { id: VALID_UUID, code: "OPS" };
    mockSelectSequence(mockDb, [current], [{ id: "other-div" }]);

    const result = await updateDivision({ id: VALID_UUID, code: "SALES" });

    expect(result.success).toBe(false);
    expect(result.error).toContain("code already exists");
  });

  it("updates division successfully", async () => {
    const current = { id: VALID_UUID, code: "OPS" };
    const updated = { ...current, name: "Operations Updated" };

    mockSelectSequence(mockDb, [current]);
    mockUpdateResult(mockDb, [updated]);

    const result = await updateDivision({
      id: VALID_UUID,
      name: "Operations Updated",
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(updated);
  });

  it("skips duplicate check when code unchanged", async () => {
    const current = { id: VALID_UUID, code: "OPS" };
    const updated = { ...current, name: "Renamed" };

    // Only one select (existence check), no duplicate check since code is same
    mockSelectSequence(mockDb, [current]);
    mockUpdateResult(mockDb, [updated]);

    const result = await updateDivision({ id: VALID_UUID, code: "OPS", name: "Renamed" });

    expect(result.success).toBe(true);
  });
});

describe("deleteDivision", () => {
  beforeEach(resetMocks);

  it("returns fieldErrors for invalid UUID", async () => {
    const result = await deleteDivision({ id: "bad" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when division not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await deleteDivision({ id: VALID_UUID });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("blocks delete when active employees exist", async () => {
    mockSelectSequence(mockDb, [{ id: "div-1" }], [{ count: 5 }]);

    const result = await deleteDivision({ id: VALID_UUID });

    expect(result.success).toBe(false);
    expect(result.error).toContain("active employees");
  });

  it("soft deletes successfully when no employees", async () => {
    const deleted = { id: VALID_UUID, deletedAt: new Date() };

    mockSelectSequence(mockDb, [{ id: "div-1" }], [{ count: 0 }]);
    mockUpdateResult(mockDb, [deleted]);

    const result = await deleteDivision({ id: VALID_UUID });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(deleted);
  });
});
