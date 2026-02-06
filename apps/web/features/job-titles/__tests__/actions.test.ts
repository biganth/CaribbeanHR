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
  jobTitles: {
    id: "id",
    orgId: "org_id",
    title: "title",
    description: "description",
    payGrade: "pay_grade",
    minSalary: "min_salary",
    maxSalary: "max_salary",
    currency: "currency",
    departmentId: "department_id",
    isActive: "is_active",
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
  },
  departments: {
    id: "id",
    name: "name",
    orgId: "org_id",
  },
  employees: {
    id: "id",
    orgId: "org_id",
    jobTitleId: "job_title_id",
    firstName: "first_name",
    lastName: "last_name",
    deletedAt: "deleted_at",
  },
}));

vi.mock("drizzle-orm/pg-core", () => pgCoreMock);

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import { createJobTitle } from "../actions/create-job-title";
import { listJobTitles } from "../actions/list-job-titles";
import { updateJobTitle } from "../actions/update-job-title";
import { deleteJobTitle } from "../actions/delete-job-title";

// --- Helpers ---------------------------------------------------------

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

const VALID_UUID = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";

// --- Tests -----------------------------------------------------------

describe("createJobTitle", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await createJobTitle({
      title: "Developer",
      minSalary: "50000.00",
      maxSalary: "80000.00",
    });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when missing permission", async () => {
    authMode.current = "forbidden";
    const result = await createJobTitle({
      title: "Developer",
      minSalary: "50000.00",
      maxSalary: "80000.00",
    });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("returns fieldErrors when validation fails", async () => {
    const result = await createJobTitle({ title: "", minSalary: "", maxSalary: "" } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
    expect(result.fieldErrors).toBeDefined();
  });

  it("rejects duplicate title within the same org", async () => {
    mockSelectSequence(mockDb, [{ id: "existing-jt" }]);

    const result = await createJobTitle({
      title: "Developer",
      minSalary: "50000.00",
      maxSalary: "80000.00",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("already exists");
  });

  it("creates job title successfully", async () => {
    const newJt = {
      id: "jt-1",
      title: "Developer",
      minSalary: "50000.00",
      maxSalary: "80000.00",
      orgId: "org-456",
    };

    mockSelectSequence(mockDb, []);
    mockInsertResult(mockDb, [newJt]);

    const result = await createJobTitle({
      title: "Developer",
      minSalary: "50000.00",
      maxSalary: "80000.00",
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(newJt);
  });
});

describe("listJobTitles", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await listJobTitles({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns list with pagination", async () => {
    const rawRows = [
      {
        id: "1",
        title: "Developer",
        description: null,
        payGrade: "Grade 5",
        minSalary: "50000.00",
        maxSalary: "80000.00",
        currency: "BBD",
        departmentId: null,
        departmentName: null,
        isActive: true,
        employeeCount: 5,
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      },
      {
        id: "2",
        title: "Manager",
        description: "Team manager",
        payGrade: "Grade 7",
        minSalary: "80000.00",
        maxSalary: "120000.00",
        currency: "BBD",
        departmentId: "dept-1",
        departmentName: "Engineering",
        isActive: true,
        employeeCount: 2,
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      },
    ];

    mockSelectSequence(mockDb, rawRows, [{ count: 2 }]);

    const result = await listJobTitles({ limit: 50, offset: 0 });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.data).toHaveLength(2);
      expect(result.data.data[0].title).toBe("Developer");
      expect(result.data.data[1].departmentName).toBe("Engineering");
      expect(result.data.pagination.total).toBe(2);
      expect(result.data.pagination.hasMore).toBe(false);
    }
  });
});

describe("updateJobTitle", () => {
  beforeEach(resetMocks);

  it("returns fieldErrors for invalid UUID", async () => {
    const result = await updateJobTitle({ id: "bad" } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when job title not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await updateJobTitle({ id: VALID_UUID, title: "Updated" });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("rejects duplicate title on update", async () => {
    const current = { id: VALID_UUID, title: "Developer" };
    mockSelectSequence(mockDb, [current], [{ id: "other-jt" }]);

    const result = await updateJobTitle({ id: VALID_UUID, title: "Manager" });

    expect(result.success).toBe(false);
    expect(result.error).toContain("already exists");
  });

  it("updates job title successfully", async () => {
    const current = { id: VALID_UUID, title: "Developer" };
    const updated = { ...current, title: "Senior Developer" };

    mockSelectSequence(mockDb, [current]);
    mockUpdateResult(mockDb, [updated]);

    const result = await updateJobTitle({
      id: VALID_UUID,
      title: "Senior Developer",
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(updated);
  });

  it("skips duplicate check when title unchanged", async () => {
    const current = { id: VALID_UUID, title: "Developer" };
    const updated = { ...current, payGrade: "Grade 6" };

    mockSelectSequence(mockDb, [current]);
    mockUpdateResult(mockDb, [updated]);

    const result = await updateJobTitle({
      id: VALID_UUID,
      title: "Developer",
      payGrade: "Grade 6",
    });

    expect(result.success).toBe(true);
  });
});

describe("deleteJobTitle", () => {
  beforeEach(resetMocks);

  it("returns fieldErrors for invalid UUID", async () => {
    const result = await deleteJobTitle({ id: "bad" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when job title not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await deleteJobTitle({ id: VALID_UUID });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("blocks delete when active employees exist", async () => {
    mockSelectSequence(mockDb, [{ id: "jt-1" }], [{ count: 5 }]);

    const result = await deleteJobTitle({ id: VALID_UUID });

    expect(result.success).toBe(false);
    expect(result.error).toContain("active employees");
  });

  it("soft deletes successfully when no employees", async () => {
    const deleted = { id: VALID_UUID, deletedAt: new Date() };

    mockSelectSequence(mockDb, [{ id: "jt-1" }], [{ count: 0 }]);
    mockUpdateResult(mockDb, [deleted]);

    const result = await deleteJobTitle({ id: VALID_UUID });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(deleted);
  });
});
