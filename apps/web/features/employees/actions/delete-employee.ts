"use server";

import { createAction } from "@/lib/actions";
import { db, employees } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { deleteEmployeeSchema } from "../schemas/employee";

export const deleteEmployee = createAction(
  deleteEmployeeSchema,
  async (input, ctx) => {
    // Verify the employee exists and belongs to this org
    const [existing] = await db
      .select({ id: employees.id, deletedAt: employees.deletedAt })
      .from(employees)
      .where(
        and(
          eq(employees.id, input.id),
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Employee not found");
    }

    // Soft delete — set deletedAt, never remove the row
    const [deleted] = await db
      .update(employees)
      .set({
        deletedAt: new Date(),
        updatedBy: ctx.userId,
      })
      .where(
        and(eq(employees.id, input.id), eq(employees.orgId, ctx.orgId)),
      )
      .returning({ id: employees.id, deletedAt: employees.deletedAt });

    return deleted;
  },
  { permission: "hr_employees.delete" },
);
