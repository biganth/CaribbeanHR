import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  createChain,
  mockSelectSequence,
  mockInsertResult,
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
  documents: {
    id: "id",
    orgId: "org_id",
    ownerEmployeeId: "owner_employee_id",
    categoryId: "category_id",
  },
  documentAccess: {
    id: "id",
    documentId: "document_id",
    orgId: "org_id",
    granteeType: "grantee_type",
    granteeEmployeeId: "grantee_employee_id",
    granteeDepartmentId: "grantee_department_id",
    granteeRole: "grantee_role",
    accessType: "access_type",
    expiresAt: "expires_at",
    grantedAt: "granted_at",
    grantedBy: "granted_by",
  },
  documentAccessLog: {
    id: "id",
    documentId: "document_id",
    orgId: "org_id",
    employeeId: "employee_id",
    action: "action",
    ipAddress: "ip_address",
    accessedAt: "accessed_at",
  },
  documentCategories: {
    id: "id",
    visibility: "visibility",
  },
  employees: {
    id: "id",
    orgId: "org_id",
    departmentId: "department_id",
    firstName: "first_name",
    lastName: "last_name",
  },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

// ---------------------------------------------------------------------------
// Imports (after mocks)
// ---------------------------------------------------------------------------

import { checkAccess } from "../actions/document-access";
import { checkDocumentAccess } from "../actions/document-access";
import { grantDocumentAccess } from "../actions/document-access";
import { revokeDocumentAccess } from "../actions/document-access";
import { listDocumentAccessGrants } from "../actions/document-access";
import { getDocumentAccessLog } from "../actions/document-access";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function resetMocks() {
  // Use mockReset (not mockClear) to also clear mockReturnValueOnce queues
  mockDb.select.mockReset();
  mockDb.insert.mockReset();
  mockDb.update.mockReset();
  mockDb.delete.mockReset();
  mockDb.execute.mockReset();
  mockDb.transaction.mockReset();
  // Re-establish default implementations
  mockDb.select.mockImplementation(() => createChain());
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

const validUuid = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";
const validUuid2 = "b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e";
const validUuid3 = "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f";

const fakeDoc = {
  id: validUuid,
  ownerEmployeeId: "owner-emp-id",
  categoryId: "cat-id",
  categoryVisibility: null as string | null,
};

const fakeEmployeeDept = { departmentId: "dept-123" };

// ---------------------------------------------------------------------------
// checkAccess (core access resolution logic)
// ---------------------------------------------------------------------------

describe("checkAccess", () => {
  beforeEach(resetMocks);

  // ---- 1. Role bypass ----

  it.each(["super_admin", "admin", "hr_manager"])(
    "bypasses access checks for role: %s",
    async (role) => {
      const ctx = { ...fakeCtx, role };
      const result = await checkAccess(validUuid, "manage", ctx);
      expect(result).toBe(true);
      // Should not even query the DB
      expect(mockDb.select).not.toHaveBeenCalled();
    },
  );

  // ---- 2. Document not found ----

  it("returns false when document does not exist", async () => {
    // select doc -> empty
    mockSelectSequence(mockDb, []);
    const result = await checkAccess(validUuid, "view", fakeCtx);
    expect(result).toBe(false);
  });

  // ---- 3. Owner check ----

  it("grants access to document owner regardless of access level", async () => {
    const ctx = { ...fakeCtx, employeeId: "owner-emp-id" };
    // select doc -> owner matches
    mockSelectSequence(mockDb, [{ ...fakeDoc, ownerEmployeeId: "owner-emp-id" }]);
    const result = await checkAccess(validUuid, "manage", ctx);
    expect(result).toBe(true);
  });

  it("does not grant owner access when employeeId is falsy", async () => {
    const ctx = { ...fakeCtx, employeeId: "" };
    // employeeId is falsy → skips employee dept query, skips employee grant match
    // select doc, select grants (role-only match condition)
    mockSelectSequence(mockDb, [fakeDoc], []);
    const result = await checkAccess(validUuid, "view", ctx);
    // Falls through to category visibility (null) -> deny
    expect(result).toBe(false);
  });

  // ---- 4. Employee-level grants ----

  it("view grant satisfies view access", async () => {
    // select doc, select employee dept, select grants
    mockSelectSequence(
      mockDb,
      [fakeDoc],
      [fakeEmployeeDept],
      [{ accessType: "view" }],
    );
    const result = await checkAccess(validUuid, "view", fakeCtx);
    expect(result).toBe(true);
  });

  it("view grant does NOT satisfy edit access", async () => {
    mockSelectSequence(
      mockDb,
      [fakeDoc],
      [fakeEmployeeDept],
      [{ accessType: "view" }],
    );
    const result = await checkAccess(validUuid, "edit", fakeCtx);
    expect(result).toBe(false);
  });

  it("edit grant satisfies view access (hierarchical)", async () => {
    mockSelectSequence(
      mockDb,
      [fakeDoc],
      [fakeEmployeeDept],
      [{ accessType: "edit" }],
    );
    const result = await checkAccess(validUuid, "view", fakeCtx);
    expect(result).toBe(true);
  });

  it("edit grant satisfies download access (hierarchical)", async () => {
    mockSelectSequence(
      mockDb,
      [fakeDoc],
      [fakeEmployeeDept],
      [{ accessType: "edit" }],
    );
    const result = await checkAccess(validUuid, "download", fakeCtx);
    expect(result).toBe(true);
  });

  it("manage grant satisfies all access levels", async () => {
    for (const level of ["view", "download", "edit", "manage"] as const) {
      resetMocks();
      mockSelectSequence(
        mockDb,
        [fakeDoc],
        [fakeEmployeeDept],
        [{ accessType: "manage" }],
      );
      const result = await checkAccess(validUuid, level, fakeCtx);
      expect(result).toBe(true);
    }
  });

  // ---- 5. Department-level grants ----

  it("department grant with matching department grants access", async () => {
    mockSelectSequence(
      mockDb,
      [fakeDoc],
      [fakeEmployeeDept],
      [{ accessType: "view" }],
    );
    const result = await checkAccess(validUuid, "view", fakeCtx);
    expect(result).toBe(true);
  });

  // ---- 6. Role-level grants ----

  it("role-based grant matching ctx.role grants access", async () => {
    mockSelectSequence(
      mockDb,
      [fakeDoc],
      [fakeEmployeeDept],
      [{ accessType: "edit" }],
    );
    const result = await checkAccess(validUuid, "edit", fakeCtx);
    expect(result).toBe(true);
  });

  // ---- 7. No matching grants -> category visibility fallback ----

  it("no grants + category all_employees -> view allowed for employee", async () => {
    mockSelectSequence(
      mockDb,
      [{ ...fakeDoc, categoryVisibility: "all_employees" }],
      [fakeEmployeeDept],
      [], // no grants
    );
    const result = await checkAccess(validUuid, "view", fakeCtx);
    expect(result).toBe(true);
  });

  it("no grants + category all_employees -> download allowed", async () => {
    mockSelectSequence(
      mockDb,
      [{ ...fakeDoc, categoryVisibility: "all_employees" }],
      [fakeEmployeeDept],
      [],
    );
    const result = await checkAccess(validUuid, "download", fakeCtx);
    expect(result).toBe(true);
  });

  it("category visibility does NOT grant edit access", async () => {
    mockSelectSequence(
      mockDb,
      [{ ...fakeDoc, categoryVisibility: "all_employees" }],
      [fakeEmployeeDept],
      [],
    );
    const result = await checkAccess(validUuid, "edit", fakeCtx);
    expect(result).toBe(false);
  });

  it("category visibility does NOT grant manage access", async () => {
    mockSelectSequence(
      mockDb,
      [{ ...fakeDoc, categoryVisibility: "all_employees" }],
      [fakeEmployeeDept],
      [],
    );
    const result = await checkAccess(validUuid, "manage", fakeCtx);
    expect(result).toBe(false);
  });

  it("no grants + category managers -> view allowed for manager role", async () => {
    const ctx = { ...fakeCtx, role: "manager" };
    mockSelectSequence(
      mockDb,
      [{ ...fakeDoc, categoryVisibility: "managers" }],
      [fakeEmployeeDept],
      [],
    );
    const result = await checkAccess(validUuid, "view", ctx);
    expect(result).toBe(true);
  });

  it("no grants + category managers -> denied for employee role", async () => {
    mockSelectSequence(
      mockDb,
      [{ ...fakeDoc, categoryVisibility: "managers" }],
      [fakeEmployeeDept],
      [],
    );
    const result = await checkAccess(validUuid, "view", fakeCtx);
    expect(result).toBe(false);
  });

  it("no grants + category hr_only -> denied for employee role", async () => {
    mockSelectSequence(
      mockDb,
      [{ ...fakeDoc, categoryVisibility: "hr_only" }],
      [fakeEmployeeDept],
      [],
    );
    const result = await checkAccess(validUuid, "view", fakeCtx);
    expect(result).toBe(false);
  });

  it("no grants + category admin_only -> denied for employee role", async () => {
    mockSelectSequence(
      mockDb,
      [{ ...fakeDoc, categoryVisibility: "admin_only" }],
      [fakeEmployeeDept],
      [],
    );
    const result = await checkAccess(validUuid, "view", fakeCtx);
    expect(result).toBe(false);
  });

  // ---- 8. Default deny ----

  it("returns false when no grants and no category visibility", async () => {
    mockSelectSequence(
      mockDb,
      [{ ...fakeDoc, categoryVisibility: null }],
      [fakeEmployeeDept],
      [],
    );
    const result = await checkAccess(validUuid, "view", fakeCtx);
    expect(result).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// checkDocumentAccess (createAction-wrapped)
// ---------------------------------------------------------------------------

describe("checkDocumentAccess", () => {
  beforeEach(resetMocks);

  it("returns unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await checkDocumentAccess({ documentId: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns validation error for invalid documentId", async () => {
    const result = await checkDocumentAccess({
      documentId: "not-a-uuid",
    } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns hasAccess: true when caller is document owner", async () => {
    // fakeCtx has role="employee" so bypass won't trigger; use owner match instead
    mockSelectSequence(mockDb, [
      { ...fakeDoc, ownerEmployeeId: fakeCtx.employeeId },
    ]);
    const result = await checkDocumentAccess({ documentId: validUuid });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ hasAccess: true });
    }
  });

  it("returns hasAccess: false when access denied", async () => {
    // Doc exists but not owned, no grants, no category visibility
    mockSelectSequence(
      mockDb,
      [fakeDoc],
      [fakeEmployeeDept],
      [],
    );
    const result = await checkDocumentAccess({ documentId: validUuid });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ hasAccess: false });
    }
  });
});

