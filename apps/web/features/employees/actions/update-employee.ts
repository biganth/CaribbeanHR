"use server";

import { createAction } from "@/lib/actions";
import { db, employees, employmentHistory } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { updateEmployeeSchema } from "../schemas/employee";
import {
  detectChanges,
  determineChangeType,
  buildHistoryRecord,
} from "../lib/employment-history";

export const updateEmployee = createAction(
  updateEmployeeSchema,
  async (input, ctx) => {
    const { id, reason, ...updates } = input;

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

    // Detect tracked field changes for employment_history
    const changes = detectChanges(current, updates);

    // Use a transaction to update employee + insert history atomically
    const result = await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(employees)
        .set({
          ...updates,
          updatedBy: ctx.userId,
        })
        .where(and(eq(employees.id, id), eq(employees.orgId, ctx.orgId)))
        .returning();

      // Insert employment history record if tracked fields changed
      if (changes.length > 0) {
        const changeType = determineChangeType(changes);
        const today = new Date().toISOString().split("T")[0];

        const historyRecord = buildHistoryRecord({
          employeeId: id,
          orgId: ctx.orgId,
          userId: ctx.userId,
          current,
          changes,
          changeType,
          effectiveDate: today,
          reason,
        });

        await tx.insert(employmentHistory).values(historyRecord);
      }

      return updated;
    });

    return { employee: result, changes };
  },
  { permission: "hr_employees.update" },
);
