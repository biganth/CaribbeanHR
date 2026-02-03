/**
 * Utilities for employment history change detection and record building.
 *
 * Used by updateEmployee and createEmployee actions to determine what
 * employment_history records to insert when tracked fields change.
 */

/** Fields tracked for employment history. */
export const TRACKED_FIELDS = [
  "jobTitleId",
  "departmentId",
  "locationId",
  "salaryAmount",
  "employmentStatus",
  "employmentType",
  "reportsTo",
] as const;

export type TrackedField = (typeof TRACKED_FIELDS)[number];

/** A single field change with previous and new values. */
export interface FieldChange {
  field: TrackedField;
  from: unknown;
  to: unknown;
}

/** Valid change_type enum values matching the Drizzle schema. */
export type ChangeType =
  | "hire"
  | "promotion"
  | "demotion"
  | "transfer"
  | "title_change"
  | "department_change"
  | "salary_change"
  | "status_change"
  | "termination"
  | "rehire";

/**
 * Detect which tracked fields have changed between the current and updated values.
 * Returns an array of FieldChange objects (empty if nothing changed).
 */
export function detectChanges(
  current: Record<string, unknown>,
  updates: Record<string, unknown>,
): FieldChange[] {
  const changes: FieldChange[] = [];

  for (const field of TRACKED_FIELDS) {
    if (field in updates) {
      const fromVal = normalizeValue(current[field]);
      const toVal = normalizeValue(updates[field]);

      if (fromVal !== toVal) {
        changes.push({ field, from: current[field], to: updates[field] });
      }
    }
  }

  return changes;
}

/**
 * Normalize a value for comparison purposes.
 * Treats null, undefined, and empty string as equivalent.
 * Converts numbers to strings for decimal comparison (salary).
 */
function normalizeValue(val: unknown): string | null {
  if (val === null || val === undefined || val === "") return null;
  return String(val);
}

/**
 * Determine the primary change_type from a set of field changes.
 *
 * Priority order:
 * 1. employmentStatus → "termination" (if new status is terminated) or "status_change"
 * 2. jobTitleId → "title_change"
 * 3. departmentId or locationId → "transfer" (if dept changes) or "department_change"
 * 4. salaryAmount → "salary_change"
 * 5. reportsTo → "transfer"
 * 6. employmentType → "status_change"
 *
 * For multiple simultaneous changes, we pick the most significant one.
 */
export function determineChangeType(
  changes: FieldChange[],
): ChangeType {
  if (changes.length === 0) {
    throw new Error("Cannot determine change type: no changes detected");
  }

  const changedFields = new Set(changes.map((c) => c.field));
  const changeMap = new Map(changes.map((c) => [c.field, c]));

  // Status changes take highest priority
  if (changedFields.has("employmentStatus")) {
    const statusChange = changeMap.get("employmentStatus")!;
    const newStatus = String(statusChange.to);

    if (newStatus === "terminated") return "termination";
    if (
      String(statusChange.from) === "terminated" &&
      newStatus === "active"
    ) {
      return "rehire";
    }
    return "status_change";
  }

  // Job title changes
  if (changedFields.has("jobTitleId")) {
    return "title_change";
  }

  // Department or location changes → transfer
  if (changedFields.has("departmentId") || changedFields.has("locationId")) {
    return "transfer";
  }

  // Salary changes
  if (changedFields.has("salaryAmount")) {
    return "salary_change";
  }

  // Reports-to changes → transfer
  if (changedFields.has("reportsTo")) {
    return "transfer";
  }

  // Employment type changes
  if (changedFields.has("employmentType")) {
    return "status_change";
  }

  // Fallback — should not reach here given TRACKED_FIELDS coverage
  return "status_change";
}

/**
 * Build the column values for an hr_employment_history insert
 * from the current employee record, the detected changes, and metadata.
 */
export function buildHistoryRecord(params: {
  employeeId: string;
  orgId: string;
  userId: string;
  current: Record<string, unknown>;
  changes: FieldChange[];
  changeType: ChangeType;
  effectiveDate: string;
  reason?: string | null;
}) {
  const { employeeId, orgId, userId, current, changes, changeType, effectiveDate, reason } = params;
  const changeMap = new Map(changes.map((c) => [c.field, c]));

  return {
    employeeId,
    orgId,
    effectiveDate,
    changeType,
    reason: reason || null,
    createdBy: userId,

    // Previous values (always from current record)
    previousJobTitleId: (current.jobTitleId as string) || null,
    previousDepartmentId: (current.departmentId as string) || null,
    previousLocationId: (current.locationId as string) || null,
    previousReportsTo: (current.reportsTo as string) || null,
    previousSalary: (current.salaryAmount as string) || null,
    previousEmploymentStatus:
      (current.employmentStatus as string) || null,

    // New values (from changes, or fall back to current if unchanged)
    newJobTitleId: changeMap.has("jobTitleId")
      ? (changeMap.get("jobTitleId")!.to as string) || null
      : (current.jobTitleId as string) || null,
    newDepartmentId: changeMap.has("departmentId")
      ? (changeMap.get("departmentId")!.to as string) || null
      : (current.departmentId as string) || null,
    newLocationId: changeMap.has("locationId")
      ? (changeMap.get("locationId")!.to as string) || null
      : (current.locationId as string) || null,
    newReportsTo: changeMap.has("reportsTo")
      ? (changeMap.get("reportsTo")!.to as string) || null
      : (current.reportsTo as string) || null,
    newSalary: changeMap.has("salaryAmount")
      ? (changeMap.get("salaryAmount")!.to as string) || null
      : (current.salaryAmount as string) || null,
    newEmploymentStatus: changeMap.has("employmentStatus")
      ? (changeMap.get("employmentStatus")!.to as string) || null
      : (current.employmentStatus as string) || null,
  };
}
