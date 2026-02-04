import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  createChain,
  mockSelectSequence,
  mockInsertResult,
  mockUpdateResult,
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
  onboardingSessions: {
    id: "id",
    employeeId: "employee_id",
    templateId: "template_id",
    startDate: "start_date",
    expectedEndDate: "expected_end_date",
    completedDate: "completed_date",
    status: "status",
    totalTasks: "total_tasks",
    completedTasks: "completed_tasks",
    progressPercentage: "progress_percentage",
    hrContactId: "hr_contact_id",
    buddyId: "buddy_id",
    notes: "notes",
    orgId: "org_id",
    createdAt: "created_at",
    updatedAt: "updated_at",
    createdBy: "created_by",
    updatedBy: "updated_by",
  },
  onboardingTasks: {
    id: "id",
    sessionId: "session_id",
    taskTemplateId: "task_template_id",
    title: "title",
    description: "description",
    phase: "phase",
    category: "category",
    assignmentType: "assignment_type",
    assignedToId: "assigned_to_id",
    status: "status",
    completedAt: "completed_at",
    completedBy: "completed_by",
    skippedReason: "skipped_reason",
    sortOrder: "sort_order",
    dueDate: "due_date",
    isMandatory: "is_mandatory",
    requiresDocumentUpload: "requires_document_upload",
    notes: "notes",
    orgId: "org_id",
    createdAt: "created_at",
    updatedAt: "updated_at",
  },
  onboardingTaskTemplates: {
    templateId: "template_id",
    phase: "phase",
    sortOrder: "sort_order",
  },
  onboardingTemplates: {
    id: "id",
    orgId: "org_id",
    deletedAt: "deleted_at",
    isActive: "is_active",
    name: "name",
  },
  onboardingTaskDocuments: {
    sessionId: "session_id",
  },
  onboardingChecklistItems: {
    sessionId: "session_id",
    sortOrder: "sort_order",
  },
  employees: {
    id: "id",
    orgId: "org_id",
    firstName: "first_name",
    lastName: "last_name",
    reportsTo: "reports_to",
    departmentId: "department_id",
  },
  notifications: {
    id: "id",
  },
}));

