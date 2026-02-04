import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  createChain,
  mockSelectSequence,
  mockInsertResult,
  mockUpdateResult,
  mockDeleteResult,
  resetMockDb,
  drizzleOperators,
} from "../../../test-utils";

// ---------------------------------------------------------------------------
// Hoisted mocks
// ---------------------------------------------------------------------------

const { mockDb, mockWithAuth, mockRevalidatePath, authMode, fakeCtx } =
  await vi.hoisted(async () => {
    const { createMockDb } = await import("../../../test-utils/mock-db");
    const { createMockAuth } = await import("../../../test-utils/mock-auth");
    const mockDb = createMockDb();
    const { mockWithAuth, mockRevalidatePath, authMode, fakeCtx } =
      createMockAuth();
    return { mockDb, mockWithAuth, mockRevalidatePath, authMode, fakeCtx };
  });

// ---------------------------------------------------------------------------
// vi.mock calls
// ---------------------------------------------------------------------------

vi.mock("@poultry-pro/auth", () => ({ withAuth: mockWithAuth }));
vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@poultry-pro/db", () => ({
  db: mockDb,
  onboardingTemplates: {
    id: "id",
    name: "name",
    code: "code",
    description: "description",
    departmentId: "department_id",
    employmentType: "employment_type",
    estimatedDurationDays: "estimated_duration_days",
    isDefault: "is_default",
    isActive: "is_active",
    orgId: "org_id",
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
    createdBy: "created_by",
    updatedBy: "updated_by",
  },
  onboardingTaskTemplates: {
    id: "id",
    templateId: "template_id",
    title: "title",
    description: "description",
    phase: "phase",
    category: "category",
    assignmentType: "assignment_type",
    assignedToUserId: "assigned_to_user_id",
    sortOrder: "sort_order",
    dueDaysAfterStart: "due_days_after_start",
    isMandatory: "is_mandatory",
    requiresDocumentUpload: "requires_document_upload",
    orgId: "org_id",
    createdAt: "created_at",
    updatedAt: "updated_at",
  },
  onboardingSessions: {
    templateId: "template_id",
    orgId: "org_id",
  },
  departments: {
    id: "id",
    name: "name",
  },
}));

vi.mock("drizzle-orm", () => {
  const sqlFn = Object.assign(
    (strings: TemplateStringsArray, ...values: unknown[]) => ({
      type: "sql",
      strings,
      values,
      as: vi.fn(() => "sql_alias"),
    }),
    {
      raw: (s: string) => ({ type: "sql_raw", value: s }),
    },
  );
  return { ...drizzleOperators, sql: sqlFn };
});

// ---------------------------------------------------------------------------
// Imports (after mocks)
// ---------------------------------------------------------------------------

import { createTemplate } from "../actions/create-template";
import { getTemplate } from "../actions/get-template";
import { updateTemplate } from "../actions/update-template";
import { deleteTemplate } from "../actions/delete-template";
import { listTemplates } from "../actions/list-templates";
import {
  createTaskTemplate,
  updateTaskTemplate,
  deleteTaskTemplate,
  reorderTaskTemplates,
} from "../actions/manage-task-templates";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Wrap createChain with .as() support for subquery aliases */
function createSubqueryChain(result: unknown[] = []) {
  const chain = createChain(result);
  chain.as = vi.fn(() =>
    new Proxy(
      {},
      { get: (_t, prop) => (typeof prop === "string" ? prop : undefined) },
    ),
  );
  return chain;
}

function mockSelectWithSubqueries(
  db: Record<string, any>,
  subqueryPositions: number[],
  ...dataResults: unknown[][]
) {
  let dataIdx = 0;
  const totalCalls = subqueryPositions.length + dataResults.length;
  for (let i = 0; i < totalCalls; i++) {
    if (subqueryPositions.includes(i)) {
      db.select.mockReturnValueOnce(createSubqueryChain());
    } else {
      db.select.mockReturnValueOnce(
        createSubqueryChain(dataResults[dataIdx++]),
      );
    }
  }
}

