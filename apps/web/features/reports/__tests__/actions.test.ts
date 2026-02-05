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
    locationId: "location_id",
    divisionId: "division_id",
    hireDate: "hire_date",
  },
  departments: { id: "id", orgId: "org_id", name: "name", isActive: "is_active" },
  divisions: { id: "id", orgId: "org_id", name: "name", isActive: "is_active" },
  locations: { id: "id", orgId: "org_id", name: "name", isActive: "is_active" },
  timeOffRequests: {
    employeeId: "employee_id",
    policyId: "policy_id",
    status: "status",
    startDate: "start_date",
    totalDays: "total_days",
  },
  timeOffPolicies: { id: "id", name: "name" },
  onboardingSessions: {
    status: "status",
    templateId: "template_id",
    startDate: "start_date",
    completedDate: "completed_date",
  },
  onboardingTemplates: { id: "id", name: "name" },
  documents: {
    orgId: "org_id",
    status: "status",
    isLatestVersion: "is_latest_version",
    expiresAt: "expires_at",
  },
  signatureRequests: {
    orgId: "org_id",
    status: "status",
  },
  employmentHistory: {
    employeeId: "employee_id",
    changeType: "change_type",
    effectiveDate: "effective_date",
  },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import {
  getHeadcountReport,
  getTimeOffReport,
  getOnboardingReport,
  getTurnoverReport,
  getDocumentComplianceReport,
  getFilterOptions,
} from "../actions/report-queries";

// --- Helpers ---------------------------------------------------------

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

// --- Tests -----------------------------------------------------------

describe("getHeadcountReport", () => {
  beforeEach(resetMocks);

  it("returns headcount breakdown", async () => {
    // total, byDepartment, byStatus, byType, byLocation
    mockSelectSequence(
      mockDb,
      [{ count: 50 }],
      [{ departmentName: "Engineering", count: 20 }],
      [{ status: "active", count: 45 }],
      [{ type: "full_time", count: 40 }],
      [{ locationName: "Bridgetown", count: 30 }],
    );

    const result = await getHeadcountReport({});

    expect(result.success).toBe(true);
    expect(result.data!.total).toBe(50);
    expect(result.data!.byDepartment).toHaveLength(1);
    expect(result.data!.byStatus).toHaveLength(1);
    expect(result.data!.byType).toHaveLength(1);
    expect(result.data!.byLocation).toHaveLength(1);
  });

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await getHeadcountReport({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });
});

describe("getTimeOffReport", () => {
  beforeEach(resetMocks);

  it("returns time-off report for a given year", async () => {
    // byPolicy, byDepartment, monthlyTrend, pendingCount
    mockSelectSequence(
      mockDb,
      [{ policyName: "Annual Leave", requestCount: 20, totalDays: 100 }],
      [{ departmentName: "HR", requestCount: 5, totalDays: 25 }],
      [{ month: "2026-01", requestCount: 3, totalDays: 15 }],
      [{ count: 2 }],
    );

    const result = await getTimeOffReport({ year: 2026 });

    expect(result.success).toBe(true);
    expect(result.data!.year).toBe(2026);
    expect(result.data!.byPolicy).toHaveLength(1);
    expect(result.data!.pendingCount).toBe(2);
  });
});

describe("getOnboardingReport", () => {
  beforeEach(resetMocks);

  it("returns onboarding status breakdown", async () => {
    // byStatus, byTemplate, avgDays
    mockSelectSequence(
      mockDb,
      [{ status: "completed", count: 10 }, { status: "in_progress", count: 3 }],
      [{ templateName: "Standard", sessionCount: 13, completedCount: 10 }],
      [{ avgDays: 14 }],
    );

    const result = await getOnboardingReport({});

    expect(result.success).toBe(true);
    expect(result.data!.byStatus).toHaveLength(2);
    expect(result.data!.avgCompletionDays).toBe(14);
  });
});

describe("getTurnoverReport", () => {
  beforeEach(resetMocks);

  it("returns turnover data with rate calculation", async () => {
    // terminations, hires, terminationTotal, hireTotal, avgHeadcount
    mockSelectSequence(
      mockDb,
      [{ month: "2026-01", count: 1 }],
      [{ month: "2026-01", count: 3 }],
      [{ count: 2 }],
      [{ count: 5 }],
      [{ count: 50 }],
    );

    const result = await getTurnoverReport({ year: 2026 });

    expect(result.success).toBe(true);
    expect(result.data!.year).toBe(2026);
    expect(result.data!.terminationCount).toBe(2);
    expect(result.data!.hireCount).toBe(5);
    expect(result.data!.currentHeadcount).toBe(50);
    expect(result.data!.turnoverRate).toBe(4); // (2/50)*100 = 4.0
  });
});

describe("getDocumentComplianceReport", () => {
  beforeEach(resetMocks);

  it("returns document compliance metrics", async () => {
    // expiring, expired, pendingSignatures, totalDocs, byStatus
    mockSelectSequence(
      mockDb,
      [{ count: 3 }],
      [{ count: 1 }],
      [{ count: 5 }],
      [{ count: 100 }],
      [{ status: "active", count: 90 }, { status: "expired", count: 1 }],
    );

    const result = await getDocumentComplianceReport({});

    expect(result.success).toBe(true);
    expect(result.data!.expiringCount).toBe(3);
    expect(result.data!.expiredCount).toBe(1);
    expect(result.data!.pendingSignatures).toBe(5);
    expect(result.data!.totalDocuments).toBe(100);
  });
});

describe("getFilterOptions", () => {
  beforeEach(resetMocks);

  it("returns department, location, and division lists", async () => {
    mockSelectSequence(
      mockDb,
      [{ id: "d1", name: "Engineering" }],
      [{ id: "l1", name: "Bridgetown" }],
      [{ id: "div1", name: "Operations" }],
    );

    const result = await getFilterOptions({});

    expect(result.success).toBe(true);
    expect(result.data!.departments).toHaveLength(1);
    expect(result.data!.locations).toHaveLength(1);
    expect(result.data!.divisions).toHaveLength(1);
  });
});
