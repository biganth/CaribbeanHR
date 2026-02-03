import { z } from "zod";

/** Optional UUID (nullable FK) */
const optionalUuid = z.string().uuid().nullish();

// ---------------------------------------------------------------------------
// Get Org Chart
// ---------------------------------------------------------------------------

export const getOrgChartSchema = z.object({
  /** Optional root employee ID — if omitted, starts from top of hierarchy */
  rootId: optionalUuid,
  /** Filter by department */
  departmentId: optionalUuid,
  /** Filter by division */
  divisionId: optionalUuid,
  /** Filter by employment status */
  employmentStatus: z
    .enum(["active", "inactive", "terminated", "on_leave", "suspended"])
    .nullish(),
});

export type GetOrgChartInput = z.infer<typeof getOrgChartSchema>;

// ---------------------------------------------------------------------------
// Update Reports To (drag-to-reorganize)
// ---------------------------------------------------------------------------

export const updateReportsToSchema = z.object({
  /** Employee being moved */
  employeeId: z.string().uuid(),
  /** New manager (null to make top-level) */
  newReportsTo: z.string().uuid().nullable(),
  /** Optional reason for the change */
  reason: z.string().max(500).nullish(),
});

export type UpdateReportsToInput = z.infer<typeof updateReportsToSchema>;
