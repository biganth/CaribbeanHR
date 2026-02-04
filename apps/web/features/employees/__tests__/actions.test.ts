import { describe, it, expect, beforeEach, vi } from "vitest";
import type { AuthContext } from "@poultry-pro/auth";

// ---------------------------------------------------------------------------
// Hoisted mocks
// ---------------------------------------------------------------------------

const { mockDb, mockWithAuth, mockRevalidatePath, authMode, fakeCtx } =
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
            return {
              success: false,
              error: "Unauthorized",
              metadata: { executionTimeMs: performance.now() - start },
            };
          }
          if (authMode.current === "forbidden") {
            return {
              success: false,
              error: "Forbidden",
              metadata: { executionTimeMs: performance.now() - start },
            };
          }
          try {
            const data = await action(input, fakeCtx);
            return {
              success: true,
              data,
              metadata: { executionTimeMs: performance.now() - start },
            };
          } catch (err) {
            const message =
              err instanceof Error
                ? err.message
                : "An unexpected error occurred";
            return {
              success: false,
              error: message,
              metadata: { executionTimeMs: performance.now() - start },
            };
          }
        };
      },
    );

    // Chainable mock db
    function createChain(result: unknown[] = []) {
      const chain: Record<string, any> = {};
      for (const m of [
        "from",
        "where",
        "orderBy",
        "limit",
        "offset",
        "leftJoin",
        "innerJoin",
        "rightJoin",
        "fullJoin",
        "set",
        "values",
        "onConflictDoUpdate",
        "onConflictDoNothing",
        "groupBy",
        "having",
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
      transaction: vi.fn(async (callback: (tx: any) => Promise<any>) => {
        return callback(mockDb);
      }),
    };

    return { mockDb, mockWithAuth, mockRevalidatePath, authMode, fakeCtx };
  });

// ---------------------------------------------------------------------------
// vi.mock calls
// ---------------------------------------------------------------------------

vi.mock("@poultry-pro/auth", () => ({
  withAuth: mockWithAuth,
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@poultry-pro/db", () => ({
  db: mockDb,
  employees: {
    id: "id",
    orgId: "org_id",
    firstName: "first_name",
    lastName: "last_name",
    preferredName: "preferred_name",
    workEmail: "work_email",
    employeeNumber: "employee_number",
    hireDate: "hire_date",
    employmentStatus: "employment_status",
    employmentType: "employment_type",
    profilePhotoUrl: "profile_photo_url",
    departmentId: "department_id",
    divisionId: "division_id",
    locationId: "location_id",
    jobTitleId: "job_title_id",
    reportsTo: "reports_to",
    salaryAmount: "salary_amount",
    salaryCurrency: "salary_currency",
    payFrequency: "pay_frequency",
    payType: "pay_type",
    deletedAt: "deleted_at",
    createdBy: "created_by",
    updatedBy: "updated_by",
  },
  employmentHistory: {
    id: "id",
    employeeId: "employee_id",
    orgId: "org_id",
    effectiveDate: "effective_date",
    changeType: "change_type",
    previousJobTitleId: "previous_job_title_id",
    previousDepartmentId: "previous_department_id",
    previousLocationId: "previous_location_id",
    previousReportsTo: "previous_reports_to",
    previousSalary: "previous_salary",
    previousEmploymentStatus: "previous_employment_status",
    newJobTitleId: "new_job_title_id",
    newDepartmentId: "new_department_id",
    newLocationId: "new_location_id",
    newReportsTo: "new_reports_to",
    newSalary: "new_salary",
    newEmploymentStatus: "new_employment_status",
    reason: "reason",
    createdBy: "created_by",
    createdAt: "created_at",
  },
  organizations: {
    id: "id",
    settings: "settings",
    deleted_at: "deleted_at",
    updated_by: "updated_by",
  },
  departments: { id: "id", name: "name" },
  divisions: { id: "id", name: "name" },
  locations: { id: "id", name: "name" },
  jobTitles: { id: "id", title: "title" },
  userRoles: { userId: "user_id", orgId: "org_id", role: "role" },
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((...args: unknown[]) => ({ type: "eq", args })),
  and: vi.fn((...args: unknown[]) => ({ type: "and", args })),
  or: vi.fn((...args: unknown[]) => ({ type: "or", args })),
  isNull: vi.fn((col: unknown) => ({ type: "isNull", col })),
  ilike: vi.fn((...args: unknown[]) => ({ type: "ilike", args })),
  asc: vi.fn((col: unknown) => ({ type: "asc", col })),
  desc: vi.fn((col: unknown) => ({ type: "desc", col })),
  aliasedTable: vi.fn((_table: unknown, aliasName: string) =>
    new Proxy(
      {},
      { get: (_t, prop) => `${aliasName}_${String(prop)}` },
    ),
  ),
  sql: Object.assign(
    (strings: TemplateStringsArray, ...values: unknown[]) => ({
      type: "sql",
      strings,
      values,
    }),
    { raw: (s: string) => ({ type: "sql_raw", value: s }) },
  ),
}));

