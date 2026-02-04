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
  departments: {
    id: "id",
    orgId: "org_id",
    name: "name",
    code: "code",
    description: "description",
    parentId: "parent_id",
    departmentHeadId: "department_head_id",
    costCenter: "cost_center",
    isActive: "is_active",
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
  },
  employees: {
    id: "id",
    orgId: "org_id",
    departmentId: "department_id",
    firstName: "first_name",
    lastName: "last_name",
    deletedAt: "deleted_at",
    employmentStatus: "employment_status",
  },
}));

vi.mock("drizzle-orm/pg-core", () => pgCoreMock);

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import { createDepartment } from "../actions/create-department";
import { getDepartment } from "../actions/get-department";
import { updateDepartment } from "../actions/update-department";
import { deleteDepartment } from "../actions/delete-department";
import { listDepartments } from "../actions/list-departments";
import { getDepartmentTree } from "../actions/get-department-tree";

// --- Helpers ---------------------------------------------------------

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

// --- Tests -----------------------------------------------------------

describe("createDepartment", () => {
  beforeEach(resetMocks);

  it("returns fieldErrors when validation fails", async () => {
    const result = await createDepartment({ name: "", code: "" } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
    expect(result.fieldErrors).toBeDefined();
  });

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await createDepartment({ name: "HR", code: "HR" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when missing permission", async () => {
    authMode.current = "forbidden";
    const result = await createDepartment({ name: "HR", code: "HR" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("rejects duplicate code within the same org", async () => {
    mockSelectSequence(mockDb, [{ id: "existing-dept" }]);

    const result = await createDepartment({
      name: "HR Department",
      code: "HR",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("code already exists");
  });

  it("creates department successfully", async () => {
    const newDept = {
      id: "dept-1",
      name: "Human Resources",
      code: "HR",
      orgId: "org-456",
    };

    // Duplicate check: empty; Insert: new dept
    mockSelectSequence(mockDb, []);
    mockInsertResult(mockDb, [newDept]);

    const result = await createDepartment({
      name: "Human Resources",
      code: "HR",
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(newDept);
  });

  it("validates parent department exists when parentId provided", async () => {
    // Duplicate check: empty; Parent check: empty (not found)
    mockSelectSequence(mockDb, [], []);

    const result = await createDepartment({
      name: "Sub-HR",
      code: "SUB-HR",
      parentId: "f1e2d3c4-b5a6-4978-8765-432109876543",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Parent department not found");
  });
});

describe("getDepartment", () => {
  beforeEach(resetMocks);

  it("returns fieldErrors for invalid UUID", async () => {
    const result = await getDepartment({ id: "not-a-uuid" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when department not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await getDepartment({
      id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("returns department with child and employee counts", async () => {
    const dept = {
      id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
      name: "HR",
      code: "HR",
      orgId: "org-456",
    };

    mockSelectSequence(mockDb, [dept], [{ count: 3 }], [{ count: 10 }]);

    const result = await getDepartment({
      id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.childDepartmentCount).toBe(3);
      expect(result.data.employeeCount).toBe(10);
    }
  });
});

describe("updateDepartment", () => {
  beforeEach(resetMocks);

  it("returns fieldErrors for invalid input", async () => {
    const result = await updateDepartment({ id: "not-a-uuid" } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when department not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await updateDepartment({
      id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
      name: "Updated",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("rejects duplicate code on update", async () => {
    const current = {
      id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
      code: "HR",
      parentId: null,
    };

    mockSelectSequence(mockDb, [current], [{ id: "other-dept" }]);

    const result = await updateDepartment({
      id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
      code: "SALES",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("code already exists");
  });

  it("prevents department from being its own parent", async () => {
    const deptId = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";
    mockSelectSequence(mockDb, [{ id: deptId, code: "HR", parentId: null }]);

    const result = await updateDepartment({ id: deptId, parentId: deptId });

    expect(result.success).toBe(false);
    expect(result.error).toContain("cannot be its own parent");
  });

  it("updates department successfully", async () => {
    const current = {
      id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
      code: "HR",
      parentId: null,
    };
    const updated = { ...current, name: "Human Resources Updated" };

    mockSelectSequence(mockDb, [current]);
    mockUpdateResult(mockDb, [updated]);

    const result = await updateDepartment({
      id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
      name: "Human Resources Updated",
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(updated);
  });
});

describe("deleteDepartment", () => {
  beforeEach(resetMocks);

  it("returns fieldErrors for invalid UUID", async () => {
    const result = await deleteDepartment({ id: "bad" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when department not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await deleteDepartment({
      id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("blocks delete when child departments exist", async () => {
    mockSelectSequence(mockDb, [{ id: "dept-1" }], [{ count: 2 }]);

    const result = await deleteDepartment({
      id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("child departments");
  });

  it("blocks delete when active employees exist", async () => {
    mockSelectSequence(mockDb, [{ id: "dept-1" }], [{ count: 0 }], [{ count: 5 }]);

    const result = await deleteDepartment({
      id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("active employees");
  });

  it("soft deletes successfully when no children or employees", async () => {
    const deleted = {
      id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
      deletedAt: new Date(),
    };

    mockSelectSequence(mockDb, [{ id: "dept-1" }], [{ count: 0 }], [{ count: 0 }]);
    mockUpdateResult(mockDb, [deleted]);

    const result = await deleteDepartment({
      id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(deleted);
  });
});

describe("listDepartments", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await listDepartments({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns flat list with pagination", async () => {
    // Mock data matching the enhanced SELECT shape (with joins)
    const rawRows = [
      {
        id: "1",
        name: "HR",
        code: "HR",
        description: null,
        parentId: null,
        parentName: null,
        departmentHeadId: null,
        headFirstName: null,
        headLastName: null,
        costCenter: null,
        isActive: true,
        employeeCount: 5,
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      },
      {
        id: "2",
        name: "Engineering",
        code: "ENG",
        description: "Engineering dept",
        parentId: null,
        parentName: null,
        departmentHeadId: "emp-1",
        headFirstName: "John",
        headLastName: "Doe",
        costCenter: "CC-200",
        isActive: true,
        employeeCount: 10,
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      },
    ];

    // Promise.all calls db.select() twice (data + count)
    mockSelectSequence(mockDb, rawRows, [{ count: 2 }]);

    const result = await listDepartments({ limit: 50, offset: 0 });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.data).toHaveLength(2);
      expect(result.data.data[0].name).toBe("HR");
      expect(result.data.data[0].headName).toBeNull();
      expect(result.data.data[1].name).toBe("Engineering");
      expect(result.data.data[1].headName).toBe("John Doe");
      expect(result.data.data[1].employeeCount).toBe(10);
      expect(result.data.pagination.total).toBe(2);
      expect(result.data.pagination.hasMore).toBe(false);
    }
  });
});

describe("getDepartmentTree", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await getDepartmentTree({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns a tree structure from flat CTE results", async () => {
    const flatResults = [
      {
        id: "dept-root",
        name: "Company",
        code: "COMP",
        description: null,
        parent_id: null,
        department_head_id: null,
        head_name: null,
        cost_center: null,
        is_active: true,
        employee_count: 0,
        depth: 0,
      },
      {
        id: "dept-hr",
        name: "HR",
        code: "HR",
        description: null,
        parent_id: "dept-root",
        department_head_id: null,
        head_name: null,
        cost_center: null,
        is_active: true,
        employee_count: 3,
        depth: 1,
      },
      {
        id: "dept-eng",
        name: "Engineering",
        code: "ENG",
        description: null,
        parent_id: "dept-root",
        department_head_id: "emp-1",
        head_name: "Jane Smith",
        cost_center: null,
        is_active: true,
        employee_count: 5,
        depth: 1,
      },
      {
        id: "dept-frontend",
        name: "Frontend",
        code: "FE",
        description: null,
        parent_id: "dept-eng",
        department_head_id: null,
        head_name: null,
        cost_center: null,
        is_active: true,
        employee_count: 2,
        depth: 2,
      },
    ];

    mockDb.execute.mockResolvedValueOnce(flatResults);

    const result = await getDepartmentTree({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toHaveLength(1);
      expect(result.data[0].name).toBe("Company");
      expect(result.data[0].children).toHaveLength(2);
      const eng = result.data[0].children.find(
        (c: any) => c.code === "ENG",
      );
      expect(eng?.children).toHaveLength(1);
      expect(eng?.children[0].name).toBe("Frontend");
    }
  });

  it("returns empty array when no departments exist", async () => {
    mockDb.execute.mockResolvedValueOnce([]);
    const result = await getDepartmentTree({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual([]);
    }
  });
});
