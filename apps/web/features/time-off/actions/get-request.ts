"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  timeOffRequests,
  timeOffApprovalHistory,
  employees,
  timeOffPolicies,
} from "@poultry-pro/db";
import { eq, and, asc, aliasedTable } from "drizzle-orm";
import { getRequestSchema } from "../schemas/time-off";

export const getRequest = createAction(
  getRequestSchema,
  async (input, ctx) => {
    const approver = aliasedTable(employees, "approver");

    // Fetch request with joins
    const [row] = await db
      .select({
        request: timeOffRequests,
        employeeFirstName: employees.firstName,
        employeeLastName: employees.lastName,
        policyName: timeOffPolicies.name,
        policyColorHex: timeOffPolicies.colorHex,
        approverFirstName: approver.firstName,
        approverLastName: approver.lastName,
      })
      .from(timeOffRequests)
      .leftJoin(employees, eq(timeOffRequests.employeeId, employees.id))
      .leftJoin(
        timeOffPolicies,
        eq(timeOffRequests.policyId, timeOffPolicies.id),
      )
      .leftJoin(approver, eq(timeOffRequests.approverId, approver.id))
      .where(
        and(
          eq(timeOffRequests.id, input.id),
          eq(timeOffRequests.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!row) {
      throw new Error("Time-off request not found");
    }

    // Fetch approval history for this request
    const approvalHistory = await db
      .select()
      .from(timeOffApprovalHistory)
      .where(eq(timeOffApprovalHistory.requestId, input.id))
      .orderBy(asc(timeOffApprovalHistory.createdAt));

    const approverName =
      row.approverFirstName && row.approverLastName
        ? `${row.approverFirstName} ${row.approverLastName}`
        : null;

    return {
      ...row.request,
      employeeFirstName: row.employeeFirstName,
      employeeLastName: row.employeeLastName,
      policyName: row.policyName,
      policyColorHex: row.policyColorHex,
      approverName,
      approvalHistory,
    };
  },
  { permission: "time_off.read" },
);