// ---------------------------------------------------------------------------
// Imports (after mocks)
// ---------------------------------------------------------------------------

import { createEmployee } from "../actions/create-employee";
import { updateEmployee } from "../actions/update-employee";
import { deleteEmployee } from "../actions/delete-employee";
import { getEmployee } from "../actions/get-employee";
import { listEmployees } from "../actions/list-employees";
import { getEmploymentHistory } from "../actions/get-employment-history";
import { getNextEmployeeNumber } from "../actions/get-next-employee-number";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function mockSelectSequence(...results: unknown[][]) {
  for (const result of results) {
    mockDb.select.mockReturnValueOnce(mockDb._createChain(result));
  }
}

function mockInsertResult(result: unknown[]) {
  mockDb.insert.mockReturnValueOnce(mockDb._createChain(result));
}

function mockUpdateResult(result: unknown[]) {
  mockDb.update.mockReturnValueOnce(mockDb._createChain(result));
}

function resetMocks() {
  mockDb.select.mockReset();
  mockDb.insert.mockReset();
  mockDb.update.mockReset();
  mockDb.delete.mockReset();
  mockDb.execute.mockReset();
  mockDb.transaction.mockReset();
  mockRevalidatePath.mockReset();
  // Re-establish defaults after full reset
  mockDb.select.mockImplementation(() => mockDb._createChain());
  mockDb.insert.mockImplementation(() => mockDb._createChain());
  mockDb.update.mockImplementation(() => mockDb._createChain());
  mockDb.delete.mockImplementation(() => mockDb._createChain());
  mockDb.execute.mockResolvedValue([]);
  mockDb.transaction.mockImplementation(
    async (callback: (tx: any) => Promise<any>) => callback(mockDb),
  );
  authMode.current = "success";
}

/** Minimal valid input for createEmployee */
const validCreateInput = {
  firstName: "Jane",
  lastName: "Doe",
  workEmail: "jane.doe@example.com",
  hireDate: "2026-01-15",
};

const validUuid = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";
const validUuid2 = "b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e";

// ---------------------------------------------------------------------------
// createEmployee
// ---------------------------------------------------------------------------

