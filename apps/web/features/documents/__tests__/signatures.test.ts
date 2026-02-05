import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  mockSelectSequence,
  mockInsertResult,
  mockUpdateResult,
  createChain,
  drizzleOperators,
} from "../../../test-utils";

// --- Hoisted mocks ---------------------------------------------------

const { mockWithAuth, mockRevalidatePath, mockDb, authMode, fakeCtx, mockHeaders } =
  await vi.hoisted(async () => {
    const { createMockDb } = await import("../../../test-utils/mock-db");
    const { createMockAuth } = await import("../../../test-utils/mock-auth");
    const mockDb = createMockDb();
    const { mockWithAuth, mockRevalidatePath, authMode, fakeCtx } =
      createMockAuth();

    const mockHeaders = vi.fn().mockResolvedValue({
      get: (name: string) => {
        if (name === "x-forwarded-for") return "1.2.3.4";
        if (name === "user-agent") return "TestBrowser/1.0";
        return null;
      },
    });

    return { mockWithAuth, mockRevalidatePath, mockDb, authMode, fakeCtx, mockHeaders };
  });

// --- vi.mock calls ---------------------------------------------------

vi.mock("@poultry-pro/auth", () => ({
  withAuth: mockWithAuth,
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("next/headers", () => ({
  headers: mockHeaders,
}));

vi.mock("@poultry-pro/db", () => ({
  db: mockDb,
  signatureRequests: {
    id: "id",
    orgId: "org_id",
    documentId: "document_id",
    title: "title",
    message: "message",
    status: "status",
    totalRecipients: "total_recipients",
    completedRecipients: "completed_recipients",
    sentAt: "sent_at",
    completedAt: "completed_at",
    expiresAt: "expires_at",
    createdAt: "created_at",
    createdBy: "created_by",
  },
  signatureRequestRecipients: {
    id: "id",
    requestId: "request_id",
    employeeId: "employee_id",
    orgId: "org_id",
    status: "status",
    signOrder: "sign_order",
    signedAt: "signed_at",
    signatureData: "signature_data",
    signatureType: "signature_type",
    ipAddress: "ip_address",
    userAgent: "user_agent",
    declinedAt: "declined_at",
    declinedReason: "declined_reason",
    createdAt: "created_at",
  },
  documents: {
    id: "id",
    orgId: "org_id",
    title: "title",
    fileName: "file_name",
  },
  employees: {
    id: "id",
    orgId: "org_id",
    firstName: "first_name",
    lastName: "last_name",
  },
  notifications: {},
  profiles: {
    id: "id",
    employeeId: "employee_id",
    orgId: "org_id",
  },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import {
  createSignatureRequest,
  sendSignatureRequest,
  signDocument,
  declineSignature,
  cancelSignatureRequest,
  listSignatureRequests,
  getSignatureRequest,
  listMyPendingSignatures,
} from "../actions/signatures";

// --- Helpers ---------------------------------------------------------

const UUID1 = "00000000-0000-4000-8000-000000000001";
const UUID2 = "00000000-0000-4000-8000-000000000002";
const UUID3 = "00000000-0000-4000-8000-000000000003";
const DOC_UUID = "00000000-0000-4000-8000-000000000010";
const EMP1 = "00000000-0000-4000-8000-000000000020";
const EMP2 = "00000000-0000-4000-8000-000000000021";

function resetMocks() {
  mockDb.select.mockReset();
  mockDb.insert.mockReset();
  mockDb.update.mockReset();
  mockDb.delete.mockReset();
  mockDb.execute.mockReset();
  mockDb.transaction.mockReset();
  mockDb.select.mockImplementation(() => createChain());
  mockDb.insert.mockImplementation(() => createChain());
  mockDb.update.mockImplementation(() => createChain());
  mockDb.delete.mockImplementation(() => createChain());
  mockDb.execute.mockResolvedValue([]);
  mockDb.transaction.mockImplementation(
    async (callback: (tx: any) => Promise<any>) => callback(mockDb),
  );

  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

const fakeRequest = {
  id: UUID1,
  documentId: DOC_UUID,
  title: "Sign employment contract",
  message: "Please sign this contract",
  status: "draft",
  totalRecipients: 2,
  completedRecipients: 0,
  sentAt: null,
  completedAt: null,
  expiresAt: null,
  createdAt: new Date("2026-01-01"),
  createdBy: "user-123",
  orgId: "org-456",
};

// --- Tests -----------------------------------------------------------

describe("createSignatureRequest", () => {
  beforeEach(resetMocks);

  it("creates a signature request with recipients in a transaction", async () => {
    // verify document, verify employees
    mockSelectSequence(
      mockDb,
      [{ id: DOC_UUID, title: "Contract" }],
      [{ id: EMP1 }, { id: EMP2 }],
    );

    mockDb.transaction.mockImplementation(async (fn: Function) => {
      mockInsertResult(mockDb, [fakeRequest]);
      return fn(mockDb);
    });

    const result = await createSignatureRequest({
      documentId: DOC_UUID,
      title: "Sign employment contract",
      recipients: [
        { employeeId: EMP1, signOrder: 1 },
        { employeeId: EMP2, signOrder: 2 },
      ],
    });

    expect(result.success).toBe(true);
    expect(result.data!.title).toBe("Sign employment contract");
  });

  it("rejects when document not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await createSignatureRequest({
      documentId: DOC_UUID,
      title: "Sign it",
      recipients: [{ employeeId: EMP1, signOrder: 1 }],
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Document not found");
  });

  it("rejects invalid employee IDs", async () => {
    mockSelectSequence(
      mockDb,
      [{ id: DOC_UUID, title: "Contract" }],
      [{ id: EMP1 }],
    );

    const result = await createSignatureRequest({
      documentId: DOC_UUID,
      title: "Sign it",
      recipients: [
        { employeeId: EMP1, signOrder: 1 },
        { employeeId: EMP2, signOrder: 2 },
      ],
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Invalid employee IDs");
  });
});

describe("sendSignatureRequest", () => {
  beforeEach(resetMocks);

  it("transitions a draft request to pending and notifies first-order recipients", async () => {
    const pending = { ...fakeRequest, status: "pending", sentAt: new Date() };
    // fetch request
    mockSelectSequence(mockDb, [{ ...fakeRequest }]);
    mockUpdateResult(mockDb, [pending]);
    // fetch recipients, then resolveUserIdFromEmployee
    mockSelectSequence(mockDb,
      [
        { employeeId: EMP1, signOrder: 1 },
        { employeeId: EMP2, signOrder: 2 },
      ],
      [{ id: "user-emp1" }],
    );
    mockInsertResult(mockDb, [{ id: UUID2 }]);

    const result = await sendSignatureRequest({ requestId: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data!.status).toBe("pending");
  });

  it("rejects sending a non-draft request", async () => {
    mockSelectSequence(mockDb, [{ ...fakeRequest, status: "pending" }]);

    const result = await sendSignatureRequest({ requestId: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Only draft requests");
  });
});

describe("signDocument", () => {
  beforeEach(resetMocks);

  it("rejects when employee has no linked account", async () => {
    const origEmployeeId = fakeCtx.employeeId;
    fakeCtx.employeeId = "";

    const result = await signDocument({
      requestId: UUID1,
      signatureData: "base64data",
      signatureType: "drawn",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("No employee record");

    fakeCtx.employeeId = origEmployeeId;
  });

  it("rejects when request is not pending", async () => {
    mockSelectSequence(mockDb, [{ ...fakeRequest, status: "completed" }]);

    const result = await signDocument({
      requestId: UUID1,
      signatureData: "base64data",
      signatureType: "drawn",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not active");
  });
});

describe("declineSignature", () => {
  beforeEach(resetMocks);

  it("declines a pending signature and notifies creator", async () => {
    const recipientRow = {
      id: UUID2,
      requestId: UUID1,
      employeeId: fakeCtx.employeeId,
      status: "pending",
      orgId: "org-456",
    };
    // select request, select recipient
    mockSelectSequence(
      mockDb,
      [{ ...fakeRequest, status: "pending" }],
      [recipientRow],
    );
    const declinedRecipient = { ...recipientRow, status: "declined" };
    mockUpdateResult(mockDb, [declinedRecipient]);
    mockInsertResult(mockDb, [{ id: UUID3 }]);

    const result = await declineSignature({
      requestId: UUID1,
      reason: "Not my document",
    });

    expect(result.success).toBe(true);
    expect(result.data!.status).toBe("declined");
  });
});

describe("cancelSignatureRequest", () => {
  beforeEach(resetMocks);

  it("cancels a pending request by the creator", async () => {
    const cancelled = { ...fakeRequest, status: "cancelled" };
    mockSelectSequence(mockDb, [{ ...fakeRequest, status: "pending", createdBy: "user-123" }]);
    mockUpdateResult(mockDb, [cancelled]);

    const result = await cancelSignatureRequest({ requestId: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data!.status).toBe("cancelled");
  });

  it("rejects cancelling a completed request", async () => {
    mockSelectSequence(mockDb, [
      { ...fakeRequest, status: "completed", createdBy: "user-123" },
    ]);

    const result = await cancelSignatureRequest({ requestId: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Cannot cancel");
  });
});

describe("listSignatureRequests", () => {
  beforeEach(resetMocks);

  it("returns paginated signature requests", async () => {
    // Promise.all: data select + count select
    const data = [{ ...fakeRequest, documentTitle: "Contract" }];
    mockSelectSequence(mockDb, data, [{ count: 1 }]);

    const result = await listSignatureRequests({
      limit: 20,
      offset: 0,
    });

    expect(result.success).toBe(true);
    expect(result.data!.data).toHaveLength(1);
    expect(result.data!.total).toBe(1);
  });
});

describe("getSignatureRequest", () => {
  beforeEach(resetMocks);

  it("returns request with recipients", async () => {
    const requestData = {
      ...fakeRequest,
      documentTitle: "Contract",
      documentFileName: "contract.pdf",
    };
    const recipients = [
      {
        id: UUID2,
        employeeId: EMP1,
        firstName: "Alice",
        lastName: "Smith",
        status: "signed",
        signedAt: new Date(),
        signatureType: "draw",
        declinedAt: null,
        declinedReason: null,
        signOrder: 1,
        createdAt: new Date(),
      },
    ];
    // select request, select recipients
    mockSelectSequence(mockDb, [requestData], recipients);

    const result = await getSignatureRequest({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data!.title).toBe("Sign employment contract");
    expect(result.data!.recipients).toHaveLength(1);
  });

  it("throws when request not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await getSignatureRequest({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Signature request not found");
  });
});

describe("listMyPendingSignatures", () => {
  beforeEach(resetMocks);

  it("returns pending signatures for current employee", async () => {
    // Promise.all: data select + count select
    const data = [
      {
        recipientId: UUID2,
        requestId: UUID1,
        requestTitle: "Sign contract",
        requestMessage: null,
        documentId: DOC_UUID,
        documentTitle: "Contract",
        signOrder: 1,
        expiresAt: null,
        sentAt: new Date(),
      },
    ];
    mockSelectSequence(mockDb, data, [{ count: 1 }]);

    const result = await listMyPendingSignatures({ limit: 20, offset: 0 });

    expect(result.success).toBe(true);
    expect(result.data!.data).toHaveLength(1);
    expect(result.data!.total).toBe(1);
  });
});
