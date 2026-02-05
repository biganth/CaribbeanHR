import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  mockSelectSequence,
  resetMockDb,
  drizzleOperators,
} from "../../../test-utils";

// --- Hoisted mocks ---------------------------------------------------

const { mockWithAuth, mockRevalidatePath, mockDb, authMode } =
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
  employees: {
    id: "id",
    orgId: "org_id",
    deletedAt: "deleted_at",
    employmentStatus: "employment_status",
    employmentType: "employment_type",
    departmentId: "department_id",
    hireDate: "hire_date",
    firstName: "first_name",
    lastName: "last_name",
    employeeNumber: "employee_number",
  },
  departments: {
    id: "id",
    orgId: "org_id",
    name: "name",
    isActive: "is_active",
  },
  timeOffRequests: {
    status: "status",
  },
  onboardingSessions: {
    status: "status",
  },
  documents: {
    orgId: "org_id",
    status: "status",
    isLatestVersion: "is_latest_version",
    expiresAt: "expires_at",
  },
  employmentHistory: {
    id: "id",
    employeeId: "employee_id",
    changeType: "change_type",
    effectiveDate: "effective_date",
    reason: "reason",
    createdAt: "created_at",
  },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import {
  getDashboardMetrics,
  getDepartmentBreakdown,
  getStatusDistribution,
  getEmploymentTypeDistribution,
  getRecentActivity,
  getHiringTrend,
} from "../actions/dashboard-metrics";

// --- Helpers ---------------------------------------------------------

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

// --- Tests -----------------------------------------------------------

describe("getDashboardMetrics", () => {
  beforeEach(resetMocks);

  it("returns aggregated KPI metrics", async () => {
    // 7 parallel select queries
    mockSelectSequence(
      mockDb,
      [{ count: 50 }],  // total employees
      [{ count: 45 }],  // active employees
      [{ count: 5 }],   // total departments
      [{ count: 3 }],   // pending time off
      [{ count: 2 }],   // active onboarding
      [{ count: 4 }],   // new hires this month
      [{ count: 1 }],   // expiring documents
    );

    const result = await getDashboardMetrics({});

    expect(result.success).toBe(true);
    expect(result.data!.totalEmployees).toBe(50);
    expect(result.data!.activeEmployees).toBe(45);
    expect(result.data!.totalDepartments).toBe(5);
    expect(result.data!.pendingTimeOff).toBe(3);
  });

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await getDashboardMetrics({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });
});

describe("getDepartmentBreakdown", () => {
  beforeEach(resetMocks);

  it("returns employee count per department", async () => {
    const data = [
      { departmentName: "Engineering", employeeCount: 20 },
      { departmentName: "HR", employeeCount: 5 },
    ];
    mockSelectSequence(mockDb, data);

    const result = await getDepartmentBreakdown({});

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(2);
    expect(result.data![0].departmentName).toBe("Engineering");
  });
});

describe("getStatusDistribution", () => {
  beforeEach(resetMocks);

  it("returns employee status counts", async () => {
    const data = [
      { status: "active", count: 45 },
      { status: "on_leave", count: 3 },
      { status: "terminated", count: 2 },
    ];
    mockSelectSequence(mockDb, data);

    const result = await getStatusDistribution({});

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(3);
  });
});

describe("getEmploymentTypeDistribution", () => {
  beforeEach(resetMocks);

  it("returns employment type counts", async () => {
    const data = [
      { type: "full_time", count: 40 },
      { type: "part_time", count: 8 },
      { type: "contract", count: 2 },
    ];
    mockSelectSequence(mockDb, data);

    const result = await getEmploymentTypeDistribution({});

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(3);
  });
});

describe("getRecentActivity", () => {
  beforeEach(resetMocks);

  it("returns recent employment history events", async () => {
    const data = [
      {
        id: "act-1",
        changeType: "hire",
        effectiveDate: "2026-01-15",
        reason: "New hire",
        firstName: "Alice",
        lastName: "Smith",
        employeeNumber: "E001",
      },
    ];
    mockSelectSequence(mockDb, data);

    const result = await getRecentActivity({});

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data![0].changeType).toBe("hire");
  });
});

describe("getHiringTrend", () => {
  beforeEach(resetMocks);

  it("returns monthly hiring counts", async () => {
    const data = [
      { month: "2026-01", count: 3 },
      { month: "2025-12", count: 2 },
    ];
    mockSelectSequence(mockDb, data);

    const result = await getHiringTrend({});

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(2);
  });
});