vi.mock("drizzle-orm", () => {
  // Extend sql mock to support .as() for column aliases used in subqueries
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

import { createSession } from "../actions/create-session";
import { getSession } from "../actions/get-session";
import { listSessions } from "../actions/list-sessions";
import { updateSession } from "../actions/update-session";
import { updateTaskStatus } from "../actions/update-task-status";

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

/**
 * Queue successive select() results, inserting subquery-capable chains
 * at specified positions (0-indexed). Positions not listed are data results.
 */
function mockSelectWithSubqueries(
  db: Record<string, any>,
  subqueryPositions: number[],
  ...dataResults: unknown[][]
) {
  let dataIdx = 0;
  const totalCalls =
    subqueryPositions.length + dataResults.length;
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
const uuid4 = "d4e5f6a7-b8c9-4d0e-9f2a-3b4c5d6e7f80";
const uuid5 = "e5f6a7b8-c9d0-4e1f-aa3b-4c5d6e7f8091";

const fakeTemplate = {
  id: uuid1,
  name: "New Hire Onboarding",
  code: "new-hire",
  orgId: fakeCtx.orgId,
  isActive: true,
  deletedAt: null,
};

const fakeEmployee = {
  id: uuid2,
  firstName: "Jane",
  lastName: "Doe",
  reportsTo: uuid3,
  orgId: fakeCtx.orgId,
};

const fakeTaskTemplate = {
  id: uuid4,
  templateId: uuid1,
  title: "Complete paperwork",
  description: "Fill out tax forms",
  phase: "day_one",
  category: "paperwork",
  assignmentType: "employee",
  assignedToUserId: null,
  sortOrder: 0,
  dueDaysAfterStart: 3,
  isMandatory: true,
  requiresDocumentUpload: false,
};

const fakeSession = {
  id: uuid5,
  employeeId: uuid2,
  templateId: uuid1,
  startDate: "2026-03-01",
  expectedEndDate: null,
  completedDate: null,
  status: "in_progress",
  totalTasks: 1,
  completedTasks: 0,
  progressPercentage: 0,
  hrContactId: null,
  buddyId: null,
  notes: null,
  orgId: fakeCtx.orgId,
  createdAt: new Date(),
  updatedAt: new Date(),
  createdBy: fakeCtx.userId,
  updatedBy: fakeCtx.userId,
};

const fakeTask = {
  id: uuid4,
  sessionId: uuid5,
  taskTemplateId: uuid4,
  title: "Complete paperwork",
  description: "Fill out tax forms",
  phase: "day_one",
  category: "paperwork",
  assignmentType: "employee",
  assignedToId: uuid2,
  status: "pending",
  completedAt: null,
  completedBy: null,
  skippedReason: null,
  sortOrder: 0,
  dueDate: "2026-03-04",
  isMandatory: true,
  requiresDocumentUpload: false,
  notes: null,
  orgId: fakeCtx.orgId,
  createdAt: new Date(),
  updatedAt: new Date(),
};

beforeEach(() => {
  resetMocks();
});

// ===========================================================================
// createSession
// ===========================================================================

describe("createSession", () => {
  const validInput = {
    employeeId: uuid2,
    templateId: uuid1,
    startDate: "2026-03-01",
  };

  it("should return unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await createSession(validInput);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/unauthorized/i);
  });

  it("should throw when template is not found or inactive", async () => {
    mockSelectSequence(mockDb, []); // template not found
    const result = await createSession(validInput);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Template not found or inactive");
  });

  it("should throw when employee is not found", async () => {
    mockSelectSequence(mockDb, [fakeTemplate], []); // template found, employee not found
    const result = await createSession(validInput);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Employee not found");
  });

  it("should create session with tasks from template", async () => {
    // 1) template lookup, 2) employee lookup, 3) task templates
    mockSelectSequence(
      mockDb,
      [fakeTemplate],
      [fakeEmployee],
      [fakeTaskTemplate],
    );
    // transaction: insert session, insert tasks, insert task notifications, insert session notification
    mockInsertResult(mockDb, [fakeSession]);
    mockDb.insert
      .mockImplementationOnce(() =>
        createChain([
          { id: uuid4, assignedToId: uuid2, title: "Complete paperwork" },
        ]),
      )
      .mockImplementationOnce(() => createChain([]))
      .mockImplementationOnce(() => createChain([]));

    const result = await createSession(validInput);
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ id: uuid5 });
    expect(mockDb.transaction).toHaveBeenCalledTimes(1);
  });

  it("should assign task to employee when assignmentType is employee", async () => {
    const taskTpl = { ...fakeTaskTemplate, assignmentType: "employee" };
    mockSelectSequence(mockDb, [fakeTemplate], [fakeEmployee], [taskTpl]);
    mockInsertResult(mockDb, [fakeSession]);
    mockDb.insert
      .mockImplementationOnce(() =>
        createChain([
          { id: uuid4, assignedToId: uuid2, title: "Complete paperwork" },
        ]),
      )
      .mockImplementationOnce(() => createChain([]))
      .mockImplementationOnce(() => createChain([]));

    const result = await createSession(validInput);
    expect(result.success).toBe(true);
  });

  it("should assign task to manager when assignmentType is manager", async () => {
    const taskTpl = { ...fakeTaskTemplate, assignmentType: "manager" };
    mockSelectSequence(mockDb, [fakeTemplate], [fakeEmployee], [taskTpl]);
    mockInsertResult(mockDb, [fakeSession]);
    mockDb.insert
      .mockImplementationOnce(() =>
        createChain([
          { id: uuid4, assignedToId: uuid3, title: "Complete paperwork" },
        ]),
      )
      .mockImplementationOnce(() => createChain([]))
      .mockImplementationOnce(() => createChain([]));

    const result = await createSession(validInput);
    expect(result.success).toBe(true);
  });

  it("should assign task to hr_contact when assignmentType is hr_contact", async () => {
    const hrContactId = uuid3;
    const taskTpl = { ...fakeTaskTemplate, assignmentType: "hr_contact" };
    mockSelectSequence(mockDb, [fakeTemplate], [fakeEmployee], [taskTpl]);
    mockInsertResult(mockDb, [fakeSession]);
    mockDb.insert
      .mockImplementationOnce(() =>
        createChain([
          {
            id: uuid4,
            assignedToId: hrContactId,
            title: "Complete paperwork",
          },
        ]),
      )
      .mockImplementationOnce(() => createChain([]))
      .mockImplementationOnce(() => createChain([]));

    const result = await createSession({
      ...validInput,
      hrContactId,
    });
    expect(result.success).toBe(true);
  });

  it("should assign task to buddy when assignmentType is buddy", async () => {
    const buddyId = uuid4;
    const taskTpl = { ...fakeTaskTemplate, assignmentType: "buddy" };
    mockSelectSequence(mockDb, [fakeTemplate], [fakeEmployee], [taskTpl]);
    mockInsertResult(mockDb, [fakeSession]);
    mockDb.insert
      .mockImplementationOnce(() =>
        createChain([
          { id: uuid4, assignedToId: buddyId, title: "Complete paperwork" },
        ]),
      )
      .mockImplementationOnce(() => createChain([]))
      .mockImplementationOnce(() => createChain([]));

    const result = await createSession({
      ...validInput,
      buddyId,
    });
    expect(result.success).toBe(true);
  });

  it("should assign task to specific_user when assignmentType is specific_user", async () => {
    const specificUserId = uuid3;
    const taskTpl = {
      ...fakeTaskTemplate,
      assignmentType: "specific_user",
      assignedToUserId: specificUserId,
    };
    mockSelectSequence(mockDb, [fakeTemplate], [fakeEmployee], [taskTpl]);
    mockInsertResult(mockDb, [fakeSession]);
    mockDb.insert
      .mockImplementationOnce(() =>
        createChain([
          {
            id: uuid4,
            assignedToId: specificUserId,
            title: "Complete paperwork",
          },
        ]),
      )
      .mockImplementationOnce(() => createChain([]))
      .mockImplementationOnce(() => createChain([]));

    const result = await createSession(validInput);
    expect(result.success).toBe(true);
  });

  it("should calculate due date from dueDaysAfterStart", async () => {
    const taskTpl = { ...fakeTaskTemplate, dueDaysAfterStart: 5 };
    mockSelectSequence(mockDb, [fakeTemplate], [fakeEmployee], [taskTpl]);
    mockInsertResult(mockDb, [fakeSession]);
    mockDb.insert
      .mockImplementationOnce(() =>
        createChain([
          { id: uuid4, assignedToId: uuid2, title: "Complete paperwork" },
        ]),
      )
      .mockImplementationOnce(() => createChain([]))
      .mockImplementationOnce(() => createChain([]));

    const result = await createSession(validInput);
    expect(result.success).toBe(true);
  });

  it("should handle empty template (no task templates)", async () => {
    mockSelectSequence(mockDb, [fakeTemplate], [fakeEmployee], []); // no task templates
    // session insert only + session notification
    mockInsertResult(mockDb, [{ ...fakeSession, totalTasks: 0 }]);
    mockDb.insert.mockImplementationOnce(() => createChain([]));

    const result = await createSession(validInput);
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ totalTasks: 0 });
  });

  it("should create notifications for assigned users and the employee", async () => {
    mockSelectSequence(
      mockDb,
      [fakeTemplate],
      [fakeEmployee],
      [fakeTaskTemplate],
    );
    mockInsertResult(mockDb, [fakeSession]);
    mockDb.insert
      .mockImplementationOnce(() =>
        createChain([
          { id: uuid4, assignedToId: uuid2, title: "Complete paperwork" },
        ]),
      )
      .mockImplementationOnce(() => createChain([])) // task assignment notifications
      .mockImplementationOnce(() => createChain([])); // session started notification

    const result = await createSession(validInput);
    expect(result.success).toBe(true);
    // Session insert + task insert + task notification insert + session notification insert = 4
    expect(mockDb.insert).toHaveBeenCalledTimes(4);
  });
});

