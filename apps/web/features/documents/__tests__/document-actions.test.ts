import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  mockSelectSequence,
  mockInsertResult,
  mockUpdateResult,
  createChain,
  drizzleOperators,
} from "../../../test-utils";

// --- Hoisted mocks ---------------------------------------------------

const {
  mockWithAuth,
  mockRevalidatePath,
  mockDb,
  authMode,
  fakeCtx,
  mockCheckAccess,
  mockCreateAdminClient,
  mockStorageUpload,
  mockStorageRemove,
  mockStorageCreateSignedUrl,
} = await vi.hoisted(async () => {
  const { createMockDb } = await import("../../../test-utils/mock-db");
  const { createMockAuth } = await import("../../../test-utils/mock-auth");
  const mockDb = createMockDb();
  const { mockWithAuth, mockRevalidatePath, authMode, fakeCtx } =
    createMockAuth({ role: "super_admin" });

  const mockStorageUpload = vi.fn().mockResolvedValue({ error: null });
  const mockStorageRemove = vi.fn().mockResolvedValue({ error: null });
  const mockStorageCreateSignedUrl = vi.fn().mockResolvedValue({
    data: { signedUrl: "https://storage.example.com/signed-url" },
    error: null,
  });

  const mockCreateAdminClient = vi.fn(() => ({
    storage: {
      from: () => ({
        upload: mockStorageUpload,
        remove: mockStorageRemove,
        createSignedUrl: mockStorageCreateSignedUrl,
      }),
    },
  }));

  const mockCheckAccess = vi.fn().mockResolvedValue(true);

  return {
    mockWithAuth,
    mockRevalidatePath,
    mockDb,
    authMode,
    fakeCtx,
    mockCheckAccess,
    mockCreateAdminClient,
    mockStorageUpload,
    mockStorageRemove,
    mockStorageCreateSignedUrl,
  };
});

// --- vi.mock calls ---------------------------------------------------