// ---------------------------------------------------------------------------
// grantDocumentAccess
// ---------------------------------------------------------------------------

describe("grantDocumentAccess", () => {
  beforeEach(resetMocks);

  it("returns unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await grantDocumentAccess({
      documentId: validUuid,
      granteeType: "employee",
      granteeEmployeeId: validUuid2,
      accessType: "view",
    } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns validation error for missing granteeType fields", async () => {
    const result = await grantDocumentAccess({
      documentId: validUuid,
      granteeType: "employee",
      // missing granteeEmployeeId
      accessType: "view",
    } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("throws when document not found", async () => {
    // select doc -> empty (document not found)
    mockSelectSequence(mockDb, []);
    const result = await grantDocumentAccess({
      documentId: validUuid,
      granteeType: "employee",
      granteeEmployeeId: validUuid2,
      accessType: "view",
    } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Document not found");
  });

  it("throws when caller lacks manage permission", async () => {
    // select doc (doc exists check), then checkAccess flow:
    // checkAccess: select doc+category, select employee dept, select grants -> no grants
    mockSelectSequence(
      mockDb,
      [{ id: validUuid }], // doc exists
      [fakeDoc], // checkAccess doc query
      [fakeEmployeeDept], // checkAccess employee dept
      [], // checkAccess grants -> none
    );
    const result = await grantDocumentAccess({
      documentId: validUuid,
      granteeType: "employee",
      granteeEmployeeId: validUuid2,
      accessType: "view",
    } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe(
      "You don't have permission to manage access for this document",
    );
  });

  it("creates grant when caller has manage permission (owner)", async () => {
    const fakeGrant = {
      id: validUuid3,
      documentId: validUuid,
      granteeType: "employee",
      granteeEmployeeId: validUuid2,
      accessType: "view",
    };
    // select doc (exists check), checkAccess: doc with owner match
    mockSelectSequence(
      mockDb,
      [{ id: validUuid }], // doc exists
      [{ ...fakeDoc, ownerEmployeeId: fakeCtx.employeeId }], // checkAccess: owner match
    );
    mockInsertResult(mockDb, [fakeGrant]);
    const result = await grantDocumentAccess({
      documentId: validUuid,
      granteeType: "employee",
      granteeEmployeeId: validUuid2,
      accessType: "view",
    } as any);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(fakeGrant);
    }
  });
});

// ---------------------------------------------------------------------------
// revokeDocumentAccess
// ---------------------------------------------------------------------------

describe("revokeDocumentAccess", () => {
  beforeEach(resetMocks);

  it("returns unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await revokeDocumentAccess({ id: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns validation error for invalid id", async () => {
    const result = await revokeDocumentAccess({ id: "not-a-uuid" } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("throws when grant not found", async () => {
    mockSelectSequence(mockDb, []);
    const result = await revokeDocumentAccess({ id: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Access grant not found");
  });

  it("throws when caller lacks manage permission", async () => {
    // select grant, checkAccess: select doc+cat, select emp dept, select grants -> none
    mockSelectSequence(
      mockDb,
      [{ id: validUuid, documentId: validUuid2 }], // grant found
      [fakeDoc], // checkAccess doc
      [fakeEmployeeDept], // checkAccess emp dept
      [], // checkAccess grants -> none
    );
    const result = await revokeDocumentAccess({ id: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe(
      "You don't have permission to manage access for this document",
    );
  });

  it("deletes grant when caller has manage permission", async () => {
    // select grant, checkAccess: doc owner match
    mockSelectSequence(
      mockDb,
      [{ id: validUuid, documentId: validUuid2 }], // grant found
      [{ ...fakeDoc, ownerEmployeeId: fakeCtx.employeeId }], // checkAccess: owner
    );
    mockDeleteResult(mockDb, []);
    const result = await revokeDocumentAccess({ id: validUuid });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ revoked: true });
    }
  });
});

// ---------------------------------------------------------------------------
// listDocumentAccessGrants
// ---------------------------------------------------------------------------

describe("listDocumentAccessGrants", () => {
  beforeEach(resetMocks);

  it("returns unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await listDocumentAccessGrants({ documentId: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("throws when caller lacks manage permission", async () => {
    // checkAccess: doc exists, emp dept, no grants
    mockSelectSequence(mockDb, [fakeDoc], [fakeEmployeeDept], []);
    const result = await listDocumentAccessGrants({ documentId: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe(
      "You don't have permission to view access grants for this document",
    );
  });

  it("returns grants when caller has manage permission", async () => {
    const fakeGrants = [
      {
        id: validUuid2,
        documentId: validUuid,
        granteeType: "employee",
        granteeEmployeeId: validUuid3,
        granteeDepartmentId: null,
        granteeRole: null,
        accessType: "view",
        expiresAt: null,
        grantedAt: "2026-01-01",
        grantedBy: "user-123",
      },
    ];
    // checkAccess: owner match, then list grants query
    mockSelectSequence(
      mockDb,
      [{ ...fakeDoc, ownerEmployeeId: fakeCtx.employeeId }], // checkAccess: owner
      fakeGrants, // actual grants list
    );
    const result = await listDocumentAccessGrants({ documentId: validUuid });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(fakeGrants);
    }
  });
});

// ---------------------------------------------------------------------------
// getDocumentAccessLog
// ---------------------------------------------------------------------------

describe("getDocumentAccessLog", () => {
  beforeEach(resetMocks);

  it("returns unauthorized when not authenticated", async () => {
    authMode.current = "unauthorized";
    const result = await getDocumentAccessLog({ documentId: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("throws when caller lacks manage permission", async () => {
    // checkAccess: doc, emp dept, no grants
    mockSelectSequence(mockDb, [fakeDoc], [fakeEmployeeDept], []);
    const result = await getDocumentAccessLog({ documentId: validUuid });
    expect(result.success).toBe(false);
    expect(result.error).toBe(
      "You don't have permission to view the access log for this document",
    );
  });

  it("returns log entries when caller has manage permission", async () => {
    const fakeLogs = [
      {
        id: "log-1",
        documentId: validUuid,
        employeeId: validUuid2,
        employeeFirstName: "Test",
        employeeLastName: "User",
        action: "viewed",
        ipAddress: "127.0.0.1",
        accessedAt: "2026-01-15",
      },
    ];
    // checkAccess: owner match
    mockSelectSequence(
      mockDb,
      [{ ...fakeDoc, ownerEmployeeId: fakeCtx.employeeId }], // checkAccess: owner
    );
    // getDocumentAccessLog uses Promise.all with two selects
    // After checkAccess consumes 1 select, the Promise.all needs 2 more
    mockSelectSequence(
      mockDb,
      fakeLogs, // logs query
      [{ count: 1 }], // count query
    );
    const result = await getDocumentAccessLog({ documentId: validUuid });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ data: fakeLogs, total: 1 });
    }
  });
});
