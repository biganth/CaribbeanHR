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
  announcements: {
    id: "id",
    orgId: "org_id",
    title: "title",
    content: "content",
    targetAudience: "target_audience",
    targetDepartmentIds: "target_department_ids",
    targetLocationIds: "target_location_ids",
    targetEmployeeIds: "target_employee_ids",
    priority: "priority",
    isPinned: "is_pinned",
    showOnDashboard: "show_on_dashboard",
    publishAt: "publish_at",
    expiresAt: "expires_at",
    status: "status",
    requiresAcknowledgment: "requires_acknowledgment",
    createdAt: "created_at",
    updatedAt: "updated_at",
    createdBy: "created_by",
    publishedBy: "published_by",
  },
  announcementAcknowledgments: {
    id: "id",
    announcementId: "announcement_id",
    employeeId: "employee_id",
    acknowledgedAt: "acknowledged_at",
    orgId: "org_id",
  },
  employees: {
    id: "id",
    orgId: "org_id",
    departmentId: "department_id",
    locationId: "location_id",
    firstName: "first_name",
    lastName: "last_name",
    employeeNumber: "employee_number",
    employmentStatus: "employment_status",
    deletedAt: "deleted_at",
  },
  notifications: {},
  profiles: { id: "id", employeeId: "employee_id" },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import {
  listAnnouncements,
  listPortalAnnouncements,
  getAnnouncement,
  createAnnouncement,
  updateAnnouncement,
  publishAnnouncement,
  archiveAnnouncement,
  deleteAnnouncement,
  acknowledgeAnnouncement,
  getAcknowledgmentStats,
} from "../actions/announcements";

// --- Helpers ---------------------------------------------------------

const UUID1 = "00000000-0000-4000-8000-000000000001";
const UUID2 = "00000000-0000-4000-8000-000000000002";
const UUID3 = "00000000-0000-4000-8000-000000000003";

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

const fakeAnnouncement = {
  id: UUID1,
  title: "Company Picnic",
  content: "Join us for the annual picnic!",
  targetAudience: "all",
  targetDepartmentIds: null,
  targetLocationIds: null,
  targetEmployeeIds: null,
  priority: "normal",
  isPinned: false,
  showOnDashboard: true,
  publishAt: new Date("2026-01-15"),
  expiresAt: null,
  status: "draft",
  requiresAcknowledgment: false,
  createdAt: new Date("2026-01-10"),
  updatedAt: new Date("2026-01-10"),
  createdBy: "user-123",
  publishedBy: null,
};

// --- Tests -----------------------------------------------------------

describe("listAnnouncements", () => {
  beforeEach(resetMocks);

  it("returns paginated announcements with total count", async () => {
    const data = [fakeAnnouncement];
    mockSelectSequence(mockDb, data, [{ count: 1 }]);

    const result = await listAnnouncements({ limit: 20, offset: 0 });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ data, total: 1 });
  });

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await listAnnouncements({ limit: 20, offset: 0 });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });
});

describe("listPortalAnnouncements", () => {
  beforeEach(resetMocks);

  it("fetches employee info for audience targeting and returns announcements", async () => {
    const emp = { departmentId: UUID2, locationId: UUID3 };
    const portalAnnouncements = [
      { ...fakeAnnouncement, status: "published", acknowledgedAt: null },
    ];
    // select employee, select announcements, select count
    mockSelectSequence(mockDb, [emp], portalAnnouncements, [{ count: 1 }]);

    const result = await listPortalAnnouncements({ limit: 20, offset: 0 });

    expect(result.success).toBe(true);
    expect(result.data!.data).toHaveLength(1);
    expect(result.data!.data[0].isAcknowledged).toBe(false);
  });

  it("throws when employee record not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await listPortalAnnouncements({ limit: 20, offset: 0 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Employee record not found");
  });
});

describe("getAnnouncement", () => {
  beforeEach(resetMocks);

  it("returns a single announcement by id", async () => {
    mockSelectSequence(mockDb, [fakeAnnouncement]);

    const result = await getAnnouncement({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data!.title).toBe("Company Picnic");
  });

  it("throws when announcement not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await getAnnouncement({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Announcement not found");
  });
});