vi.mock("@poultry-pro/auth", () => ({
  withAuth: mockWithAuth,
  createAdminClient: mockCreateAdminClient,
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@poultry-pro/db", () => ({
  db: mockDb,
  documents: {
    id: "id",
    orgId: "org_id",
    title: "title",
    description: "description",
    fileName: "file_name",
    fileType: "file_type",
    fileSize: "file_size",
    mimeType: "mime_type",
    storagePath: "storage_path",
    categoryId: "category_id",
    ownerEmployeeId: "owner_employee_id",
    tags: "tags",
    status: "status",
    parentDocumentId: "parent_document_id",
    versionNumber: "version_number",
    isLatestVersion: "is_latest_version",
    expiresAt: "expires_at",
    templateId: "template_id",
    createdAt: "created_at",
    updatedAt: "updated_at",
    createdBy: "created_by",
    updatedBy: "updated_by",
  },
  documentAccess: {
    granteeType: "grantee_type",
    granteeEmployeeId: "grantee_employee_id",
    granteeDepartmentId: "grantee_department_id",
    granteeRole: "grantee_role",
    id: "id",
    documentId: "document_id",
    orgId: "org_id",
    expiresAt: "expires_at",
  },
  documentCategories: {
    id: "id",
    name: "name",
    visibility: "visibility",
    orgId: "org_id",
  },
  documentAccessLog: {
    id: "id",
    documentId: "document_id",
    employeeId: "employee_id",
    action: "action",
    orgId: "org_id",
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

vi.mock("../actions/document-access", () => ({
  checkAccess: mockCheckAccess,
}));

// --- Import after mocks ---------------------------------------------

import {
  listDocuments,
  getDocument,
  updateDocument,
  archiveDocument,
  restoreDocument,
  deleteDocument,
  getDocumentDownloadUrl,
  getDocumentVersions,
  logDocumentView,
} from "../actions/documents";

// --- Helpers ---------------------------------------------------------

const UUID1 = "00000000-0000-4000-8000-000000000001";
const UUID2 = "00000000-0000-4000-8000-000000000002";

function resetMocks() {
  // Use mockReset to clear queued mockReturnValueOnce values
  mockDb.select.mockReset();
  mockDb.insert.mockReset();
  mockDb.update.mockReset();
  mockDb.delete.mockReset();
  mockDb.execute.mockReset();
  mockDb.transaction.mockReset();
  // Re-establish defaults
  mockDb.select.mockImplementation(() => createChain());
  mockDb.insert.mockImplementation(() => createChain());
  mockDb.update.mockImplementation(() => createChain());
  mockDb.delete.mockImplementation(() => createChain());
  mockDb.execute.mockResolvedValue([]);
  mockDb.transaction.mockImplementation(
    async (callback: (tx: any) => Promise<any>) => callback(mockDb),
  );

  mockRevalidatePath.mockClear();
  mockCheckAccess.mockReset().mockResolvedValue(true);
  mockStorageUpload.mockReset().mockResolvedValue({ error: null });
  mockStorageRemove.mockReset().mockResolvedValue({ error: null });
  mockStorageCreateSignedUrl.mockReset().mockResolvedValue({
    data: { signedUrl: "https://storage.example.com/signed-url" },
    error: null,
  });
  authMode.current = "success";
}

const fakeDocument = {
  id: UUID1,
  title: "Employee Handbook",
  description: "Company policies",
  fileName: "handbook.pdf",
  fileType: "pdf",
  fileSize: 1024,
  mimeType: "application/pdf",
  storagePath: "org-456/documents/123-handbook.pdf",
  categoryId: null,
  categoryName: null,
  ownerEmployeeId: null,
  tags: null,
  status: "active",
  parentDocumentId: null,
  versionNumber: 1,
  isLatestVersion: true,
  expiresAt: null,
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
  createdBy: "user-123",
  updatedBy: "user-123",
};

// --- Tests -----------------------------------------------------------
// Note: fakeCtx.role = "super_admin" so listDocuments bypasses access-control
// branch (no employee department lookup). This simplifies mock sequences.

describe("listDocuments", () => {
  beforeEach(resetMocks);

  it("returns paginated documents with total count", async () => {
    // bypass role: Promise.all([data select, count select])
    mockSelectSequence(mockDb, [fakeDocument], [{ count: 1 }]);

    const result = await listDocuments({
      limit: 20,
      offset: 0,
      sortBy: "createdAt",
      sortOrder: "desc",
    });

    expect(result.success).toBe(true);
    expect(result.data!.data).toHaveLength(1);
    expect(result.data!.total).toBe(1);
  });

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await listDocuments({
      limit: 20,
      offset: 0,
      sortBy: "createdAt",
      sortOrder: "desc",
    });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });
});

describe("getDocument", () => {
  beforeEach(resetMocks);

  it("returns a single document by id", async () => {
    mockSelectSequence(mockDb, [fakeDocument]);

    const result = await getDocument({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data!.title).toBe("Employee Handbook");
    expect(mockCheckAccess).toHaveBeenCalledWith(UUID1, "view", expect.any(Object));
  });

  it("throws when document not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await getDocument({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Document not found");
  });

  it("throws when access denied", async () => {
    mockSelectSequence(mockDb, [fakeDocument]);
    mockCheckAccess.mockResolvedValue(false);

    const result = await getDocument({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("don't have access");
  });
});

describe("updateDocument", () => {
  beforeEach(resetMocks);

  it("updates document metadata", async () => {
    const updated = { ...fakeDocument, title: "Updated Handbook" };
    mockSelectSequence(mockDb, [{ id: UUID1, status: "active" }]);
    mockUpdateResult(mockDb, [updated]);

    const result = await updateDocument({ id: UUID1, title: "Updated Handbook" });

    expect(result.success).toBe(true);
    expect(result.data!.title).toBe("Updated Handbook");
    expect(mockCheckAccess).toHaveBeenCalledWith(UUID1, "edit", expect.any(Object));
  });

  it("throws when document not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await updateDocument({ id: UUID1, title: "X" });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Document not found");
  });
});

describe("archiveDocument", () => {
  beforeEach(resetMocks);

  it("archives an active document", async () => {
    const archived = { ...fakeDocument, status: "archived" };
    mockSelectSequence(mockDb, [{ status: "active" }]);
    mockUpdateResult(mockDb, [archived]);

    const result = await archiveDocument({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data!.status).toBe("archived");
  });

  it("rejects archiving an already-archived document", async () => {
    mockSelectSequence(mockDb, [{ status: "archived" }]);

    const result = await archiveDocument({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("already archived");
  });
});

describe("restoreDocument", () => {
  beforeEach(resetMocks);

  it("restores an archived document", async () => {
    const restored = { ...fakeDocument, status: "active" };
    mockSelectSequence(mockDb, [{ status: "archived" }]);
    mockUpdateResult(mockDb, [restored]);

    const result = await restoreDocument({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data!.status).toBe("active");
  });

  it("rejects restoring a non-archived document", async () => {
    mockSelectSequence(mockDb, [{ status: "active" }]);

    const result = await restoreDocument({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Only archived documents");
  });
});

describe("deleteDocument", () => {
  beforeEach(resetMocks);

  it("deletes a draft document and removes from storage", async () => {
    mockSelectSequence(mockDb, [
      { status: "draft", storagePath: "org/docs/file.pdf" },
    ]);

    const result = await deleteDocument({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ deleted: true });
    expect(mockStorageRemove).toHaveBeenCalledWith(["org/docs/file.pdf"]);
    expect(mockDb.delete).toHaveBeenCalled();
  });

  it("rejects deleting a non-draft document", async () => {
    mockSelectSequence(mockDb, [
      { status: "active", storagePath: "org/docs/file.pdf" },
    ]);

    const result = await deleteDocument({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Only draft documents");
  });
});

describe("getDocumentDownloadUrl", () => {
  beforeEach(resetMocks);

  it("returns a signed download URL", async () => {
    mockSelectSequence(mockDb, [
      { storagePath: "org/docs/file.pdf", fileName: "handbook.pdf" },
    ]);
    mockInsertResult(mockDb, [{ id: UUID2 }]);

    const result = await getDocumentDownloadUrl({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data!.url).toBe("https://storage.example.com/signed-url");
    expect(result.data!.fileName).toBe("handbook.pdf");
  });

  it("throws when document not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await getDocumentDownloadUrl({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Document not found");
  });
});

describe("getDocumentVersions", () => {
  beforeEach(resetMocks);

  it("returns version chain for a document", async () => {
    const versions = [
      { id: UUID1, title: "v2", version_number: 2, is_latest_version: true },
      { id: UUID2, title: "v1", version_number: 1, is_latest_version: false },
    ];
    // select doc, then walk-up loop has no parent (parentDocumentId is null)
    mockSelectSequence(mockDb, [{ id: UUID1, parentDocumentId: null }]);
    mockDb.execute.mockResolvedValue(versions);

    const result = await getDocumentVersions({ documentId: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(2);
  });

  it("throws when document not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await getDocumentVersions({ documentId: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Document not found");
  });
});

describe("logDocumentView", () => {
  beforeEach(resetMocks);

  it("logs a view for an accessible document", async () => {
    mockSelectSequence(mockDb, [{ id: UUID1 }]);
    mockInsertResult(mockDb, [{ id: UUID2 }]);

    const result = await logDocumentView({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ logged: true });
  });
});