describe("createEmployee", () => {
  beforeEach(resetMocks);

  it("returns validation error for missing required fields", async () => {
    const result = await createEmployee({} as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
    expect(result.fieldErrors).toBeDefined();
  });

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await createEmployee(validCreateInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when missing permission", async () => {
    authMode.current = "forbidden";
    const result = await createEmployee(validCreateInput);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("rejects duplicate work email within org", async () => {
    mockSelectSequence([{ id: "existing-emp" }]);

    const result = await createEmployee(validCreateInput);

    expect(result.success).toBe(false);
    expect(result.error).toContain("work email already exists");
  });

  it("auto-generates employee number from org settings", async () => {
    const newEmp = { id: "emp-new", employeeNumber: "CKM-0026" };

    // 1: duplicate email check → empty
    // 2: org settings read
    // 3: duplicate number check → empty
    mockSelectSequence(
      [],
      [{ settings: { employee_number_prefix: "CKM", employee_number_next_seq: 26, employee_number_padding: 4 } }],
      [],
    );

    // Transaction: insert employee returns newEmp, then org settings read (inside tx), then org update
    mockInsertResult([newEmp]);
    // Inside transaction, tx.select for org settings and tx.update for incrementing seq
    // Since tx === mockDb, these use the default chain (returns [])
    mockSelectSequence(
      [{ settings: { employee_number_prefix: "CKM", employee_number_next_seq: 26, employee_number_padding: 4 } }],
    );

    const result = await createEmployee(validCreateInput);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(newEmp);
    }
    // Verify insert was called (employee + history = 2 inserts via tx)
    expect(mockDb.insert).toHaveBeenCalled();
  });

  it("uses manually provided employee number and skips sequence", async () => {
    const input = { ...validCreateInput, employeeNumber: "MANUAL-001" };
    const newEmp = { id: "emp-new", employeeNumber: "MANUAL-001" };

    // 1: duplicate email → empty; 2: duplicate number → empty
    mockSelectSequence([], []);
    mockInsertResult([newEmp]);

    const result = await createEmployee(input);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(newEmp);
    }
  });

  it("rejects duplicate employee number", async () => {
    const input = { ...validCreateInput, employeeNumber: "EMP-0001" };

    // 1: duplicate email → empty; 2: duplicate number → found
    mockSelectSequence([], [{ id: "existing-emp" }]);

    const result = await createEmployee(input);

    expect(result.success).toBe(false);
    expect(result.error).toContain("employee number already exists");
  });

  it("creates hire employment history record", async () => {
    const newEmp = { id: "emp-new", employeeNumber: "MANUAL-001" };
    const input = {
      ...validCreateInput,
      employeeNumber: "MANUAL-001",
      jobTitleId: validUuid,
      departmentId: validUuid2,
      employmentStatus: "active" as const,
    };

    mockSelectSequence([], []);
    mockInsertResult([newEmp]);

    const result = await createEmployee(input);

    expect(result.success).toBe(true);
    // tx.insert called twice: once for employee, once for history
    expect(mockDb.insert).toHaveBeenCalledTimes(2);
  });

  it("throws when organization not found during auto-generation", async () => {
    // 1: duplicate email → empty; 2: org settings → empty (org not found)
    mockSelectSequence([], []);

    const result = await createEmployee(validCreateInput);

    expect(result.success).toBe(false);
    expect(result.error).toContain("Organization not found");
  });
});

// ---------------------------------------------------------------------------
// updateEmployee
// ---------------------------------------------------------------------------

