"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  timeOffRequests,
  employees,
  timeOffPolicies,
} from "@poultry-pro/db";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { listRequestsSchema } from "../schemas/time-off";

export interface RequestListRow {
  id: string;
  employeeId: string;
  policyId: string;
  startDate: string;
  endDate: string;
  startHalf: string | null;
  endHalf: string | null;
  totalDays: string;
  status: string;
  employeeNotes: string | null;
  approverNotes: string | null;
  createdAt: Date;
  employeeFirstName: string | null;
  employeeLastName: string | null;
  policyName: string | null;
  policyColorHex: string | null;
}

export const listRequests = createAction(
  listRequestsSchema,
  async (input, ctx) => {
    const { limit, offset, employeeId, policyId, status, startDate, endDate } =
      input;

    // Build WHERE conditions
    const conditions: ReturnType<typeof eq>[] = [
      eq(timeOffRequests.orgId, ctx.orgId),
    ];

    if (employeeId) {
      conditions.push(eq(timeOffRequests.employeeId, employeeId));
    }

    if (policyId) {
      conditions.push(eq(timeOffRequests.policyId, policyId));
    }

    if (status) {
      conditions.push(eq(timeOffRequests.status, status));
    }

    if (startDate) {
      conditions.push(gte(timeOffRequests.startDate, startDate));
    }

    if (endDate) {
      conditions.push(lte(timeOffRequests.endDate, endDate));
    }

    const where = and(...conditions);

    // Fetch data with joins + total count in parallel
    const [data, [countResult]] = await Promise.all([
      db
        .select({
          id: timeOffRequests.id,
          employeeId: timeOffRequests.employeeId,
          policyId: timeOffRequests.policyId,
          startDate: timeOffRequests.startDate,
          endDate: timeOffRequests.endDate,
          startHalf: timeOffRequests.startHalf,
          endHalf: timeOffRequests.endHalf,
          totalDays: timeOffRequests.totalDays,
          status: timeOffRequests.status,
          employeeNotes: timeOffRequests.employeeNotes,
          approverNotes: timeOffRequests.approverNotes,
          createdAt: timeOffRequests.createdAt,
          // Joined fields
          employeeFirstName: employees.firstName,
          employeeLastName: employees.lastName,
          policyName: timeOffPolicies.name,
          policyColorHex: timeOffPolicies.colorHex,
        })
        .from(timeOffRequests)
        .leftJoin(employees, eq(timeOffRequests.employeeId, employees.id))
        .leftJoin(
          timeOffPolicies,
          eq(timeOffRequests.policyId, timeOffPolicies.id),
        )
        .where(where)
        .orderBy(desc(timeOffRequests.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(timeOffRequests)
        .where(where),
    ]);

    return {
      data,
      pagination: {
        total: countResult?.count ?? 0,
        limit,
        offset,
        hasMore: offset + limit < (countResult?.count ?? 0),
      },
    };
  },
  { permission: "time_off.read" },
);
