"use server";

import { withAuth } from "@poultry-pro/auth";
import { db, employees, profiles, userRoles } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { getEmployeeSchema, type GetEmployeeInput } from "../schemas/employee";

/** Roles that can view salary information */
const SALARY_VISIBLE_ROLES = ["super_admin", "admin", "hr_manager"] as const;

export const getEmployee = withAuth(
  async (input: GetEmployeeInput, ctx) => {
    const parsed = getEmployeeSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error("Invalid employee ID");
    }

    const [employee] = await db
      .select()
      .from(employees)
      .where(
        and(
          eq(employees.id, parsed.data.id),
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
        ),
      )
      .limit(1);

    if (!employee) {
      throw new Error("Employee not found");
    }

    // Check if the viewer can see salary fields
    const viewerRoles = await db
      .select({ role: userRoles.role })
      .from(userRoles)
      .where(
        and(eq(userRoles.userId, ctx.userId), eq(userRoles.orgId, ctx.orgId)),
      );

    const canViewSalary = viewerRoles.some((r) =>
      (SALARY_VISIBLE_ROLES as readonly string[]).includes(r.role),
    );

    if (!canViewSalary) {
      return {
        ...employee,
        salaryAmount: null,
        salaryCurrency: null,
        payFrequency: null,
        payType: null,
      };
    }

    return employee;
  },
  { permission: "hr_employees.read" },
);