describe("updateEmployee", () => {
  beforeEach(resetMocks);

  const currentEmployee = {
    id: validUuid,
    orgId: fakeCtx.orgId,
    firstName: "Jane",
    lastName: "Doe",
    workEmail: "jane@example.com",
    employeeNumber: "EMP-0001",
    jobTitleId: "jt-1",
    departmentId: "dept-1",
    locationId: "loc-1",
    salaryAmount: "50000.00",
    employmentStatus: "active",
    employmentType: "full_time",
    reportsTo: null,
  };

  it("returns validation error for missing id", async () => {
    const result = await updateEmployee({ firstName: "Bob" } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when employee not found", async () => {
    mockSelectSequence([]);

    const result = await updateEmployee({ id: validUuid, firstName: "Bob" });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Employee not found");
  });

  it("rejects duplicate work email on update", async () => {
    // 1: current employee; 2: duplicate email check → found
    mockSelectSequence([currentEmployee], [{ id: "other-emp" }]);

    const result = await updateEmployee({
      id: validUuid,
      workEmail: "taken@example.com",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("work email already exists");
  });

  it("rejects duplicate employee number on update", async () => {
    // 1: current employee; 2: duplicate number check → found
    mockSelectSequence([currentEmployee], [{ id: "other-emp" }]);

    const result = await updateEmployee({
      id: validUuid,
      employeeNumber: "EMP-9999",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("employee number already exists");
  });

  it("does not create history record when no tracked fields changed", async () => {
    const updated = { ...currentEmployee, firstName: "Janet" };
    mockSelectSequence([currentEmployee]);
    mockUpdateResult([updated]);

    const result = await updateEmployee({
      id: validUuid,
      firstName: "Janet",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.changes).toHaveLength(0);
    }
    // Only one insert call should NOT have happened (no history)
    // tx.update for employee, but no tx.insert for history
    expect(mockDb.insert).not.toHaveBeenCalled();
  });

  it("creates history record when salary changes", async () => {
    const updated = { ...currentEmployee, salaryAmount: "55000.00" };
    mockSelectSequence([currentEmployee]);
    mockUpdateResult([updated]);

    const result = await updateEmployee({
      id: validUuid,
      salaryAmount: "55000.00",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.changes).toHaveLength(1);
      expect(result.data.changes[0].field).toBe("salaryAmount");
    }
    // tx.insert called for history record
    expect(mockDb.insert).toHaveBeenCalledTimes(1);
  });

  it("creates history record for multiple tracked fields", async () => {
    const updated = {
      ...currentEmployee,
      departmentId: validUuid2,
      salaryAmount: "60000.00",
    };
    mockSelectSequence([currentEmployee]);
    mockUpdateResult([updated]);

    const result = await updateEmployee({
      id: validUuid,
      departmentId: validUuid2,
      salaryAmount: "60000.00",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.changes.length).toBeGreaterThanOrEqual(2);
    }
    expect(mockDb.insert).toHaveBeenCalledTimes(1);
  });

  it("passes reason to history record", async () => {
    const updated = { ...currentEmployee, salaryAmount: "55000.00" };
    mockSelectSequence([currentEmployee]);
    mockUpdateResult([updated]);

    const result = await updateEmployee({
      id: validUuid,
      salaryAmount: "55000.00",
      reason: "Annual review",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.changes).toHaveLength(1);
    }
  });

  it("skips duplicate email check when email unchanged", async () => {
    const updated = { ...currentEmployee, firstName: "Janet" };
    mockSelectSequence([currentEmployee]);
    mockUpdateResult([updated]);

    const result = await updateEmployee({
      id: validUuid,
      workEmail: currentEmployee.workEmail,
      firstName: "Janet",
    });

    expect(result.success).toBe(true);
    // Only 1 select (current employee fetch), not 2 (no dup email check)
    expect(mockDb.select).toHaveBeenCalledTimes(1);
  });

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await updateEmployee({ id: validUuid, firstName: "Bob" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });
});

// ---------------------------------------------------------------------------
// deleteEmployee
// ---------------------------------------------------------------------------

describe("deleteEmployee", () => {
  beforeEach(resetMocks);

  it("returns validation error for invalid UUID", async () => {
    const result = await deleteEmployee({ id: "not-valid" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when employee not found", async () => {
    mockSelectSequence([]);

    const result = await deleteEmployee({ id: validUuid });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Employee not found");
  });

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await deleteEmployee({ id: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("soft deletes successfully", async () => {
    const now = new Date();
    mockSelectSequence([{ id: validUuid, deletedAt: null }]);
    mockUpdateResult([{ id: validUuid, deletedAt: now }]);

    const result = await deleteEmployee({ id: validUuid });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.id).toBe(validUuid);
      expect(result.data.deletedAt).toBe(now);
    }
    expect(mockDb.update).toHaveBeenCalledTimes(1);
  });
});

// ---------------------------------------------------------------------------
// getEmployee
// ---------------------------------------------------------------------------

describe("getEmployee", () => {
  beforeEach(resetMocks);

  it("returns validation error for invalid UUID", async () => {
    const result = await getEmployee({ id: "bad-id" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when employee not found", async () => {
    mockSelectSequence([]);

    const result = await getEmployee({ id: validUuid });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Employee not found");
  });

  it("returns employee with joined display names", async () => {
    const row = {
      employee: {
        id: validUuid,
        firstName: "Jane",
        lastName: "Doe",
        salaryAmount: "50000.00",
        salaryCurrency: "BBD",
        payFrequency: "monthly",
        payType: "salary",
      },
      departmentName: "Engineering",
      divisionName: "Tech",
      locationName: "HQ",
      jobTitleName: "Developer",
      managerFirstName: "John",
      managerLastName: "Smith",
    };

    // 1: employee select; 2: user roles (salary-visible role)
    mockSelectSequence([row], [{ role: "hr_manager" }]);

    const result = await getEmployee({ id: validUuid });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.departmentName).toBe("Engineering");
      expect(result.data.managerName).toBe("John Smith");
      expect(result.data.canViewSalary).toBe(true);
      expect(result.data.salaryAmount).toBe("50000.00");
    }
  });

  it("strips salary fields when canViewSalary is false", async () => {
    const row = {
      employee: {
        id: validUuid,
        firstName: "Jane",
        lastName: "Doe",
        salaryAmount: "50000.00",
        salaryCurrency: "BBD",
        payFrequency: "monthly",
        payType: "salary",
      },
      departmentName: "Engineering",
      divisionName: null,
      locationName: null,
      jobTitleName: null,
      managerFirstName: null,
      managerLastName: null,
    };

    // 1: employee select; 2: user roles (employee role — no salary access)
    mockSelectSequence([row], [{ role: "employee" }]);

    const result = await getEmployee({ id: validUuid });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.canViewSalary).toBe(false);
      expect(result.data.salaryAmount).toBeNull();
      expect(result.data.salaryCurrency).toBeNull();
      expect(result.data.payFrequency).toBeNull();
      expect(result.data.payType).toBeNull();
    }
  });
});

// ---------------------------------------------------------------------------
// listEmployees
// ---------------------------------------------------------------------------

describe("listEmployees", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await listEmployees({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns empty list with pagination", async () => {
    // Promise.all: data query + count query
    mockSelectSequence([], [{ count: 0 }]);

    const result = await listEmployees({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.data).toEqual([]);
      expect(result.data.pagination.total).toBe(0);
      expect(result.data.pagination.hasMore).toBe(false);
    }
  });

  it("returns employees with pagination info", async () => {
    const employees = [
      {
        id: "emp-1",
        firstName: "Jane",
        lastName: "Doe",
        workEmail: "jane@test.com",
        employeeNumber: "EMP-0001",
        departmentName: "HR",
        jobTitleName: "Manager",
      },
      {
        id: "emp-2",
        firstName: "Bob",
        lastName: "Smith",
        workEmail: "bob@test.com",
        employeeNumber: "EMP-0002",
        departmentName: "Engineering",
        jobTitleName: "Developer",
      },
    ];

    mockSelectSequence(employees, [{ count: 25 }]);

    const result = await listEmployees({ limit: 20, offset: 0 });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.data).toHaveLength(2);
      expect(result.data.pagination.total).toBe(25);
      expect(result.data.pagination.hasMore).toBe(true);
    }
  });

  it("applies search and filter parameters", async () => {
    mockSelectSequence([], [{ count: 0 }]);

    const result = await listEmployees({
      search: "Jane",
      departmentId: validUuid,
      employmentStatus: "active",
      employmentType: "full_time",
    });

    expect(result.success).toBe(true);
    // Verify select was called (filters are applied in WHERE)
    expect(mockDb.select).toHaveBeenCalled();
  });

  it("supports descending sort order", async () => {
    mockSelectSequence([], [{ count: 0 }]);

    const result = await listEmployees({
      sortBy: "hireDate",
      sortOrder: "desc",
    });

    expect(result.success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// getEmploymentHistory
// ---------------------------------------------------------------------------

describe("getEmploymentHistory", () => {
  beforeEach(resetMocks);

  it("returns validation error for invalid employee ID", async () => {
    const result = await getEmploymentHistory({ employeeId: "bad" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns empty array when no history exists", async () => {
    mockSelectSequence([]);

    const result = await getEmploymentHistory({ employeeId: validUuid });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual([]);
    }
  });

  it("returns history records with display names", async () => {
    const rows = [
      {
        history: {
          id: "hist-1",
          changeType: "hire",
          effectiveDate: "2026-01-15",
        },
        previousDepartmentName: null,
        newDepartmentName: "Engineering",
        previousLocationName: null,
        newLocationName: "HQ",
        previousJobTitleName: null,
        newJobTitleName: "Developer",
        changedByFirstName: "Admin",
        changedByLastName: "User",
      },
    ];

    mockSelectSequence(rows);

    const result = await getEmploymentHistory({ employeeId: validUuid });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toHaveLength(1);
      expect(result.data[0].newDepartmentName).toBe("Engineering");
      expect(result.data[0].changedByName).toBe("Admin User");
    }
  });
});

// ---------------------------------------------------------------------------
// getNextEmployeeNumber
// ---------------------------------------------------------------------------

describe("getNextEmployeeNumber", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await getNextEmployeeNumber({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns formatted next employee number from org settings", async () => {
    mockSelectSequence([
      {
        settings: {
          employee_number_prefix: "CKM",
          employee_number_next_seq: 42,
          employee_number_padding: 4,
        },
      },
    ]);

    const result = await getNextEmployeeNumber({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.employeeNumber).toBe("CKM-0042");
    }
  });

  it("throws when organization not found", async () => {
    mockSelectSequence([]);

    const result = await getNextEmployeeNumber({});

    expect(result.success).toBe(false);
    expect(result.error).toContain("Organization not found");
  });
});
