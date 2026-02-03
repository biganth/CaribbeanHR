"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  timeOffCalendar,
  employees,
  timeOffPolicies,
} from "@poultry-pro/db";
import { eq, and, gte, lte } from "drizzle-orm";
import { getCalendarSchema } from "../schemas/time-off";

export const getCalendar = createAction(
  getCalendarSchema,
  async (input, ctx) => {
    // Build WHERE conditions
    const conditions: ReturnType<typeof eq>[] = [
      eq(timeOffCalendar.orgId, ctx.orgId),
      gte(timeOffCalendar.date, input.startDate),
      lte(timeOffCalendar.date, input.endDate),
    ];

    if (input.departmentId) {
      conditions.push(eq(employees.departmentId, input.departmentId));
    }

    const where = and(...conditions);

    const data = await db
      .select({
        id: timeOffCalendar.id,
        employeeId: timeOffCalendar.employeeId,
        requestId: timeOffCalendar.requestId,
        policyId: timeOffCalendar.policyId,
        publicHolidayId: timeOffCalendar.publicHolidayId,
        date: timeOffCalendar.date,
        dayPortion: timeOffCalendar.dayPortion,
        isPublicHoliday: timeOffCalendar.isPublicHoliday,
        // Joined employee info
        employeeFirstName: employees.firstName,
        employeeLastName: employees.lastName,
        employeeDepartmentId: employees.departmentId,
        // Joined policy info
        policyName: timeOffPolicies.name,
        policyColorHex: timeOffPolicies.colorHex,
      })
      .from(timeOffCalendar)
      .leftJoin(employees, eq(timeOffCalendar.employeeId, employees.id))
      .leftJoin(
        timeOffPolicies,
        eq(timeOffCalendar.policyId, timeOffPolicies.id),
      )
      .where(where);

    // Group entries by date
    const grouped: Record<string, typeof data> = {};
    for (const entry of data) {
      const date = entry.date;
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(entry);
    }

    return Object.entries(grouped).map(([date, entries]) => ({
      date,
      entries,
    }));
  },
  { permission: "time_off.read" },
);
