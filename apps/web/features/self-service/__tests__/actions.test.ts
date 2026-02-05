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
  employees: {
    id: "id",
    orgId: "org_id",
    firstName: "first_name",
    lastName: "last_name",
    preferredName: "preferred_name",
    workEmail: "work_email",
    workPhone: "work_phone",
    mobilePhone: "mobile_phone",
    personalEmail: "personal_email",
    personalPhone: "personal_phone",
    profilePhotoUrl: "profile_photo_url",
    dateOfBirth: "date_of_birth",
    hireDate: "hire_date",
    departmentId: "department_id",
    divisionId: "division_id",
    locationId: "location_id",
    jobTitleId: "job_title_id",
    reportsTo: "reports_to",
    employeeNumber: "employee_number",
    employmentStatus: "employment_status",
    deletedAt: "deleted_at",
    updatedBy: "updated_by",
  },
  departments: { id: "id", name: "name" },
  divisions: { id: "id", name: "name" },
  locations: { id: "id", name: "name" },
  jobTitles: { id: "id", title: "title" },
  directoryPrivacy: {
    id: "id",
    employeeId: "employee_id",
    orgId: "org_id",
    showPersonalEmail: "show_personal_email",
    showPersonalPhone: "show_personal_phone",
    showMobilePhone: "show_mobile_phone",
    showBirthday: "show_birthday",
    showWorkAnniversary: "show_work_anniversary",
  },
  profileChangeRequests: {
    id: "id",
    employeeId: "employee_id",
    fieldName: "field_name",
    currentValue: "current_value",
    requestedValue: "requested_value",
    reason: "reason",
    status: "status",
    reviewedBy: "reviewed_by",
    reviewedAt: "reviewed_at",
    reviewerNotes: "reviewer_notes",
    orgId: "org_id",
    createdAt: "created_at",
  },
  selfServiceActions: {},
  notifications: {},
  profiles: { id: "id", orgId: "org_id", role: "role", employeeId: "employee_id" },
  timeOffBalances: {
    id: "id",
    employeeId: "employee_id",
    policyId: "policy_id",
    balanceYear: "balance_year",
    openingBalance: "opening_balance",
    accrued: "accrued",
    used: "used",
    pending: "pending",
    adjustment: "adjustment",
    carryoverFromPrevious: "carryover_from_previous",
    carryoverExpired: "carryover_expired",
    orgId: "org_id",
  },
  timeOffPolicies: {
    id: "id",
    name: "name",
    colorHex: "color_hex",
    policyType: "policy_type",
  },
  timeOffRequests: {
    id: "id",
    employeeId: "employee_id",
    policyId: "policy_id",
    startDate: "start_date",
    endDate: "end_date",
    totalDays: "total_days",
    status: "status",
    orgId: "org_id",
  },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import { submitChangeRequest } from "../actions/change-requests";
import { listMyChangeRequests } from "../actions/change-requests";
import { approveChangeRequest } from "../actions/change-requests";
import { denyChangeRequest } from "../actions/change-requests";
import { cancelChangeRequest } from "../actions/change-requests";
import { searchDirectory } from "../actions/directory";
import { getPrivacySettings, updatePrivacySettings } from "../actions/privacy-settings";
import { getMyProfile } from "../actions/get-my-profile";
import { updateOwnProfile } from "../actions/update-own-profile";
import { getMyBalances } from "../actions/get-my-balances";
import { getMyUpcomingTimeOff } from "../actions/get-my-upcoming-time-off";
import { getUpcomingCelebrations } from "../actions/get-upcoming-celebrations";

// --- Helpers ---------------------------------------------------------

// Valid UUIDs for test data
const UUID1 = "00000000-0000-4000-8000-000000000001";
const UUID2 = "00000000-0000-4000-8000-000000000002";
const UUID3 = "00000000-0000-4000-8000-000000000003";

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

// --- Tests -----------------------------------------------------------

