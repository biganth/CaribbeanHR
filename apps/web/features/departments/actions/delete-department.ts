"use server";

import { createAction } from "@/lib/actions";
import { db, departments, employees } from "@poultry-pro/db";
import { eq, and, isNull, sql } from "drizzle-orm";
import { deleteDepartmentSchema } from "../schemas/department";

export const deleteDepartment = createAction(
  deleteDepartmentSchema,
  async (input, ctx) => {
    // Verify department exists
    const [existing] = await db
      .select({ id: departments.id })
      .from(departments)
      .where(
        and(
          eq(departments.id, input.id),
          eq(departments.orgId, ctx.orgId),
          isNull(departments.deletedAt),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Department not found");
    }

    // Check for child departments
    const [childCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(departments)
      .where(
        and(
          eq(departments.parentId, input.id),
          eq(departments.orgId, ctx.orgId),
          isNull(departments.deletedAt),
        ),
      );

    if (childCount && childCount.count > 0) {
      throw new Error(
        "Cannot delete department with child departments. Reassign or delete child departments first.",
      );
    }

    // Check for active employees
    const [empCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(employees)
      .where(
        and(
          eq(employees.departmentId, input.id),
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
        ),
      );

    if (empCount && empCount.count > 0) {
      throw new Error(
        "Cannot delete department with active employees. Reassign employees first.",
      );
    }

    // Soft delete
    const [deleted] = await db
      .update(departments)
      .set({ deletedAt: new Date() })
      .where(and(eq(departments.id, input.id), eq(departments.orgId, ctx.orgId)))
      .returning({ id: departments.id, deletedAt: departments.deletedAt });

    return deleted;
  },
  { permission: "hr_departments.delete" },
);