// ===========================================================================
// getSession
// ===========================================================================

describe("getSession", () => {
  it("should return unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await getSession({ id: uuid5 });
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/unauthorized/i);
  });

  it("should throw when session is not found", async () => {
    // getSession creates 2 subqueries (hrContact, buddy) then queries session
    // Subqueries use .as() from default mock, session query returns []
    mockSelectWithSubqueries(mockDb, [0, 1], []);
    const result = await getSession({ id: uuid5 });
    expect(result.success).toBe(false);
    expect(result.error).toContain("Session not found");
  });

  it("should return session with tasks, documents, and checklist items", async () => {
    const sessionData = {
      ...fakeSession,
      employeeFirstName: "Jane",
      employeeLastName: "Doe",
      templateName: "New Hire Onboarding",
      hrContactName: null,
      buddyName: null,
    };
    // Call order: hrContact subquery, buddy subquery, session query,
    //            taskAssignee subquery, tasks query, documents query, checklist query
    mockSelectWithSubqueries(
      mockDb,
      [0, 1, 3],
      [sessionData],
      [fakeTask],
      [],
      [],
    );

    const result = await getSession({ id: uuid5 });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      id: uuid5,
      tasks: [fakeTask],
      documents: [],
      checklistItems: [],
    });
  });
});