describe("submitChangeRequest", () => {
  beforeEach(resetMocks);

  it("creates a change request when no pending duplicate exists", async () => {
    const fakeEmployee = { id: fakeCtx.employeeId, firstName: "Jane", lastName: "Doe" };
    const fakeRequest = { id: UUID1, fieldName: "firstName", requestedValue: "Janet" };
    // select employee, select existing pending (none), insert request, insert selfServiceActions, select HR users, insert notification
    mockSelectSequence(mockDb, [fakeEmployee], [], [{ id: UUID2 }]);
    mockInsertResult(mockDb, [fakeRequest]);
    mockInsertResult(mockDb, []); // selfServiceActions
    mockInsertResult(mockDb, []); // notification

    const result = await submitChangeRequest({
      fieldName: "firstName",
      requestedValue: "Janet",
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(fakeRequest);
  });

  it("throws when a duplicate pending request exists", async () => {
    const fakeEmployee = { id: fakeCtx.employeeId, firstName: "Jane", lastName: "Doe" };
    mockSelectSequence(mockDb, [fakeEmployee], [{ id: UUID1 }]);

    const result = await submitChangeRequest({
      fieldName: "firstName",
      requestedValue: "Janet",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("already have a pending change request");
  });

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await submitChangeRequest({
      fieldName: "firstName",
      requestedValue: "Janet",
    });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });
});

describe("listMyChangeRequests", () => {
  beforeEach(resetMocks);

  it("returns paginated requests and total count", async () => {
    const fakeRequests = [{ id: UUID1 }, { id: UUID2 }];
    mockSelectSequence(mockDb, fakeRequests, [{ count: 2 }]);

    const result = await listMyChangeRequests({ limit: 20, offset: 0 });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ requests: fakeRequests, total: 2 });
  });
});