function resetMocks() {
  mockDb.select.mockReset();
  mockDb.insert.mockReset();
  mockDb.update.mockReset();
  mockDb.delete.mockReset();
  mockDb.execute.mockReset();
  mockDb.transaction.mockReset();
  mockDb.select.mockImplementation(() => createSubqueryChain());
  mockDb.insert.mockImplementation(() => createChain());
  mockDb.update.mockImplementation(() => createChain());
  mockDb.delete.mockImplementation(() => createChain());
  mockDb.execute.mockResolvedValue([]);
  mockDb.transaction.mockImplementation(
    async (callback: (tx: any) => Promise<any>) => callback(mockDb),
  );
  mockRevalidatePath.mockReset();
  authMode.current = "success";
}

const uuid1 = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";
const uuid2 = "b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e";
const uuid3 = "c3d4e5f6-a7b8-4c9d-8e1f-2a3b4c5d6e7f";

const fakeTemplate = {
  id: uuid1,
  name: "New Hire Onboarding",
  code: "new-hire",
  description: "Standard onboarding for new hires",
  departmentId: null,
  employmentType: null,
  estimatedDurationDays: 30,
  isDefault: false,
  isActive: true,
  orgId: fakeCtx.orgId,
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
  createdBy: fakeCtx.userId,
  updatedBy: fakeCtx.userId,
};

const fakeTaskTemplate = {
  id: uuid2,
  templateId: uuid1,
  title: "Complete tax forms",
  description: "Fill out W-4 and I-9",
  phase: "day_one",
  category: "paperwork",
  assignmentType: "employee",
  assignedToUserId: null,
  sortOrder: 0,
  dueDaysAfterStart: 1,
  isMandatory: true,
  requiresDocumentUpload: true,
  orgId: fakeCtx.orgId,
  createdAt: new Date(),
  updatedAt: new Date(),
};

beforeEach(() => {
  resetMocks();
});

// ===========================================================================
// createTemplate
// ===========================================================================

describe("createTemplate", () => {
  const validInput = {
    name: "New Hire Onboarding",
    code: "new-hire",
  };

  it("should return unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await createTemplate(validInput);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/unauthorized/i);
  });

  it("should throw when duplicate code exists", async () => {
    mockSelectSequence(mockDb, [{ id: uuid1 }]); // existing template found
    const result = await createTemplate(validInput);
    expect(result.success).toBe(false);
    expect(result.error).toContain("template with this code already exists");
  });

  it("should create template when code is unique", async () => {
    mockSelectSequence(mockDb, []); // no duplicate
    mockInsertResult(mockDb, [fakeTemplate]);

    const result = await createTemplate(validInput);
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ id: uuid1, code: "new-hire" });
  });
});

// ===========================================================================
// getTemplate
// ===========================================================================

describe("getTemplate", () => {
  it("should return unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await getTemplate({ id: uuid1 });
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/unauthorized/i);
  });

  it("should throw when template is not found", async () => {
    mockSelectSequence(mockDb, []);
    const result = await getTemplate({ id: uuid1 });
    expect(result.success).toBe(false);
    expect(result.error).toContain("Template not found");
  });

  it("should return template with task templates", async () => {
    mockSelectSequence(
      mockDb,
      [{ ...fakeTemplate, departmentName: null }],
      [fakeTaskTemplate],
    );

    const result = await getTemplate({ id: uuid1 });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      id: uuid1,
      taskTemplates: [fakeTaskTemplate],
    });
  });
});

// ===========================================================================
// updateTemplate
// ===========================================================================

describe("updateTemplate", () => {
  it("should throw when duplicate code exists on update", async () => {
    mockSelectSequence(mockDb, [{ id: uuid2 }]); // another template has this code
    const result = await updateTemplate({ id: uuid1, code: "existing-code" });
    expect(result.success).toBe(false);
    expect(result.error).toContain("template with this code already exists");
  });

  it("should throw when template is not found", async () => {
    mockUpdateResult(mockDb, []);
    const result = await updateTemplate({ id: uuid1, name: "Updated" });
    expect(result.success).toBe(false);
    expect(result.error).toContain("Template not found");
  });

  it("should update template successfully", async () => {
    const updated = { ...fakeTemplate, name: "Updated Name" };
    mockUpdateResult(mockDb, [updated]);

    const result = await updateTemplate({ id: uuid1, name: "Updated Name" });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ name: "Updated Name" });
  });
});

