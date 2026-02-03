"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  employees,
  departments,
  divisions,
  locations,
  jobTitles,
  userRoles,
} from "@poultry-pro/db";
import { eq, and, isNull, aliasedTable } from "drizzle-orm";
import { getEmployeeSchema } from "../schemas/employee";

/** Roles that can view salary information */
const SALARY_VISIBLE_ROLES = ["super_admin", "admin", "hr_manager"] as const;

export const getEmployee = createAction(
  getEmployeeSchema,
  async (input, ctx) => {
    const manager = aliasedTable(employees, "manager");

    const [row] = await db
      .select({
        employee: employees,
        departmentName: departments.name,
        divisionName: divisions.name,
        locationName: locations.name,
        jobTitleName: jobTitles.title,
        managerFirstName: manager.firstName,
        managerLastName: manager.lastName,
      })
      .from(employees)
      .leftJoin(departments, eq(employees.departmentId, departments.id))
      .leftJoin(divisions, eq(employees.divisionId, divisions.id))
      .leftJoin(locations, eq(employees.locationId, locations.id))
      .leftJoin(jobTitles, eq(employees.jobTitleId, jobTitles.id))
      .leftJoin(manager, eq(employees.reportsTo, manager.id))
      .where(
        and(
          eq(employees.id, input.id),
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
        ),
      )
      .limit(1);

    if (!row) {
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

    const managerName =
      row.managerFirstName && row.managerLastName
        ? `${row.managerFirstName} ${row.managerLastName}`
        : null;

    const result = {
      ...row.employee,
      departmentName: row.departmentName,
      divisionName: row.divisionName,
      locationName: row.locationName,
      jobTitleName: row.jobTitleName,
      managerName,
      canViewSalary,
    };

    if (!canViewSalary) {
      return {
        ...result,
        salaryAmount: null,
        salaryCurrency: null,
        payFrequency: null,
        payType: null,
      };
    }

    return result;
  },
  { permission: "hr_employees.read" },
);
