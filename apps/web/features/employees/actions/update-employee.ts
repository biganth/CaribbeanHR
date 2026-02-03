"use server";

import { withAuth } from "@poultry-pro/auth";
import { db, employees } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import {
  updateEmployeeSchema,
  type UpdateEmployeeInput,
} from "../schemas/employee";

/** Fields whose changes should be tracked in employment_history (future). */
const TRACKED_FIELDS = [
  "jobTitleId",
  "departmentId",
  "salaryAmount",
  "employmentStatus",
  "employmentType",
  "reportsTo",
] as const;

export const updateEmployee = withAuth(
  async (input: UpdateEmployeeInput, ctx) => {
    const parsed = updateEmployeeSchema.safeParse(input);
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const err = new Error("Validation failed");
      (err as Error & { fieldErrors: Record<string, string[]> }).fieldErrors =
        fieldErrors as Record<string, string[]>;
      throw err;
    }

    const { id, ...updates } = parsed.data;

    // Fetch current record to detect changes
    const [current] = await db
      .select()
      .from(employees)
      .where(
        and(
          eq(employees.id, id),
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
        ),
      )
      .limit(1);

    if (!current) {
      throw new Error("Employee not found");
    }

    // Check for duplicate work email if it's being changed
    if (updates.workEmail && updates.workEmail !== current.workEmail) {
      const [dup] = await db
        .select({ id: employees.id })
        .from(employees)
        .where(
          and(
            eq(employees.orgId, ctx.orgId),
            eq(employees.workEmail, updates.workEmail),
          ),
        )
        .limit(1);

      if (dup) {
        throw new Error("An employee with this work email already exists");
      }
    }

    // Check for duplicate employee number if it's being changed
    if (
      updates.employeeNumber &&
      updates.employeeNumber !== current.employeeNumber
    ) {
      const [dup] = await db
        .select({ id: employees.id })
        .from(employees)
        .where(
          and(
            eq(employees.orgId, ctx.orgId),
            eq(employees.employeeNumber, updates.employeeNumber),
          ),
        )
        .limit(1);

      if (dup) {
        throw new Error(
          "An employee with this employee number already exists",
        );
      }
    }

    // Detect tracked field changes for future employment_history integration
    const changes: Record<string, { from: unknown; to: unknown }> = {};
    for (const field of TRACKED_FIELDS) {
      if (field in updates && updates[field] !== current[field]) {
        changes[field] = {
          from: current[field],
          to: updates[field],
        };
      }
    }

    // TODO: When employment_history table exists, insert change records here
    // within the same transaction. See implementation plan Stage 2, task 2.18.

    const [updated] = await db
      .update(employees)
      .set({
        ...updates,
        updatedBy: ctx.userId,
      })
      .where(and(eq(employees.id, id), eq(employees.orgId, ctx.orgId)))
      .returning();

    return { employee: updated, changes };
  },
  { permission: "hr_employees.update" },
);
