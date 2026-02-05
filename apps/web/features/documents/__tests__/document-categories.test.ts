import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  mockSelectSequence,
  mockInsertResult,
  mockUpdateResult,
  resetMockDb,
  drizzleOperators,
} from "../../../test-utils";

// --- Hoisted mocks ---------------------------------------------------

const { mockWithAuth, mockRevalidatePath, mockDb, authMode } =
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
  documentCategories: {
    id: "id",
    orgId: "org_id",
    name: "name",
    description: "description",
    slug: "slug",
    parentId: "parent_id",
    visibility: "visibility",
    sortOrder: "sort_order",
    icon: "icon",
    isActive: "is_active",
    createdAt: "created_at",
    createdBy: "created_by",
  },
  documents: {
    id: "id",
    categoryId: "category_id",
    orgId: "org_id",
    isLatestVersion: "is_latest_version",
  },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import {
  listDocumentCategories,
  listDocumentCategoriesFlat,
  createDocumentCategory,
  updateDocumentCategory,
  deleteDocumentCategory,
} from "../actions/document-categories";

// --- Helpers ---------------------------------------------------------

const UUID1 = "00000000-0000-4000-8000-000000000001";
const UUID2 = "00000000-0000-4000-8000-000000000002";

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

const fakeCategory = {
  id: UUID1,
  name: "Policies",
  description: "Company policy documents",
  slug: "policies",
  parentId: null,
  visibility: "all_employees",
  sortOrder: 1,
  icon: "book",
  isActive: true,
  createdAt: new Date("2026-01-01"),
  createdBy: "user-123",
};

// --- Tests -----------------------------------------------------------

describe("listDocumentCategories", () => {
  beforeEach(resetMocks);

  it("returns category tree from CTE query", async () => {
    const cteRows = [
      {
        id: UUID1,
        name: "Policies",
        description: null,
        slug: "policies",
        parent_id: null,
        visibility: "all_employees",
        sort_order: 1,
        icon: null,
        is_active: true,
        document_count: 5,
        depth: 0,
      },
      {
        id: UUID2,
        name: "HR Policies",
        description: null,
        slug: "hr-policies",
        parent_id: UUID1,
        visibility: "all_employees",
        sort_order: 1,
        icon: null,
        is_active: true,
        document_count: 3,
        depth: 1,
      },
    ];
    mockDb.execute.mockResolvedValue(cteRows);

    const result = await listDocumentCategories({});

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1); // 1 root node
    expect(result.data![0].name).toBe("Policies");
    expect(result.data![0].children).toHaveLength(1);
    expect(result.data![0].children[0].name).toBe("HR Policies");
  });

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await listDocumentCategories({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });
});

describe("listDocumentCategoriesFlat", () => {
  beforeEach(resetMocks);

  it("returns flat list of categories", async () => {
    mockSelectSequence(mockDb, [fakeCategory]);

    const result = await listDocumentCategoriesFlat({});

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data![0].name).toBe("Policies");
  });
});

describe("createDocumentCategory", () => {
  beforeEach(resetMocks);

  it("creates a new category", async () => {
    // Check slug uniqueness (no existing)
    mockSelectSequence(mockDb, []);
    mockInsertResult(mockDb, [fakeCategory]);

    const result = await createDocumentCategory({
      name: "Policies",
      slug: "policies",
      visibility: "all_employees",
      sortOrder: 1,
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(fakeCategory);
    expect(mockDb.insert).toHaveBeenCalled();
  });

  it("rejects duplicate slug", async () => {
    mockSelectSequence(mockDb, [{ id: UUID2 }]); // slug already exists

    const result = await createDocumentCategory({
      name: "Policies",
      slug: "policies",
      visibility: "all_employees",
      sortOrder: 1,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("slug already exists");
  });

  it("validates parent category exists when parentId provided", async () => {
    // Slug check ok, parent check fails
    mockSelectSequence(mockDb, [], []);

    const result = await createDocumentCategory({
      name: "Sub-Policies",
      slug: "sub-policies",
      parentId: UUID2,
      visibility: "all_employees",
      sortOrder: 1,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Parent category not found");
  });
});

describe("updateDocumentCategory", () => {
  beforeEach(resetMocks);

  it("updates an existing category", async () => {
    const updated = { ...fakeCategory, name: "Updated Policies" };
    mockSelectSequence(mockDb, [{ id: UUID1 }]);
    mockUpdateResult(mockDb, [updated]);

    const result = await updateDocumentCategory({
      id: UUID1,
      name: "Updated Policies",
    });

    expect(result.success).toBe(true);
    expect(result.data!.name).toBe("Updated Policies");
  });

  it("rejects setting parentId to self", async () => {
    mockSelectSequence(mockDb, [{ id: UUID1 }]);

    const result = await updateDocumentCategory({
      id: UUID1,
      parentId: UUID1,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("cannot be its own parent");
  });
});

describe("deleteDocumentCategory", () => {
  beforeEach(resetMocks);

  it("deletes a category with no documents or children", async () => {
    // exists check, document count, child count
    mockSelectSequence(mockDb, [{ id: UUID1 }], [{ count: 0 }], [{ count: 0 }]);

    const result = await deleteDocumentCategory({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ deleted: true });
    expect(mockDb.delete).toHaveBeenCalled();
  });

  it("rejects deleting a category with documents", async () => {
    mockSelectSequence(mockDb, [{ id: UUID1 }], [{ count: 3 }]);

    const result = await deleteDocumentCategory({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("has documents");
  });

  it("rejects deleting a category with subcategories", async () => {
    mockSelectSequence(mockDb, [{ id: UUID1 }], [{ count: 0 }], [{ count: 2 }]);

    const result = await deleteDocumentCategory({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("has subcategories");
  });
});
