"use server";

import { createAction } from "@/lib/actions";
import { db, timeOffRequests, timeOffPolicies } from "@poultry-pro/db";
import { eq, and, gte, asc } from "drizzle-orm";
import { getMyUpcomingTimeOffSchema } from "../schemas/dashboard";

export const getMyUpcomingTimeOff = createAction(
  getMyUpcomingTimeOffSchema,
  async (input, ctx) => {
    if (!ctx.employeeId) {
      throw new Error("No employee record linked to your account");
    }

    const today = new Date().toISOString().slice(0, 10);

    const data = await db
      .select({
        id: timeOffRequests.id,
        startDate: timeOffRequests.startDate,
        endDate: timeOffRequests.endDate,
        totalDays: timeOffRequests.totalDays,
        status: timeOffRequests.status,
        policyName: timeOffPolicies.name,
        policyColorHex: timeOffPolicies.colorHex,
        policyType: timeOffPolicies.policyType,
      })
      .from(timeOffRequests)
      .leftJoin(
        timeOffPolicies,
        eq(timeOffRequests.policyId, timeOffPolicies.id),
      )
      .where(
        and(
          eq(timeOffRequests.employeeId, ctx.employeeId),
          eq(timeOffRequests.orgId, ctx.orgId),
          eq(timeOffRequests.status, "approved"),
          gte(timeOffRequests.endDate, today),
        ),
      )
      .orderBy(asc(timeOffRequests.startDate))
      .limit(input.limit);

    return data;
  },
  // No permission required — employees can view their own upcoming time off
);
