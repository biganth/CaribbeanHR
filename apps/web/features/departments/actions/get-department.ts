"use server";

import { createAction } from "@/lib/actions";
import { db, departments, employees } from "@poultry-pro/db";
import { eq, and, isNull, sql } from "drizzle-orm";
import { getDepartmentSchema } from "../schemas/department";

export const getDepartment = createAction(
  getDepartmentSchema,
  async (input, ctx) => {
    const [department] = await db
      .select()
      .from(departments)
      .where(
        and(
          eq(departments.id, input.id),
          eq(departments.orgId, ctx.orgId),
          isNull(departments.deletedAt),
        ),
      )
      .limit(1);

    if (!department) {
      throw new Error("Department not found");
    }

    // Fetch child department count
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

    // Fetch active employee count
    const [employeeCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(employees)
      .where(
        and(
          eq(employees.departmentId, input.id),
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
        ),
      );

    return {
      ...department,
      childDepartmentCount: childCount?.count ?? 0,
      employeeCount: employeeCount?.count ?? 0,
    };
  },
  { permission: "hr_departments.read" },
);
