import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  mockSelectSequence,
  mockInsertResult,
  mockUpdateResult,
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
  locations: {
    id: "id",
    orgId: "org_id",
    name: "name",
    addressLine1: "address_line_1",
    addressLine2: "address_line_2",
    city: "city",
    parish: "parish",
    postalCode: "postal_code",
    country: "country",
    phone: "phone",
    timezone: "timezone",
    isHeadquarters: "is_headquarters",
    isActive: "is_active",
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at",
  },
  employees: {
    id: "id",
    orgId: "org_id",
    locationId: "location_id",
    deletedAt: "deleted_at",
  },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import { createLocation } from "../actions/create-location";
import { listLocations } from "../actions/list-locations";
import { updateLocation } from "../actions/update-location";
import { deleteLocation } from "../actions/delete-location";

// --- Helpers ---------------------------------------------------------

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

const VALID_UUID = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";

// --- Tests -----------------------------------------------------------

describe("createLocation", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await createLocation({ name: "HQ" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns Forbidden when missing permission", async () => {
    authMode.current = "forbidden";
    const result = await createLocation({ name: "HQ" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });

  it("returns fieldErrors when validation fails", async () => {
    const result = await createLocation({ name: "" } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
    expect(result.fieldErrors).toBeDefined();
  });

  it("rejects duplicate name within the same org", async () => {
    mockSelectSequence(mockDb, [{ id: "existing-loc" }]);

    const result = await createLocation({ name: "Head Office" });

    expect(result.success).toBe(false);
    expect(result.error).toContain("name already exists");
  });

  it("creates location successfully", async () => {
    const newLoc = {
      id: "loc-1",
      name: "Head Office",
      orgId: "org-456",
      country: "Barbados",
      timezone: "America/Barbados",
    };

    mockSelectSequence(mockDb, []);
    mockInsertResult(mockDb, [newLoc]);

    const result = await createLocation({ name: "Head Office" });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(newLoc);
  });
});

describe("listLocations", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await listLocations({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns list with pagination", async () => {
    const rawRows = [
      {
        id: "1",
        name: "Head Office",
        addressLine1: "123 Main St",
        addressLine2: null,
        city: "Bridgetown",
        parish: "St. Michael",
        postalCode: null,
        country: "Barbados",
        phone: "+1-246-555-0100",
        timezone: "America/Barbados",
        isHeadquarters: true,
        isActive: true,
        employeeCount: 20,
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      },
    ];

    mockSelectSequence(mockDb, rawRows, [{ count: 1 }]);

    const result = await listLocations({ limit: 50, offset: 0 });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.data).toHaveLength(1);
      expect(result.data.data[0].name).toBe("Head Office");
      expect(result.data.data[0].isHeadquarters).toBe(true);
      expect(result.data.data[0].employeeCount).toBe(20);
      expect(result.data.pagination.total).toBe(1);
      expect(result.data.pagination.hasMore).toBe(false);
    }
  });
});

describe("updateLocation", () => {
  beforeEach(resetMocks);

  it("returns fieldErrors for invalid UUID", async () => {
    const result = await updateLocation({ id: "bad" } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when location not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await updateLocation({ id: VALID_UUID, name: "Updated" });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("rejects duplicate name on update", async () => {
    const current = { id: VALID_UUID, name: "Old Name" };
    mockSelectSequence(mockDb, [current], [{ id: "other-loc" }]);

    const result = await updateLocation({ id: VALID_UUID, name: "Taken Name" });

    expect(result.success).toBe(false);
    expect(result.error).toContain("name already exists");
  });

  it("updates location successfully", async () => {
    const current = { id: VALID_UUID, name: "Head Office" };
    const updated = { ...current, name: "Main Office" };

    mockSelectSequence(mockDb, [current]);
    mockUpdateResult(mockDb, [updated]);

    const result = await updateLocation({ id: VALID_UUID, name: "Main Office" });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(updated);
  });

  it("skips duplicate check when name unchanged", async () => {
    const current = { id: VALID_UUID, name: "Head Office" };
    const updated = { ...current, city: "Speightstown" };

    mockSelectSequence(mockDb, [current]);
    mockUpdateResult(mockDb, [updated]);

    const result = await updateLocation({ id: VALID_UUID, name: "Head Office", city: "Speightstown" });

    expect(result.success).toBe(true);
  });
});

describe("deleteLocation", () => {
  beforeEach(resetMocks);

  it("returns fieldErrors for invalid UUID", async () => {
    const result = await deleteLocation({ id: "bad" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when location not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await deleteLocation({ id: VALID_UUID });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("blocks delete when active employees exist", async () => {
    mockSelectSequence(mockDb, [{ id: "loc-1" }], [{ count: 3 }]);

    const result = await deleteLocation({ id: VALID_UUID });

    expect(result.success).toBe(false);
    expect(result.error).toContain("active employees");
  });

  it("soft deletes successfully when no employees", async () => {
    const deleted = { id: VALID_UUID, deletedAt: new Date() };

    mockSelectSequence(mockDb, [{ id: "loc-1" }], [{ count: 0 }]);
    mockUpdateResult(mockDb, [deleted]);

    const result = await deleteLocation({ id: VALID_UUID });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(deleted);
  });
});