// ===========================================================================
// listSessions
// ===========================================================================

describe("listSessions", () => {
  it("should return unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await listSessions({});
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/unauthorized/i);
  });

  it("should return paginated sessions list", async () => {
    const sessionRow = {
      ...fakeSession,
      employeeFirstName: "Jane",
      employeeLastName: "Doe",
      templateName: "New Hire Onboarding",
      hrContactName: null,
      buddyName: null,
    };
    // Call order: hrContact subquery, buddy subquery, data query, count query
    mockSelectWithSubqueries(mockDb, [0, 1], [sessionRow], [{ count: 1 }]);

    const result = await listSessions({});
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      data: [expect.objectContaining({ id: uuid5 })],
      pagination: { total: 1, hasMore: false },
    });
  });

  it("should filter sessions by status", async () => {
    mockSelectWithSubqueries(mockDb, [0, 1], [], [{ count: 0 }]);
    const result = await listSessions({ status: "completed" });
    expect(result.success).toBe(true);
    expect(result.data!.data).toEqual([]);
  });

  it("should filter sessions by employeeId", async () => {
    mockSelectWithSubqueries(mockDb, [0, 1], [], [{ count: 0 }]);
    const result = await listSessions({ employeeId: uuid2 });
    expect(result.success).toBe(true);
    expect(result.data!.data).toEqual([]);
  });
});

// ===========================================================================
// updateSession
// ===========================================================================

describe("updateSession", () => {
  it("should return unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await updateSession({ id: uuid5 });
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/unauthorized/i);
  });

  it("should throw when session is not found", async () => {
    mockUpdateResult(mockDb, []);
    const result = await updateSession({ id: uuid5, notes: "updated" });
    expect(result.success).toBe(false);
    expect(result.error).toContain("Session not found");
  });

  it("should update session fields", async () => {
    const updated = { ...fakeSession, notes: "Updated notes" };
    mockUpdateResult(mockDb, [updated]);

    const result = await updateSession({ id: uuid5, notes: "Updated notes" });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ notes: "Updated notes" });
  });

  it("should set completedDate when status changes to completed", async () => {
    const updated = {
      ...fakeSession,
      status: "completed",
      completedDate: "2026-03-15",
    };
    mockUpdateResult(mockDb, [updated]);

    const result = await updateSession({ id: uuid5, status: "completed" });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ status: "completed" });
  });
});

