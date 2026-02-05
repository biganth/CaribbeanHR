import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  mockSelectSequence,
  mockInsertResult,
  mockUpdateResult,
  resetMockDb,
  drizzleOperators,
} from "../../../test-utils";

// --- Hoisted mocks ---------------------------------------------------

const { mockWithAuth, mockRevalidatePath, mockDb, authMode, fakeCtx } =
  await vi.hoisted(async () => {
    const { createMockDb } = await import("../../../test-utils/mock-db");
    const { createMockAuth } = await import("../../../test-utils/mock-auth");
    const mockDb = createMockDb();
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
  companyResources: {
    id: "id",
    orgId: "org_id",
    title: "title",
    description: "description",
    url: "url",
    category: "category",
    icon: "icon",
    visibility: "visibility",
    visibleToDepartments: "visible_to_departments",
    visibleToRoles: "visible_to_roles",
    displayOrder: "display_order",
    isFeatured: "is_featured",
    isActive: "is_active",
    createdAt: "created_at",
    updatedAt: "updated_at",
  },
  employees: {
    id: "id",
    orgId: "org_id",
    departmentId: "department_id",
  },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import {
  listResources,
  listPortalResources,
  getResource,
  createResource,
  updateResource,
  deleteResource,
} from "../actions/resources";

// --- Helpers ---------------------------------------------------------

const UUID1 = "00000000-0000-4000-8000-000000000001";
const UUID2 = "00000000-0000-4000-8000-000000000002";
const DEPT_UUID = "00000000-0000-4000-8000-000000000010";
const DEPT_UUID2 = "00000000-0000-4000-8000-000000000011";

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

const fakeResource = {
  id: UUID1,
  orgId: "org-456",
  title: "Employee Handbook",
  description: "Company policies and procedures",
  url: "https://example.com/handbook.pdf",
  category: "policy",
  icon: "book",
  visibility: "all",
  visibleToDepartments: null,
  visibleToRoles: null,
  displayOrder: 1,
  isFeatured: true,
  isActive: true,
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
};

// --- Tests -----------------------------------------------------------

describe("listResources", () => {
  beforeEach(resetMocks);

  it("returns paginated resources with total count", async () => {
    mockSelectSequence(mockDb, [fakeResource], [{ count: 1 }]);

    const result = await listResources({ limit: 20, offset: 0 });

    expect(result.success).toBe(true);
    expect(result.data!.data).toHaveLength(1);
    expect(result.data!.total).toBe(1);
  });

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await listResources({ limit: 20, offset: 0 });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });
});

describe("listPortalResources", () => {
  beforeEach(resetMocks);

  it("returns all-visibility resources for any employee", async () => {
    const emp = { departmentId: DEPT_UUID };
    const allResources = [
      { ...fakeResource, visibility: "all" },
      { ...fakeResource, id: UUID2, visibility: "all", isFeatured: false },
    ];
    mockSelectSequence(mockDb, [emp], allResources);

    const result = await listPortalResources({});

    expect(result.success).toBe(true);
    expect(result.data!.data).toHaveLength(2);
  });

  it("filters department-targeted resources by employee department", async () => {
    const emp = { departmentId: DEPT_UUID };
    const allResources = [
      { ...fakeResource, visibility: "department", visibleToDepartments: [DEPT_UUID] },
      { ...fakeResource, id: UUID2, visibility: "department", visibleToDepartments: [DEPT_UUID2] },
    ];
    mockSelectSequence(mockDb, [emp], allResources);

    const result = await listPortalResources({});

    expect(result.success).toBe(true);
    // Only dept-matching resource should be visible
    expect(result.data!.data).toHaveLength(1);
    expect(result.data!.data[0].id).toBe(UUID1);
  });

  it("filters role-targeted resources by user role", async () => {
    const emp = { departmentId: DEPT_UUID };
    const allResources = [
      { ...fakeResource, visibility: "role", visibleToRoles: ["employee"] },
      { ...fakeResource, id: UUID2, visibility: "role", visibleToRoles: ["admin"] },
    ];
    mockSelectSequence(mockDb, [emp], allResources);

    const result = await listPortalResources({});

    expect(result.success).toBe(true);
    // fakeCtx.role is "employee", so only the first resource is visible
    expect(result.data!.data).toHaveLength(1);
    expect(result.data!.data[0].id).toBe(UUID1);
  });

  it("throws when employee record not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await listPortalResources({});

    expect(result.success).toBe(false);
    expect(result.error).toContain("Employee record not found");
  });
});

describe("getResource", () => {
  beforeEach(resetMocks);

  it("returns a single resource by id", async () => {
    mockSelectSequence(mockDb, [fakeResource]);

    const result = await getResource({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data!.title).toBe("Employee Handbook");
  });

  it("throws when resource not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await getResource({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Resource not found");
  });
});

describe("createResource", () => {
  beforeEach(resetMocks);

  it("creates a new resource", async () => {
    mockInsertResult(mockDb, [fakeResource]);

    const result = await createResource({
      title: "Employee Handbook",
      category: "policy",
      visibility: "all",
      displayOrder: 1,
      isFeatured: true,
      isActive: true,
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(fakeResource);
    expect(mockDb.insert).toHaveBeenCalled();
    expect(mockRevalidatePath).toHaveBeenCalledWith("/resources");
  });
});

describe("updateResource", () => {
  beforeEach(resetMocks);

  it("updates an existing resource", async () => {
    const updated = { ...fakeResource, title: "Updated Handbook" };
    mockSelectSequence(mockDb, [{ id: UUID1 }]);
    mockUpdateResult(mockDb, [updated]);

    const result = await updateResource({ id: UUID1, title: "Updated Handbook" });

    expect(result.success).toBe(true);
    expect(result.data!.title).toBe("Updated Handbook");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/resources");
  });

  it("throws when resource not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await updateResource({ id: UUID1, title: "X" });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Resource not found");
  });
});

describe("deleteResource", () => {
  beforeEach(resetMocks);

  it("deletes an existing resource", async () => {
    mockSelectSequence(mockDb, [{ id: UUID1 }]);

    const result = await deleteResource({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ deleted: true });
    expect(mockDb.delete).toHaveBeenCalled();
    expect(mockRevalidatePath).toHaveBeenCalledWith("/resources");
  });

  it("throws when resource not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await deleteResource({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Resource not found");
  });
});
