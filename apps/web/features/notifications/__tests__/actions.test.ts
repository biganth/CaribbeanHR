import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  mockSelectSequence,
  mockInsertResult,
  mockUpdateResult,
  mockDeleteResult,
  resetMockDb,
  drizzleOperators,
} from "../../../test-utils";

// --- Hoisted mocks ---------------------------------------------------

const { mockWithAuth, mockRevalidatePath, mockDb, authMode } = await vi.hoisted(
  async () => {
    const { createMockDb } = await import("../../../test-utils/mock-db");
    const { createMockAuth } = await import("../../../test-utils/mock-auth");
    const mockDb = createMockDb();
    const { mockWithAuth, mockRevalidatePath, authMode } = createMockAuth();
    return { mockWithAuth, mockRevalidatePath, mockDb, authMode };
  },
);

// --- vi.mock calls ---------------------------------------------------

vi.mock("@poultry-pro/auth", () => ({
  withAuth: mockWithAuth,
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@poultry-pro/db", () => ({
  db: mockDb,
  notifications: {
    id: "id",
    recipientId: "recipient_id",
    orgId: "org_id",
    type: "type",
    title: "title",
    message: "message",
    actionUrl: "action_url",
    priority: "priority",
    entityType: "entity_type",
    entityId: "entity_id",
    isRead: "is_read",
    readAt: "read_at",
    isArchived: "is_archived",
    createdAt: "created_at",
    createdBy: "created_by",
  },
  notificationPreferences: {
    id: "id",
    userId: "user_id",
    orgId: "org_id",
    notificationType: "notification_type",
    inApp: "in_app",
    email: "email",
    push: "push",
    frequency: "frequency",
  },
  profiles: {
    id: "id",
    employee_id: "employee_id",
  },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  archiveNotification,
  archiveAllRead,
  deleteNotification,
  createNotification,
} from "../actions/notifications";
import {
  getPreferences,
  updatePreference,
  updatePreferencesBatch,
} from "../actions/preferences";

// --- Helpers ---------------------------------------------------------

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

const VALID_UUID = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";

// --- Notification CRUD Tests -----------------------------------------

describe("listNotifications", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await listNotifications({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns notifications with pagination and unread count", async () => {
    const notifs = [
      { id: "n-1", title: "Time off approved", isRead: false },
      { id: "n-2", title: "Welcome", isRead: true },
    ];

    // resolveRecipientId (profile lookup), then Promise.all: data, count, unreadCount
    mockSelectSequence(
      mockDb,
      [{ employeeId: "emp-1" }],
      notifs,
      [{ count: 2 }],
      [{ count: 1 }],
    );

    const result = await listNotifications({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.data).toHaveLength(2);
      expect(result.data.unreadCount).toBe(1);
      expect(result.data.pagination.total).toBe(2);
    }
  });
});

describe("markNotificationRead", () => {
  beforeEach(resetMocks);

  it("returns error when notification not found", async () => {
    mockUpdateResult(mockDb, []);

    const result = await markNotificationRead({ id: VALID_UUID });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("marks notification as read successfully", async () => {
    const updated = { id: VALID_UUID, isRead: true, readAt: new Date() };
    mockUpdateResult(mockDb, [updated]);

    const result = await markNotificationRead({ id: VALID_UUID });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(updated);
  });
});

describe("markAllNotificationsRead", () => {
  beforeEach(resetMocks);

  it("marks all unread notifications as read", async () => {
    // resolveRecipientId, then update
    mockSelectSequence(mockDb, [{ employeeId: "emp-1" }]);

    const result = await markAllNotificationsRead({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.success).toBe(true);
    }
  });
});

describe("archiveNotification", () => {
  beforeEach(resetMocks);

  it("returns error when notification not found", async () => {
    mockUpdateResult(mockDb, []);

    const result = await archiveNotification({ id: VALID_UUID });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("archives notification successfully", async () => {
    const updated = { id: VALID_UUID, isArchived: true };
    mockUpdateResult(mockDb, [updated]);

    const result = await archiveNotification({ id: VALID_UUID });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(updated);
  });
});

describe("archiveAllRead", () => {
  beforeEach(resetMocks);

  it("archives all read notifications and returns count", async () => {
    // resolveRecipientId, then update returning
    mockSelectSequence(mockDb, [{ employeeId: "emp-1" }]);
    mockUpdateResult(mockDb, [{ id: "n-1" }, { id: "n-2" }]);

    const result = await archiveAllRead({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.archivedCount).toBe(2);
    }
  });
});

describe("deleteNotification", () => {
  beforeEach(resetMocks);

  it("returns error when notification not found", async () => {
    mockDeleteResult(mockDb, []);

    const result = await deleteNotification({ id: VALID_UUID });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("deletes notification successfully", async () => {
    mockDeleteResult(mockDb, [{ id: VALID_UUID }]);

    const result = await deleteNotification({ id: VALID_UUID });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.success).toBe(true);
    }
  });
});

describe("createNotification", () => {
  beforeEach(resetMocks);

  it("skips when in-app is disabled for this type", async () => {
    // Preference check: inApp disabled
    mockSelectSequence(mockDb, [
      { inApp: false, frequency: "immediate" },
    ]);

    const result = await createNotification({
      recipientId: VALID_UUID,
      type: "time_off_approved",
      title: "Approved",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.skipped).toBe(true);
      expect(result.data.reason).toBe("in_app_disabled");
    }
  });

  it("skips when frequency is never", async () => {
    mockSelectSequence(mockDb, [
      { inApp: true, frequency: "never" },
    ]);

    const result = await createNotification({
      recipientId: VALID_UUID,
      type: "time_off_approved",
      title: "Approved",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.skipped).toBe(true);
      expect(result.data.reason).toBe("frequency_never");
    }
  });

  it("creates notification when no preference exists", async () => {
    const notif = {
      id: "n-1",
      recipientId: VALID_UUID,
      type: "time_off_approved",
      title: "Approved",
    };

    // No existing preference
    mockSelectSequence(mockDb, []);
    mockInsertResult(mockDb, [notif]);

    const result = await createNotification({
      recipientId: VALID_UUID,
      type: "time_off_approved",
      title: "Approved",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.skipped).toBe(false);
      expect(result.data.notification).toEqual(notif);
    }
  });
});

// --- Preferences Tests -----------------------------------------------

describe("getPreferences", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await getPreferences({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns all preferences for current user", async () => {
    const prefs = [
      { id: "p-1", notificationType: "time_off_approved", inApp: true },
      { id: "p-2", notificationType: "announcement", inApp: false },
    ];

    mockSelectSequence(mockDb, prefs);

    const result = await getPreferences({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toHaveLength(2);
    }
  });
});

describe("updatePreference", () => {
  beforeEach(resetMocks);

  it("updates existing preference", async () => {
    const existing = { id: "p-1", notificationType: "time_off_approved" };
    const updated = { ...existing, inApp: false };

    mockSelectSequence(mockDb, [existing]);
    mockUpdateResult(mockDb, [updated]);

    const result = await updatePreference({
      notificationType: "time_off_approved",
      inApp: false,
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(updated);
  });

  it("creates new preference when none exists", async () => {
    const created = {
      id: "p-new",
      notificationType: "announcement",
      inApp: true,
      email: true,
      push: false,
      frequency: "immediate",
    };

    mockSelectSequence(mockDb, []);
    mockInsertResult(mockDb, [created]);

    const result = await updatePreference({
      notificationType: "announcement",
      inApp: true,
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(created);
  });
});

describe("updatePreferencesBatch", () => {
  beforeEach(resetMocks);

  it("processes batch of preferences (mix of update and create)", async () => {
    const existingPref = { id: "p-1" };
    const updatedPref = { id: "p-1", inApp: false, email: true, push: false, frequency: "immediate" };
    const createdPref = { id: "p-2", notificationType: "announcement", inApp: true, email: false, push: false, frequency: "daily_digest" };

    // First pref: exists -> update
    // Second pref: doesn't exist -> create
    mockSelectSequence(mockDb, [existingPref], []);
    mockUpdateResult(mockDb, [updatedPref]);
    mockInsertResult(mockDb, [createdPref]);

    const result = await updatePreferencesBatch({
      preferences: [
        {
          notificationType: "time_off_approved",
          inApp: false,
          email: true,
          push: false,
          frequency: "immediate",
        },
        {
          notificationType: "announcement",
          inApp: true,
          email: false,
          push: false,
          frequency: "daily_digest",
        },
      ],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toHaveLength(2);
    }
  });
});
