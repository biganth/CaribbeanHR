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
  documents: {
    id: "id",
    orgId: "org_id",
    title: "title",
    description: "description",
    fileName: "file_name",
    fileType: "file_type",
    fileSize: "file_size",
    categoryId: "category_id",
    ownerEmployeeId: "owner_employee_id",
    status: "status",
    isLatestVersion: "is_latest_version",
    expiresAt: "expires_at",
    createdAt: "created_at",
  },
  documentAcknowledgments: {
    id: "id",
    documentId: "document_id",
    employeeId: "employee_id",
    acknowledgedAt: "acknowledged_at",
    notes: "notes",
    orgId: "org_id",
  },
  documentAccess: {
    documentId: "document_id",
    granteeType: "grantee_type",
    granteeEmployeeId: "grantee_employee_id",
    orgId: "org_id",
  },
  documentExpirationAlerts: {
    id: "id",
    documentId: "document_id",
    alertDaysBefore: "alert_days_before",
    isRecurring: "is_recurring",
    status: "status",
    lastAlertSentAt: "last_alert_sent_at",
    nextAlertAt: "next_alert_at",
    alertCount: "alert_count",
    orgId: "org_id",
    createdAt: "created_at",
    createdBy: "created_by",
  },
  employees: {
    id: "id",
    orgId: "org_id",
    firstName: "first_name",
    lastName: "last_name",
    employeeNumber: "employee_number",
  },
  notifications: {},
  profiles: {
    id: "id",
    employeeId: "employee_id",
    orgId: "org_id",
    role: "role",
  },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import {
  acknowledgeDocument,
  listDocumentAcknowledgments,
  getAcknowledgmentStats,
  listMyPendingAcknowledgments,
} from "../actions/acknowledgments";

import {
  createExpirationAlert,
  listExpirationAlerts,
  dismissAlert,
  checkExpiringDocuments,
} from "../actions/expiration-alerts";

// --- Helpers ---------------------------------------------------------

const UUID1 = "00000000-0000-4000-8000-000000000001";
const UUID2 = "00000000-0000-4000-8000-000000000002";
const DOC_UUID = "00000000-0000-4000-8000-000000000010";

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

// --- Acknowledgment Tests -------------------------------------------

describe("acknowledgeDocument", () => {
  beforeEach(resetMocks);

  it("creates a new acknowledgment", async () => {
    // getEmployeeId (profile lookup), check existing ack (none found)
    mockSelectSequence(
      mockDb,
      [{ employeeId: fakeCtx.employeeId }],
      [],
    );
    mockInsertResult(mockDb, [{ id: UUID2 }]);

    const result = await acknowledgeDocument({ documentId: DOC_UUID });

    expect(result.success).toBe(true);
    expect(result.data!.alreadyAcknowledged).toBe(false);
    expect(result.data!.id).toBe(UUID2);
  });

  it("returns alreadyAcknowledged when duplicate", async () => {
    mockSelectSequence(
      mockDb,
      [{ employeeId: fakeCtx.employeeId }],
      [{ id: UUID1 }], // existing ack found
    );

    const result = await acknowledgeDocument({ documentId: DOC_UUID });

    expect(result.success).toBe(true);
    expect(result.data!.alreadyAcknowledged).toBe(true);
  });

  it("throws when no employee record linked", async () => {
    mockSelectSequence(mockDb, []); // no profile found

    const result = await acknowledgeDocument({ documentId: DOC_UUID });

    expect(result.success).toBe(false);
    expect(result.error).toContain("No employee record");
  });
});

describe("listDocumentAcknowledgments", () => {
  beforeEach(resetMocks);

  it("returns acknowledgments with employee info", async () => {
    const ackRows = [
      {
        id: UUID1,
        employeeId: "emp-1",
        firstName: "Alice",
        lastName: "Smith",
        employeeNumber: "E001",
        acknowledgedAt: new Date("2026-01-15"),
        notes: null,
      },
    ];
    mockSelectSequence(mockDb, ackRows, [{ count: 1 }]);

    const result = await listDocumentAcknowledgments({
      documentId: DOC_UUID,
      limit: 20,
      offset: 0,
    });

    expect(result.success).toBe(true);
    expect(result.data!.rows).toHaveLength(1);
    expect(result.data!.total).toBe(1);
  });
});

