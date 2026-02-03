import { describe, it, expect } from "vitest";
import {
  detectChanges,
  determineChangeType,
  buildHistoryRecord,
  type FieldChange,
} from "../lib/employment-history";

// ---------------------------------------------------------------------------
// detectChanges
// ---------------------------------------------------------------------------

describe("detectChanges", () => {
  const baseEmployee = {
    jobTitleId: "jt-1",
    departmentId: "dept-1",
    locationId: "loc-1",
    salaryAmount: "50000.00",
    employmentStatus: "active",
    employmentType: "full_time",
    reportsTo: "mgr-1",
    // Non-tracked fields
    firstName: "Jane",
    workEmail: "jane@example.com",
  };

  it("returns empty array when no tracked fields are in updates", () => {
    const changes = detectChanges(baseEmployee, { firstName: "Janet" });
    expect(changes).toEqual([]);
  });

  it("returns empty array when tracked field values are unchanged", () => {
    const changes = detectChanges(baseEmployee, {
      departmentId: "dept-1",
      salaryAmount: "50000.00",
    });
    expect(changes).toEqual([]);
  });

  it("detects a single field change", () => {
    const changes = detectChanges(baseEmployee, { departmentId: "dept-2" });
    expect(changes).toEqual([
      { field: "departmentId", from: "dept-1", to: "dept-2" },
    ]);
  });

  it("detects multiple field changes", () => {
    const changes = detectChanges(baseEmployee, {
      jobTitleId: "jt-2",
      salaryAmount: "60000.00",
      departmentId: "dept-2",
    });
    expect(changes).toHaveLength(3);
    expect(changes.map((c) => c.field).sort()).toEqual([
      "departmentId",
      "jobTitleId",
      "salaryAmount",
    ]);
  });

  it("treats null and undefined as equivalent (no change)", () => {
    const employee = { ...baseEmployee, reportsTo: null };
    const changes = detectChanges(employee, { reportsTo: undefined });
    expect(changes).toEqual([]);
  });

  it("detects change from null to a value", () => {
    const employee = { ...baseEmployee, reportsTo: null };
    const changes = detectChanges(employee, { reportsTo: "mgr-2" });
    expect(changes).toEqual([
      { field: "reportsTo", from: null, to: "mgr-2" },
    ]);
  });

  it("detects change from a value to null", () => {
    const changes = detectChanges(baseEmployee, { reportsTo: null });
    expect(changes).toEqual([
      { field: "reportsTo", from: "mgr-1", to: null },
    ]);
  });

  it("compares salary as strings (avoids floating point issues)", () => {
    const changes = detectChanges(baseEmployee, {
      salaryAmount: "50000.00",
    });
    expect(changes).toEqual([]);

    const changes2 = detectChanges(baseEmployee, {
      salaryAmount: "50000.01",
    });
    expect(changes2).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// determineChangeType
// ---------------------------------------------------------------------------

describe("determineChangeType", () => {
  it("throws when called with empty changes", () => {
    expect(() => determineChangeType([])).toThrow(
      "Cannot determine change type",
    );
  });

  it("returns 'termination' when status changes to terminated", () => {
    const changes: FieldChange[] = [
      { field: "employmentStatus", from: "active", to: "terminated" },
    ];
    expect(determineChangeType(changes)).toBe("termination");
  });

  it("returns 'rehire' when status changes from terminated to active", () => {
    const changes: FieldChange[] = [
      { field: "employmentStatus", from: "terminated", to: "active" },
    ];
    expect(determineChangeType(changes)).toBe("rehire");
  });

  it("returns 'status_change' for other status transitions", () => {
    const changes: FieldChange[] = [
      { field: "employmentStatus", from: "active", to: "on_leave" },
    ];
    expect(determineChangeType(changes)).toBe("status_change");
  });

  it("returns 'title_change' for job title changes", () => {
    const changes: FieldChange[] = [
      { field: "jobTitleId", from: "jt-1", to: "jt-2" },
    ];
    expect(determineChangeType(changes)).toBe("title_change");
  });

  it("returns 'transfer' for department changes", () => {
    const changes: FieldChange[] = [
      { field: "departmentId", from: "dept-1", to: "dept-2" },
    ];
    expect(determineChangeType(changes)).toBe("transfer");
  });

  it("returns 'transfer' for location changes", () => {
    const changes: FieldChange[] = [
      { field: "locationId", from: "loc-1", to: "loc-2" },
    ];
    expect(determineChangeType(changes)).toBe("transfer");
  });

  it("returns 'salary_change' for salary-only changes", () => {
    const changes: FieldChange[] = [
      { field: "salaryAmount", from: "50000.00", to: "55000.00" },
    ];
    expect(determineChangeType(changes)).toBe("salary_change");
  });

  it("returns 'transfer' for reports-to changes", () => {
    const changes: FieldChange[] = [
      { field: "reportsTo", from: "mgr-1", to: "mgr-2" },
    ];
    expect(determineChangeType(changes)).toBe("transfer");
  });

  it("returns 'status_change' for employment type changes", () => {
    const changes: FieldChange[] = [
      { field: "employmentType", from: "full_time", to: "part_time" },
    ];
    expect(determineChangeType(changes)).toBe("status_change");
  });

  it("prioritizes status over title when both change", () => {
    const changes: FieldChange[] = [
      { field: "employmentStatus", from: "active", to: "terminated" },
      { field: "jobTitleId", from: "jt-1", to: "jt-2" },
    ];
    expect(determineChangeType(changes)).toBe("termination");
  });

  it("prioritizes title over department when both change", () => {
    const changes: FieldChange[] = [
      { field: "jobTitleId", from: "jt-1", to: "jt-2" },
      { field: "departmentId", from: "dept-1", to: "dept-2" },
    ];
    expect(determineChangeType(changes)).toBe("title_change");
  });

  it("prioritizes department/location over salary when both change", () => {
    const changes: FieldChange[] = [
      { field: "departmentId", from: "dept-1", to: "dept-2" },
      { field: "salaryAmount", from: "50000", to: "55000" },
    ];
    expect(determineChangeType(changes)).toBe("transfer");
  });
});

// ---------------------------------------------------------------------------
// buildHistoryRecord
// ---------------------------------------------------------------------------

describe("buildHistoryRecord", () => {
  const baseCurrent = {
    jobTitleId: "jt-1",
    departmentId: "dept-1",
    locationId: "loc-1",
    reportsTo: "mgr-1",
    salaryAmount: "50000.00",
    employmentStatus: "active",
  };

  it("builds a record with previous and new values for changed fields", () => {
    const changes: FieldChange[] = [
      { field: "salaryAmount", from: "50000.00", to: "55000.00" },
    ];

    const record = buildHistoryRecord({
      employeeId: "emp-1",
      orgId: "org-1",
      userId: "user-1",
      current: baseCurrent,
      changes,
      changeType: "salary_change",
      effectiveDate: "2026-02-03",
      reason: "Annual review",
    });

    expect(record.employeeId).toBe("emp-1");
    expect(record.orgId).toBe("org-1");
    expect(record.createdBy).toBe("user-1");
    expect(record.changeType).toBe("salary_change");
    expect(record.effectiveDate).toBe("2026-02-03");
    expect(record.reason).toBe("Annual review");

    // Previous values come from current record
    expect(record.previousSalary).toBe("50000.00");
    expect(record.previousJobTitleId).toBe("jt-1");
    expect(record.previousDepartmentId).toBe("dept-1");

    // New salary from change, other new values fall back to current
    expect(record.newSalary).toBe("55000.00");
    expect(record.newJobTitleId).toBe("jt-1");
    expect(record.newDepartmentId).toBe("dept-1");
  });

  it("sets reason to null when not provided", () => {
    const changes: FieldChange[] = [
      { field: "departmentId", from: "dept-1", to: "dept-2" },
    ];

    const record = buildHistoryRecord({
      employeeId: "emp-1",
      orgId: "org-1",
      userId: "user-1",
      current: baseCurrent,
      changes,
      changeType: "transfer",
      effectiveDate: "2026-02-03",
    });

    expect(record.reason).toBeNull();
    expect(record.newDepartmentId).toBe("dept-2");
    expect(record.previousDepartmentId).toBe("dept-1");
  });

  it("handles null current values gracefully", () => {
    const current = {
      ...baseCurrent,
      locationId: null,
      reportsTo: null,
    };

    const changes: FieldChange[] = [
      { field: "locationId", from: null, to: "loc-2" },
    ];

    const record = buildHistoryRecord({
      employeeId: "emp-1",
      orgId: "org-1",
      userId: "user-1",
      current,
      changes,
      changeType: "transfer",
      effectiveDate: "2026-02-03",
    });

    expect(record.previousLocationId).toBeNull();
    expect(record.newLocationId).toBe("loc-2");
    expect(record.previousReportsTo).toBeNull();
    expect(record.newReportsTo).toBeNull();
  });
});
