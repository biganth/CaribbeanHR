"use server";

import { withAuth } from "@poultry-pro/auth";
import { db, employees } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import {
  deleteEmployeeSchema,
  type DeleteEmployeeInput,
} from "../schemas/employee";

export const deleteEmployee = withAuth(
  async (input: DeleteEmployeeInput, ctx) => {
    const parsed = deleteEmployeeSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error("Invalid employee ID");
    }

    // Verify the employee exists and belongs to this org
    const [existing] = await db
      .select({ id: employees.id, deletedAt: employees.deletedAt })
      .from(employees)
      .where(
        and(
          eq(employees.id, parsed.data.id),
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
        and(eq(employees.id, parsed.data.id), eq(employees.orgId, ctx.orgId)),
      )
      .returning({ id: employees.id, deletedAt: employees.deletedAt });

    return deleted;
  },
  { permission: "hr_employees.delete" },
);
