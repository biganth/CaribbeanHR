import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  mockSelectSequence,
  mockUpdateResult,
  mockInsertResult,
  resetMockDb,
  drizzleOperators,
} from "../../../test-utils";

// --- Hoisted mocks ---------------------------------------------------

const {
  mockWithAuth,
  mockRevalidatePath,
  mockDb,
  authMode,
  fakeCtx,
  mockDetectChanges,
  mockDetermineChangeType,
  mockBuildHistoryRecord,
} = await vi.hoisted(async () => {
  const { createMockDb } = await import("../../../test-utils/mock-db");
  const { createMockAuth } = await import("../../../test-utils/mock-auth");
  const mockDb = createMockDb();
  const { mockWithAuth, mockRevalidatePath, authMode, fakeCtx } =
    createMockAuth();

  const mockDetectChanges = vi.fn().mockReturnValue([{ field: "reportsTo", from: null, to: "mgr-1" }]);
  const mockDetermineChangeType = vi.fn().mockReturnValue("manager_change");
  const mockBuildHistoryRecord = vi.fn().mockReturnValue({
    employeeId: "emp-1",
    orgId: "org-456",
    changeType: "manager_change",
    effectiveDate: "2026-02-04",
  });

  return {
    mockWithAuth,
    mockRevalidatePath,
    mockDb,
    authMode,
    fakeCtx,
    mockDetectChanges,
    mockDetermineChangeType,
    mockBuildHistoryRecord,
  };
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
  employees: {
    id: "id",
    orgId: "org_id",
    firstName: "first_name",
    lastName: "last_name",
    preferredName: "preferred_name",
    employeeNumber: "employee_number",
    profilePhotoUrl: "profile_photo_url",
    employmentStatus: "employment_status",
    reportsTo: "reports_to",
    jobTitleId: "job_title_id",
    departmentId: "department_id",
    divisionId: "division_id",
    locationId: "location_id",
    deletedAt: "deleted_at",
    updatedBy: "updated_by",
  },
  employmentHistory: {
    id: "id",
    employeeId: "employee_id",
    orgId: "org_id",
    changeType: "change_type",
    effectiveDate: "effective_date",
  },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

vi.mock("../../employees/lib/employment-history", () => ({
  detectChanges: mockDetectChanges,
  determineChangeType: mockDetermineChangeType,
  buildHistoryRecord: mockBuildHistoryRecord,
}));

// --- Import after mocks ---------------------------------------------

import { getOrgChart } from "../actions/get-org-chart";
import { updateReportsTo } from "../actions/update-reports-to";

// --- Helpers ---------------------------------------------------------

const UUID1 = "00000000-0000-4000-8000-000000000001";
const UUID2 = "00000000-0000-4000-8000-000000000002";
const MGR_UUID = "00000000-0000-4000-8000-000000000010";

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockClear();
  mockDetectChanges.mockClear().mockReturnValue([{ field: "reportsTo", from: null, to: MGR_UUID }]);
  mockDetermineChangeType.mockClear().mockReturnValue("manager_change");
  mockBuildHistoryRecord.mockClear().mockReturnValue({
    employeeId: UUID1,
    orgId: "org-456",
    changeType: "manager_change",
    effectiveDate: "2026-02-04",
  });
  authMode.current = "success";
}

// --- Tests -----------------------------------------------------------

describe("getOrgChart", () => {
  beforeEach(resetMocks);

  it("returns org chart tree from CTE query", async () => {
    const cteRows = [
      {
        id: UUID1,
        first_name: "Alice",
        last_name: "CEO",
        preferred_name: null,
        employee_number: "E001",
        profile_photo_url: null,
        employment_status: "active",
        job_title: "CEO",
        department_name: "Executive",
        division_name: null,
        location_name: "Bridgetown",
        reports_to: null,
        direct_report_count: 2,
        depth: 0,
      },
      {
        id: UUID2,
        first_name: "Bob",
        last_name: "Manager",
        preferred_name: null,
        employee_number: "E002",
        profile_photo_url: null,
        employment_status: "active",
        job_title: "VP",
        department_name: "Engineering",
        division_name: null,
        location_name: "Bridgetown",
        reports_to: UUID1,
        direct_report_count: 5,
        depth: 1,
      },
    ];
    mockDb.execute.mockResolvedValue(cteRows);

    const result = await getOrgChart({});

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1); // 1 root
    expect(result.data![0].firstName).toBe("Alice");
    expect(result.data![0].children).toHaveLength(1);
    expect(result.data![0].children[0].firstName).toBe("Bob");
  });

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await getOrgChart({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });
});

describe("updateReportsTo", () => {
  beforeEach(resetMocks);

  it("updates reporting relationship with history", async () => {
    const currentEmployee = {
      id: UUID1,
      reportsTo: null,
      orgId: "org-456",
    };
    const updatedEmployee = { ...currentEmployee, reportsTo: MGR_UUID };

    // Fetch current employee
    mockSelectSequence(mockDb, [currentEmployee]);
    // Validate new manager exists
    mockSelectSequence(mockDb, [{ id: MGR_UUID }]);
    // Circular reference check
    mockDb.execute.mockResolvedValue([{ is_circular: false }]);

    // Transaction
    mockDb.transaction.mockImplementation(async (fn: Function) => {
      mockUpdateResult(mockDb, [updatedEmployee]);
      mockInsertResult(mockDb, [{ id: "hist-1" }]);
      return fn(mockDb);
    });

    const result = await updateReportsTo({
      employeeId: UUID1,
      newReportsTo: MGR_UUID,
      reason: "Organizational restructure",
    });

    expect(result.success).toBe(true);
    expect(result.data!.changed).toBe(true);
  });

  it("rejects self-reporting", async () => {
    const result = await updateReportsTo({
      employeeId: UUID1,
      newReportsTo: UUID1,
      reason: "test",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("cannot report to themselves");
  });

  it("returns unchanged when reportsTo is the same", async () => {
    mockSelectSequence(mockDb, [{ id: UUID1, reportsTo: MGR_UUID, orgId: "org-456" }]);

    const result = await updateReportsTo({
      employeeId: UUID1,
      newReportsTo: MGR_UUID,
      reason: "test",
    });

    expect(result.success).toBe(true);
    expect(result.data!.changed).toBe(false);
  });

  it("rejects circular reporting relationship", async () => {
    mockSelectSequence(
      mockDb,
      [{ id: UUID1, reportsTo: null, orgId: "org-456" }],
      [{ id: MGR_UUID }],
    );
    mockDb.execute.mockResolvedValue([{ is_circular: true }]);

    const result = await updateReportsTo({
      employeeId: UUID1,
      newReportsTo: MGR_UUID,
      reason: "test",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("circular reporting");
  });

  it("throws when employee not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await updateReportsTo({
      employeeId: UUID1,
      newReportsTo: MGR_UUID,
      reason: "test",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Employee not found");
  });
});