// ===========================================================================
// deleteTemplate
// ===========================================================================

describe("deleteTemplate", () => {
  it("should throw when active sessions reference the template", async () => {
    mockSelectSequence(mockDb, [{ count: 2 }]); // 2 active sessions
    const result = await deleteTemplate({ id: uuid1 });
    expect(result.success).toBe(false);
    expect(result.error).toContain("Cannot delete");
    expect(result.error).toContain("2 onboarding session(s)");
  });

  it("should throw when template is not found", async () => {
    mockSelectSequence(mockDb, [{ count: 0 }]); // no sessions
    mockUpdateResult(mockDb, []); // template not found on soft-delete
    const result = await deleteTemplate({ id: uuid1 });
    expect(result.success).toBe(false);
    expect(result.error).toContain("Template not found");
  });

  it("should soft-delete template when no sessions reference it", async () => {
    mockSelectSequence(mockDb, [{ count: 0 }]);
    mockUpdateResult(mockDb, [{ ...fakeTemplate, deletedAt: new Date() }]);

    const result = await deleteTemplate({ id: uuid1 });
    expect(result.success).toBe(true);
    expect(mockDb.update).toHaveBeenCalled();
  });
});

// ===========================================================================
// listTemplates
// ===========================================================================

describe("listTemplates", () => {
  it("should return paginated templates list", async () => {
    const row = { ...fakeTemplate, departmentName: null, taskCount: 3 };
    // Call order: taskCountSq subquery, data query, count query
    mockSelectWithSubqueries(mockDb, [0], [row], [{ count: 1 }]);

    const result = await listTemplates({});
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      data: [expect.objectContaining({ id: uuid1 })],
      pagination: { total: 1, hasMore: false },
    });
  });
});

// ===========================================================================
// createTaskTemplate
// ===========================================================================

describe("createTaskTemplate", () => {
  it("should create a task template", async () => {
    mockInsertResult(mockDb, [fakeTaskTemplate]);

    const result = await createTaskTemplate({
      templateId: uuid1,
      title: "Complete tax forms",
    });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ id: uuid2 });
  });
});

// ===========================================================================
// updateTaskTemplate
// ===========================================================================

describe("updateTaskTemplate", () => {
  it("should throw when task template is not found", async () => {
    mockUpdateResult(mockDb, []);
    const result = await updateTaskTemplate({ id: uuid2, title: "New Title" });
    expect(result.success).toBe(false);
    expect(result.error).toContain("Task template not found");
  });

  it("should update task template", async () => {
    const updated = { ...fakeTaskTemplate, title: "New Title" };
    mockUpdateResult(mockDb, [updated]);

    const result = await updateTaskTemplate({ id: uuid2, title: "New Title" });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ title: "New Title" });
  });
});

// ===========================================================================
// deleteTaskTemplate
// ===========================================================================

describe("deleteTaskTemplate", () => {
  it("should throw when task template is not found", async () => {
    mockDeleteResult(mockDb, []);
    const result = await deleteTaskTemplate({ id: uuid2 });
    expect(result.success).toBe(false);
    expect(result.error).toContain("Task template not found");
  });

  it("should delete task template", async () => {
    mockDeleteResult(mockDb, [fakeTaskTemplate]);
    const result = await deleteTaskTemplate({ id: uuid2 });
    expect(result.success).toBe(true);
  });
});

// ===========================================================================
// reorderTaskTemplates
// ===========================================================================

describe("reorderTaskTemplates", () => {
  it("should reorder task templates in a transaction", async () => {
    // Transaction mock: update is called for each task ID
    mockDb.update.mockImplementation(() => createChain());

    const result = await reorderTaskTemplates({
      templateId: uuid1,
      taskIds: [uuid3, uuid2],
    });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ success: true });
    expect(mockDb.transaction).toHaveBeenCalledTimes(1);
    // Two task IDs = two update calls
    expect(mockDb.update).toHaveBeenCalledTimes(2);
  });
});
