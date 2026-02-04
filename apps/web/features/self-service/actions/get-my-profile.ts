"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  employees,
  departments,
  divisions,
  locations,
  jobTitles,
  selfServiceActions,
} from "@poultry-pro/db";
import { eq, and, isNull, aliasedTable } from "drizzle-orm";
import { getMyProfileSchema } from "../schemas/profile-changes";

export const getMyProfile = createAction(
  getMyProfileSchema,
  async (_input, ctx) => {
    if (!ctx.employeeId) {
      throw new Error("No employee record linked to your account");
    }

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
          eq(employees.id, ctx.employeeId),
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
        ),
      )
      .limit(1);

    if (!row) {
      throw new Error("Employee record not found");
    }

    // Log profile view
    await db.insert(selfServiceActions).values({
      employeeId: ctx.employeeId,
      userId: ctx.userId,
      actionType: "profile_view",
      entityType: "employee",
      entityId: ctx.employeeId,
      orgId: ctx.orgId,
    });

    const managerName =
      row.managerFirstName && row.managerLastName
        ? `${row.managerFirstName} ${row.managerLastName}`
        : null;

    // Employees can see their own compensation
    return {
      ...row.employee,
      departmentName: row.departmentName,
      divisionName: row.divisionName,
      locationName: row.locationName,
      jobTitleName: row.jobTitleName,
      managerName,
      canViewSalary: true,
    };
  },
);