describe("getAcknowledgmentStats", () => {
  beforeEach(resetMocks);

  it("returns acknowledgment statistics", async () => {
    // totalGranted, totalAcknowledged
    mockSelectSequence(mockDb, [{ totalGranted: 10 }], [{ totalAcknowledged: 7 }]);

    const result = await getAcknowledgmentStats({ documentId: DOC_UUID });

    expect(result.success).toBe(true);
    expect(result.data!.totalGranted).toBe(10);
    expect(result.data!.totalAcknowledged).toBe(7);
    expect(result.data!.pending).toBe(3);
    expect(result.data!.percentage).toBe(70);
  });

  it("returns 0% when no grants exist", async () => {
    mockSelectSequence(mockDb, [{ totalGranted: 0 }], [{ totalAcknowledged: 0 }]);

    const result = await getAcknowledgmentStats({ documentId: DOC_UUID });

    expect(result.success).toBe(true);
    expect(result.data!.percentage).toBe(0);
  });
});

describe("listMyPendingAcknowledgments", () => {
  beforeEach(resetMocks);

  it("returns pending acknowledgments for the current employee", async () => {
    const rows = [
      {
        documentId: DOC_UUID,
        title: "Policy Doc",
        description: null,
        fileName: "policy.pdf",
        fileType: "pdf",
        fileSize: 1024,
        categoryId: null,
        status: "active",
        createdAt: new Date(),
        expiresAt: null,
        acknowledgedAt: null,
        acknowledgmentId: null,
      },
    ];
    // getEmployeeId, rows, count
    mockSelectSequence(
      mockDb,
      [{ employeeId: fakeCtx.employeeId }],
      rows,
      [{ count: 1 }],
    );

    const result = await listMyPendingAcknowledgments({
      limit: 20,
      offset: 0,
    });

    expect(result.success).toBe(true);
    expect(result.data!.rows).toHaveLength(1);
    expect(result.data!.total).toBe(1);
  });
});

// --- Expiration Alert Tests -----------------------------------------

describe("createExpirationAlert", () => {
  beforeEach(resetMocks);

  it("creates an expiration alert for a document with an expiry date", async () => {
    const futureDate = new Date("2026-06-01");
    mockSelectSequence(mockDb, [
      { id: DOC_UUID, expiresAt: futureDate, title: "Doc" },
    ]);
    const fakeAlert = {
      id: UUID1,
      documentId: DOC_UUID,
      alertDaysBefore: 30,
      isRecurring: false,
      status: "active",
    };
    mockInsertResult(mockDb, [fakeAlert]);

    const result = await createExpirationAlert({
      documentId: DOC_UUID,
      alertDaysBefore: 30,
      isRecurring: false,
    });

    expect(result.success).toBe(true);
    expect(result.data!.alertDaysBefore).toBe(30);
  });

  it("rejects when document has no expiration date", async () => {
    mockSelectSequence(mockDb, [
      { id: DOC_UUID, expiresAt: null, title: "Doc" },
    ]);

    const result = await createExpirationAlert({
      documentId: DOC_UUID,
      alertDaysBefore: 30,
      isRecurring: false,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("no expiration date");
  });
});

describe("listExpirationAlerts", () => {
  beforeEach(resetMocks);

  it("returns paginated expiration alerts", async () => {
    const rows = [
      {
        id: UUID1,
        documentId: DOC_UUID,
        documentTitle: "Policy",
        documentFileName: "policy.pdf",
        documentExpiresAt: new Date("2026-06-01"),
        alertDaysBefore: 30,
        isRecurring: false,
        status: "active",
        lastAlertSentAt: null,
        nextAlertAt: new Date("2026-05-02"),
        alertCount: 0,
        createdAt: new Date(),
      },
    ];
    mockSelectSequence(mockDb, rows, [{ count: 1 }]);

    const result = await listExpirationAlerts({ limit: 20, offset: 0 });

    expect(result.success).toBe(true);
    expect(result.data!.rows).toHaveLength(1);
    expect(result.data!.total).toBe(1);
  });
});

describe("dismissAlert", () => {
  beforeEach(resetMocks);

  it("dismisses an active alert", async () => {
    mockUpdateResult(mockDb, [{ id: UUID1 }]);

    const result = await dismissAlert({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data!.id).toBe(UUID1);
  });

  it("throws when alert not found", async () => {
    mockUpdateResult(mockDb, []);

    const result = await dismissAlert({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Alert not found");
  });
});

describe("checkExpiringDocuments", () => {
  beforeEach(resetMocks);

  it("returns dry-run results without sending notifications", async () => {
    const dueAlerts = [
      {
        alertId: UUID1,
        documentId: DOC_UUID,
        alertDaysBefore: 30,
        isRecurring: false,
        alertCount: 0,
        documentTitle: "Policy",
        documentExpiresAt: new Date("2026-02-15"),
        ownerEmployeeId: "emp-1",
      },
    ];
    mockSelectSequence(mockDb, dueAlerts);

    const result = await checkExpiringDocuments({ dryRun: true });

    expect(result.success).toBe(true);
    expect(result.data!.dryRun).toBe(true);
    expect(result.data!.checked).toBe(1);
  });
});