describe("createAnnouncement", () => {
  beforeEach(resetMocks);

  it("creates a draft announcement", async () => {
    const created = { ...fakeAnnouncement, id: UUID2 };
    mockInsertResult(mockDb, [created]);

    const result = await createAnnouncement({
      title: "Company Picnic",
      content: "Join us!",
      targetAudience: "all",
      priority: "normal",
      isPinned: false,
      showOnDashboard: true,
      requiresAcknowledgment: false,
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(created);
    expect(mockDb.insert).toHaveBeenCalled();
  });
});

describe("publishAnnouncement", () => {
  beforeEach(resetMocks);

  it("publishes a draft announcement", async () => {
    const published = { ...fakeAnnouncement, status: "published", publishedBy: "user-123" };
    mockSelectSequence(mockDb, [{ status: "draft" }]);
    mockUpdateResult(mockDb, [published]);

    const result = await publishAnnouncement({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data!.status).toBe("published");
  });

  it("rejects publishing a non-draft announcement", async () => {
    mockSelectSequence(mockDb, [{ status: "published" }]);

    const result = await publishAnnouncement({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Cannot publish");
  });
});

describe("archiveAnnouncement", () => {
  beforeEach(resetMocks);

  it("archives a published announcement", async () => {
    const archived = { ...fakeAnnouncement, status: "archived" };
    mockSelectSequence(mockDb, [{ status: "published" }]);
    mockUpdateResult(mockDb, [archived]);

    const result = await archiveAnnouncement({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data!.status).toBe("archived");
  });

  it("rejects archiving a draft announcement", async () => {
    mockSelectSequence(mockDb, [{ status: "draft" }]);

    const result = await archiveAnnouncement({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Cannot archive");
  });
});

describe("deleteAnnouncement", () => {
  beforeEach(resetMocks);

  it("deletes a draft announcement", async () => {
    mockSelectSequence(mockDb, [{ status: "draft" }]);

    const result = await deleteAnnouncement({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ deleted: true });
    expect(mockDb.delete).toHaveBeenCalled();
  });

  it("rejects deleting a published announcement", async () => {
    mockSelectSequence(mockDb, [{ status: "published" }]);

    const result = await deleteAnnouncement({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Only draft announcements can be deleted");
  });
});

describe("acknowledgeAnnouncement", () => {
  beforeEach(resetMocks);

  it("acknowledges a published announcement that requires acknowledgment", async () => {
    const fakeAck = { id: UUID2, announcementId: UUID1, employeeId: fakeCtx.employeeId };
    mockSelectSequence(mockDb, [
      { id: UUID1, requiresAcknowledgment: true, status: "published" },
    ]);
    mockInsertResult(mockDb, [fakeAck]);

    const result = await acknowledgeAnnouncement({ announcementId: UUID1 });

    expect(result.success).toBe(true);
  });

  it("rejects acknowledgment when announcement does not require it", async () => {
    mockSelectSequence(mockDb, [
      { id: UUID1, requiresAcknowledgment: false, status: "published" },
    ]);

    const result = await acknowledgeAnnouncement({ announcementId: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("does not require acknowledgment");
  });

  it("rejects acknowledgment of non-published announcement", async () => {
    mockSelectSequence(mockDb, [
      { id: UUID1, requiresAcknowledgment: true, status: "draft" },
    ]);

    const result = await acknowledgeAnnouncement({ announcementId: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Can only acknowledge published");
  });
});

describe("getAcknowledgmentStats", () => {
  beforeEach(resetMocks);

  it("returns targeted count, acknowledged count, rate and list for 'all' audience", async () => {
    const ann = { ...fakeAnnouncement, targetAudience: "all", status: "published" };
    const ackList = [
      { employeeId: UUID2, acknowledgedAt: new Date(), firstName: "Alice", lastName: "Smith", employeeNumber: "E001" },
    ];
    // select announcement, count employees, count acks, ack list
    mockSelectSequence(mockDb, [ann], [{ count: 10 }], [{ count: 1 }], ackList);

    const result = await getAcknowledgmentStats({ announcementId: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data!.totalTargeted).toBe(10);
    expect(result.data!.acknowledged).toBe(1);
    expect(result.data!.rate).toBe(10);
    expect(result.data!.acknowledgments).toHaveLength(1);
  });

  it("returns specific employee count for 'specific' audience", async () => {
    const ann = {
      ...fakeAnnouncement,
      targetAudience: "specific",
      targetEmployeeIds: [UUID1, UUID2, UUID3],
      status: "published",
    };
    // select announcement, count acks, ack list
    mockSelectSequence(mockDb, [ann], [{ count: 2 }], []);

    const result = await getAcknowledgmentStats({ announcementId: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data!.totalTargeted).toBe(3);
    expect(result.data!.acknowledged).toBe(2);
  });
});