describe("approveChangeRequest", () => {
  beforeEach(resetMocks);

  it("approves a pending request in a transaction and notifies employee", async () => {
    const fakeRequest = {
      id: UUID1,
      employeeId: fakeCtx.employeeId,
      fieldName: "firstName",
      requestedValue: "Janet",
      status: "pending",
    };
    const fakeUpdated = { ...fakeRequest, status: "approved" };
    // select request
    mockSelectSequence(mockDb, [fakeRequest]);
    // transaction calls: update request returning + update employee
    mockUpdateResult(mockDb, [fakeUpdated]);
    mockUpdateResult(mockDb, []);
    // select employee profile for notification
    mockSelectSequence(mockDb, [{ userId: UUID2 }]);
    // insert notification
    mockInsertResult(mockDb, []);

    const result = await approveChangeRequest({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(fakeUpdated);
    expect(mockDb.transaction).toHaveBeenCalled();
  });

  it("rejects approval of non-pending request", async () => {
    const fakeRequest = { id: UUID1, status: "approved" };
    mockSelectSequence(mockDb, [fakeRequest]);

    const result = await approveChangeRequest({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Cannot approve");
  });
});

describe("denyChangeRequest", () => {
  beforeEach(resetMocks);

  it("denies a pending request and requires reviewer notes", async () => {
    const fakeRequest = {
      id: UUID1,
      employeeId: fakeCtx.employeeId,
      fieldName: "firstName",
      status: "pending",
    };
    const fakeUpdated = { ...fakeRequest, status: "denied" };
    mockSelectSequence(mockDb, [fakeRequest]);
    mockUpdateResult(mockDb, [fakeUpdated]);
    // select employee profile + insert notification
    mockSelectSequence(mockDb, [{ userId: UUID2 }]);
    mockInsertResult(mockDb, []);

    const result = await denyChangeRequest({
      id: UUID1,
      reviewerNotes: "Incorrect name spelling",
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(fakeUpdated);
  });

  it("returns validation error when reviewer notes missing", async () => {
    const result = await denyChangeRequest({ id: UUID1, reviewerNotes: "" });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });
});

describe("cancelChangeRequest", () => {
  beforeEach(resetMocks);

  it("cancels own pending request", async () => {
    const fakeRequest = { id: UUID1, status: "pending" };
    const fakeCancelled = { ...fakeRequest, status: "cancelled" };
    mockSelectSequence(mockDb, [fakeRequest]);
    mockUpdateResult(mockDb, [fakeCancelled]);

    const result = await cancelChangeRequest({ id: UUID1 });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(fakeCancelled);
  });

  it("rejects cancellation of non-pending request", async () => {
    mockSelectSequence(mockDb, [{ id: UUID1, status: "approved" }]);

    const result = await cancelChangeRequest({ id: UUID1 });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Cannot cancel");
  });
});

describe("searchDirectory", () => {
  beforeEach(resetMocks);

  it("returns privacy-filtered directory entries with pagination", async () => {
    const rawData = [
      {
        id: UUID1,
        firstName: "Alice",
        lastName: "Smith",
        preferredName: null,
        profilePhotoUrl: null,
        workEmail: "alice@co.com",
        workPhone: "555-1234",
        hireDate: "2020-03-15",
        dateOfBirth: "1990-06-10",
        departmentName: "Engineering",
        locationName: "HQ",
        jobTitle: "Developer",
        managerFirstName: "Bob",
        managerLastName: "Jones",
        mobilePhone: "555-0001",
        personalEmail: "alice@home.com",
        personalPhone: "555-9999",
        showPersonalEmail: false,
        showPersonalPhone: false,
        showMobilePhone: false,
        showBirthday: false,
        showWorkAnniversary: true,
      },
    ];
    mockSelectSequence(mockDb, rawData, [{ count: 1 }]);

    const result = await searchDirectory({ limit: 24, offset: 0 });

    expect(result.success).toBe(true);
    const entry = result.data!.data[0];
    // Privacy: mobile, personalEmail, personalPhone hidden; birthday hidden
    expect(entry.mobilePhone).toBeNull();
    expect(entry.personalEmail).toBeNull();
    expect(entry.personalPhone).toBeNull();
    expect(entry.birthdayDisplay).toBeNull();
    // Anniversary shown
    expect(entry.anniversaryDisplay).toBeTruthy();
    expect(entry.managerName).toBe("Bob Jones");
  });
});

describe("getPrivacySettings / updatePrivacySettings", () => {
  beforeEach(resetMocks);

  it("returns defaults when no privacy record exists", async () => {
    mockSelectSequence(mockDb, []);

    const result = await getPrivacySettings({});

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      showPersonalEmail: false,
      showPersonalPhone: false,
      showMobilePhone: true,
      showBirthday: true,
      showWorkAnniversary: true,
    });
  });

  it("upserts privacy settings (insert when no existing record)", async () => {
    // select existing -> none found
    mockSelectSequence(mockDb, []);
    // insert new record
    mockInsertResult(mockDb, []);

    const input = {
      showPersonalEmail: true,
      showPersonalPhone: true,
      showMobilePhone: false,
      showBirthday: false,
      showWorkAnniversary: false,
    };
    const result = await updatePrivacySettings(input);

    expect(result.success).toBe(true);
    expect(result.data).toEqual(input);
    expect(mockDb.insert).toHaveBeenCalled();
  });
});

describe("getMyProfile", () => {
  beforeEach(resetMocks);

  it("returns enriched employee profile with manager name", async () => {
    const fakeRow = {
      employee: { id: fakeCtx.employeeId, firstName: "Jane", lastName: "Doe" },
      departmentName: "HR",
      divisionName: "Corporate",
      locationName: "Main Office",
      jobTitleName: "Manager",
      managerFirstName: "John",
      managerLastName: "Boss",
    };
    mockSelectSequence(mockDb, [fakeRow]);
    mockInsertResult(mockDb, []); // selfServiceActions log

    const result = await getMyProfile({});

    expect(result.success).toBe(true);
    expect(result.data!.departmentName).toBe("HR");
    expect(result.data!.managerName).toBe("John Boss");
    expect(result.data!.canViewSalary).toBe(true);
  });

  it("throws when no employee record linked", async () => {
    // Override fakeCtx to have no employeeId by using auth mode that still returns success
    // but mock returns no row from the select
    mockSelectSequence(mockDb, []);

    const result = await getMyProfile({});

    expect(result.success).toBe(false);
    expect(result.error).toContain("Employee record not found");
  });
});

describe("updateOwnProfile", () => {
  beforeEach(resetMocks);

  it("updates self-editable fields and logs changes", async () => {
    const currentEmployee = {
      id: fakeCtx.employeeId,
      mobilePhone: "555-0000",
      personalEmail: "old@home.com",
    };
    const updatedEmployee = {
      ...currentEmployee,
      mobilePhone: "555-1111",
    };
    // select current
    mockSelectSequence(mockDb, [currentEmployee]);
    // update returning
    mockUpdateResult(mockDb, [updatedEmployee]);
    // insert selfServiceActions
    mockInsertResult(mockDb, []);

    const result = await updateOwnProfile({ mobilePhone: "555-1111" });

    expect(result.success).toBe(true);
    expect(result.data!.changes).toHaveProperty("mobilePhone");
  });

  it("throws when no fields provided", async () => {
    const result = await updateOwnProfile({});

    // All fields are optional; the action checks if there are actual updates
    // With all undefined fields, updates object is empty -> throws "No fields to update"
    expect(result.success).toBe(false);
    expect(result.error).toContain("No fields to update");
  });
});

describe("getMyBalances", () => {
  beforeEach(resetMocks);

  it("computes remaining balance from raw balance data", async () => {
    const rawBalance = {
      id: UUID1,
      policyId: UUID2,
      balanceYear: 2026,
      openingBalance: "20",
      accrued: "5",
      used: "3",
      pending: "2",
      adjustment: "0",
      carryoverFromPrevious: "0",
      carryoverExpired: "0",
      policyName: "Annual Leave",
      policyColorHex: "#3b82f6",
      policyType: "annual",
    };
    mockSelectSequence(mockDb, [rawBalance]);

    const result = await getMyBalances({ year: 2026 });

    expect(result.success).toBe(true);
    const balance = result.data![0];
    expect(balance.policyName).toBe("Annual Leave");
    expect(balance.total).toBe(25); // 20 + 5 + 0 + 0 - 0
    expect(balance.remaining).toBe(20); // 25 - 3 - 2
    expect(balance.used).toBe(3);
    expect(balance.pending).toBe(2);
  });
});

describe("getMyUpcomingTimeOff", () => {
  beforeEach(resetMocks);

  it("returns approved upcoming time off requests", async () => {
    const fakeData = [
      {
        id: UUID1,
        startDate: "2026-03-01",
        endDate: "2026-03-05",
        totalDays: 5,
        status: "approved",
        policyName: "Annual Leave",
        policyColorHex: "#3b82f6",
        policyType: "annual",
      },
    ];
    mockSelectSequence(mockDb, fakeData);

    const result = await getMyUpcomingTimeOff({ limit: 3 });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data![0].startDate).toBe("2026-03-01");
  });
});

describe("getUpcomingCelebrations", () => {
  beforeEach(resetMocks);

  it("filters birthdays by privacy settings (showBirthday=false excluded)", async () => {
    const birthdayRows = [
      {
        id: UUID1,
        firstName: "Alice",
        lastName: "Smith",
        preferredName: null,
        profilePhotoUrl: null,
        dateOfBirth: "1990-02-10",
        departmentName: "Engineering",
        jobTitle: "Dev",
        showBirthday: true,
      },
      {
        id: UUID2,
        firstName: "Bob",
        lastName: "Jones",
        preferredName: null,
        profilePhotoUrl: null,
        dateOfBirth: "1985-02-20",
        departmentName: "HR",
        jobTitle: "Manager",
        showBirthday: false,
      },
    ];
    const anniversaryRows = [
      {
        id: UUID3,
        firstName: "Carol",
        lastName: "Lee",
        preferredName: null,
        profilePhotoUrl: null,
        hireDate: "2020-02-15",
        departmentName: "Finance",
        jobTitle: "Analyst",
        showWorkAnniversary: true,
      },
    ];
    mockSelectSequence(mockDb, birthdayRows, anniversaryRows);

    const result = await getUpcomingCelebrations({});

    expect(result.success).toBe(true);
    // Bob should be filtered out (showBirthday=false)
    expect(result.data!.birthdays).toHaveLength(1);
    expect(result.data!.birthdays[0].firstName).toBe("Alice");
    // Carol's anniversary should be present
    expect(result.data!.anniversaries).toHaveLength(1);
    expect(result.data!.anniversaries[0].years).toBeGreaterThan(0);
  });
});