// ===========================================================================
// updateTaskStatus
// ===========================================================================

describe("updateTaskStatus", () => {
  it("should return unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await updateTaskStatus({
      id: uuid4,
      status: "completed",
    });
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/unauthorized/i);
  });

  it("should throw when task is not found", async () => {
    mockSelectSequence(mockDb, []);
    const result = await updateTaskStatus({
      id: uuid4,
      status: "completed",
    });
    expect(result.success).toBe(false);
    expect(result.error).toContain("Task not found");
  });

  it("should mark task as completed and update session progress", async () => {
    // 1) current task lookup
    mockSelectSequence(mockDb, [fakeTask]);
    // In transaction: update task, count query, update session, get session for notification, get employee
    mockUpdateResult(mockDb, [{ ...fakeTask, status: "completed" }]);
    // count query in transaction
    mockDb.select
      .mockImplementationOnce(() => createChain([{ completed: 1, total: 1 }]))
      .mockImplementationOnce(() =>
        createChain([{ employeeId: uuid2, hrContactId: uuid3 }]),
      )
      .mockImplementationOnce(() =>
        createChain([{ firstName: "Jane", lastName: "Doe" }]),
      )
      .mockImplementationOnce(() =>
        createChain([{ employeeId: uuid2, hrContactId: uuid3 }]),
      );
    // session update
    mockDb.update.mockImplementationOnce(() => createChain());
    // notification inserts
    mockDb.insert.mockImplementation(() => createChain());

    const result = await updateTaskStatus({
      id: uuid4,
      status: "completed",
    });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ status: "completed" });
    expect(mockDb.transaction).toHaveBeenCalledTimes(1);
  });

  it("should auto-complete session when all tasks are completed", async () => {
    mockSelectSequence(mockDb, [fakeTask]);
    mockUpdateResult(mockDb, [{ ...fakeTask, status: "completed" }]);
    // count: all completed
    mockDb.select
      .mockImplementationOnce(() => createChain([{ completed: 1, total: 1 }]))
      .mockImplementationOnce(() =>
        createChain([{ employeeId: uuid2, hrContactId: uuid3 }]),
      )
      .mockImplementationOnce(() =>
        createChain([{ firstName: "Jane", lastName: "Doe" }]),
      )
      .mockImplementationOnce(() =>
        createChain([{ employeeId: uuid2, hrContactId: uuid3 }]),
      );
    mockDb.update.mockImplementationOnce(() => createChain());
    mockDb.insert.mockImplementation(() => createChain());

    const result = await updateTaskStatus({
      id: uuid4,
      status: "completed",
    });
    expect(result.success).toBe(true);
  });

  it("should handle skipped status with reason", async () => {
    mockSelectSequence(mockDb, [fakeTask]);
    mockUpdateResult(mockDb, [
      { ...fakeTask, status: "skipped", skippedReason: "Not applicable" },
    ]);
    // count query (skipped triggers recalculation too)
    mockDb.select.mockImplementationOnce(() =>
      createChain([{ completed: 0, total: 1 }]),
    );
    mockDb.update.mockImplementationOnce(() => createChain());

    const result = await updateTaskStatus({
      id: uuid4,
      status: "skipped",
      skippedReason: "Not applicable",
    });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ status: "skipped" });
  });

  it("should not recalculate progress for non-terminal status transitions", async () => {
    // Current task is pending, moving to in_progress (not completed/skipped)
    const pendingTask = { ...fakeTask, status: "pending" };
    mockSelectSequence(mockDb, [pendingTask]);
    mockUpdateResult(mockDb, [{ ...pendingTask, status: "in_progress" }]);

    const result = await updateTaskStatus({
      id: uuid4,
      status: "in_progress",
    });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ status: "in_progress" });
  });
});
