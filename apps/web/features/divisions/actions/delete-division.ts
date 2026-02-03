"use server";

import { createAction } from "@/lib/actions";
import { db, divisions, employees } from "@poultry-pro/db";
import { eq, and, isNull, sql } from "drizzle-orm";
import { deleteDivisionSchema } from "../schemas/division";

export const deleteDivision = createAction(
  deleteDivisionSchema,
  async (input, ctx) => {
    // Verify division exists
    const [existing] = await db
      .select({ id: divisions.id })
      .from(divisions)
      .where(
        and(
          eq(divisions.id, input.id),
          eq(divisions.orgId, ctx.orgId),
          isNull(divisions.deletedAt),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Division not found");
    }

    // Check for active employees
    const [empCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(employees)
      .where(
        and(
          eq(employees.divisionId, input.id),
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
        ),
      );

    if (empCount && empCount.count > 0) {
      throw new Error(
        "Cannot delete division with active employees. Reassign employees first.",
      );
    }

    // Soft delete
    const [deleted] = await db
      .update(divisions)
      .set({ deletedAt: new Date() })
      .where(and(eq(divisions.id, input.id), eq(divisions.orgId, ctx.orgId)))
      .returning({ id: divisions.id, deletedAt: divisions.deletedAt });

    return deleted;
  },
  { permission: "hr_divisions.delete" },
);
