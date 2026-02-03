"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  employmentHistory,
  departments,
  locations,
  jobTitles,
  employees,
} from "@poultry-pro/db";
import { eq, and, desc, aliasedTable } from "drizzle-orm";
import { z } from "zod";

const getEmploymentHistorySchema = z.object({
  employeeId: z.string().uuid(),
});

export type { GetEmploymentHistoryInput };
type GetEmploymentHistoryInput = z.infer<typeof getEmploymentHistorySchema>;

export const getEmploymentHistory = createAction(
  getEmploymentHistorySchema,
  async (input, ctx) => {
    const prevDept = aliasedTable(departments, "prev_dept");
    const newDept = aliasedTable(departments, "new_dept");
    const prevLoc = aliasedTable(locations, "prev_loc");
    const newLoc = aliasedTable(locations, "new_loc");
    const prevTitle = aliasedTable(jobTitles, "prev_title");
    const newTitle = aliasedTable(jobTitles, "new_title");
    const changedByUser = aliasedTable(employees, "changed_by_user");

    const rows = await db
      .select({
        history: employmentHistory,
        previousDepartmentName: prevDept.name,
        newDepartmentName: newDept.name,
        previousLocationName: prevLoc.name,
        newLocationName: newLoc.name,
        previousJobTitleName: prevTitle.title,
        newJobTitleName: newTitle.title,
        changedByFirstName: changedByUser.firstName,
        changedByLastName: changedByUser.lastName,
      })
      .from(employmentHistory)
      .leftJoin(
        prevDept,
        eq(employmentHistory.previousDepartmentId, prevDept.id),
      )
      .leftJoin(
        newDept,
        eq(employmentHistory.newDepartmentId, newDept.id),
      )
      .leftJoin(
        prevLoc,
        eq(employmentHistory.previousLocationId, prevLoc.id),
      )
      .leftJoin(
        newLoc,
        eq(employmentHistory.newLocationId, newLoc.id),
      )
      .leftJoin(
        prevTitle,
        eq(employmentHistory.previousJobTitleId, prevTitle.id),
      )
      .leftJoin(
        newTitle,
        eq(employmentHistory.newJobTitleId, newTitle.id),
      )
      .leftJoin(
        changedByUser,
        eq(employmentHistory.createdBy, changedByUser.id),
      )
      .where(
        and(
          eq(employmentHistory.employeeId, input.employeeId),
          eq(employmentHistory.orgId, ctx.orgId),
        ),
      )
      .orderBy(desc(employmentHistory.effectiveDate), desc(employmentHistory.createdAt));

    return rows.map((row) => ({
      ...row.history,
      previousDepartmentName: row.previousDepartmentName,
      newDepartmentName: row.newDepartmentName,
      previousLocationName: row.previousLocationName,
      newLocationName: row.newLocationName,
      previousJobTitleName: row.previousJobTitleName,
      newJobTitleName: row.newJobTitleName,
      changedByName:
        row.changedByFirstName && row.changedByLastName
          ? `${row.changedByFirstName} ${row.changedByLastName}`
          : null,
    }));
  },
  { permission: "hr_employees.read" },
);
