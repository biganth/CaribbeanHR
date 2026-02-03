"use server";

import { createAction } from "@/lib/actions";
import { db, employees, employmentHistory } from "@poultry-pro/db";
import { eq, and, isNull, sql } from "drizzle-orm";
import { updateReportsToSchema } from "../schemas/org-chart";
import {
  detectChanges,
  determineChangeType,
  buildHistoryRecord,
} from "../../employees/lib/employment-history";

export const updateReportsTo = createAction(
  updateReportsToSchema,
  async (input, ctx) => {
    const { employeeId, newReportsTo, reason } = input;

    // Cannot report to yourself
    if (newReportsTo === employeeId) {
      throw new Error("An employee cannot report to themselves");
    }

    // Fetch current employee
    const [current] = await db
      .select()
      .from(employees)
      .where(
        and(
          eq(employees.id, employeeId),
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
        ),
      )
      .limit(1);

    if (!current) {
      throw new Error("Employee not found");
    }

    // No change needed
    if (current.reportsTo === newReportsTo) {
      return { employee: current, changed: false };
    }

    // If assigning a new manager, validate the target exists
    if (newReportsTo) {
      const [newManager] = await db
        .select({ id: employees.id })
        .from(employees)
        .where(
          and(
            eq(employees.id, newReportsTo),
            eq(employees.orgId, ctx.orgId),
            isNull(employees.deletedAt),
          ),
        )
        .limit(1);

      if (!newManager) {
        throw new Error("New manager not found");
      }

      // Check for circular reference: walk up from newReportsTo and make sure
      // we never encounter employeeId
      const [circular] = await db.execute<{ is_circular: boolean }>(sql`
        WITH RECURSIVE chain AS (
          SELECT reports_to AS manager_id
          FROM hr_employees
          WHERE id = ${newReportsTo}
            AND org_id = ${ctx.orgId}
            AND deleted_at IS NULL

          UNION ALL

          SELECT e.reports_to AS manager_id
          FROM hr_employees e
          INNER JOIN chain c ON e.id = c.manager_id
          WHERE e.org_id = ${ctx.orgId}
            AND e.deleted_at IS NULL
            AND c.manager_id IS NOT NULL
        )
        SELECT EXISTS (
          SELECT 1 FROM chain WHERE manager_id = ${employeeId}
        ) AS is_circular
      `);

      if (circular?.is_circular) {
        throw new Error(
          "This assignment would create a circular reporting relationship",
        );
      }
    }

    // Detect changes for employment history
    const changes = detectChanges(
      current as unknown as Record<string, unknown>,
      { reportsTo: newReportsTo },
    );

    // Update in a transaction
    const result = await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(employees)
        .set({
          reportsTo: newReportsTo,
          updatedBy: ctx.userId,
        })
        .where(and(eq(employees.id, employeeId), eq(employees.orgId, ctx.orgId)))
        .returning();

      // Insert employment history record
      if (changes.length > 0) {
        const changeType = determineChangeType(changes);
        const today = new Date().toISOString().split("T")[0];

        const historyRecord = buildHistoryRecord({
          employeeId,
          orgId: ctx.orgId,
          userId: ctx.userId,
          current: current as unknown as Record<string, unknown>,
          changes,
          changeType,
          effectiveDate: today,
          reason,
        });

        await tx.insert(employmentHistory).values(historyRecord);
      }

      return updated;
    });

    return { employee: result, changed: true };
  },
  { permission: "hr_employees.update", revalidatePath: "/org-chart" },
);
