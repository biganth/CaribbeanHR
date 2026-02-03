"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  timeOffRequests,
  timeOffBalances,
  timeOffPolicies,
  timeOffApprovalHistory,
  employees,
  notifications,
} from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { createRequestSchema } from "../schemas/time-off";

export const createRequest = createAction(
  createRequestSchema,
  async (input, ctx) => {
    // Validate policy exists and is active
    const [policy] = await db
      .select({ id: timeOffPolicies.id, isActive: timeOffPolicies.isActive })
      .from(timeOffPolicies)
      .where(
        and(
          eq(timeOffPolicies.id, input.policyId),
          eq(timeOffPolicies.orgId, ctx.orgId),
          isNull(timeOffPolicies.deletedAt),
        ),
      )
      .limit(1);

    if (!policy) {
      throw new Error("Time-off policy not found");
    }

    if (!policy.isActive) {
      throw new Error("Time-off policy is not active");
    }

    // Validate balance has enough days
    const currentYear = new Date().getFullYear();
    const [balance] = await db
      .select({
        id: timeOffBalances.id,
        openingBalance: timeOffBalances.openingBalance,
        accrued: timeOffBalances.accrued,
        used: timeOffBalances.used,
        pending: timeOffBalances.pending,
        adjustment: timeOffBalances.adjustment,
        carryoverFromPrevious: timeOffBalances.carryoverFromPrevious,
        carryoverExpired: timeOffBalances.carryoverExpired,
      })
      .from(timeOffBalances)
      .where(
        and(
          eq(timeOffBalances.employeeId, input.employeeId),
          eq(timeOffBalances.policyId, input.policyId),
          eq(timeOffBalances.balanceYear, currentYear),
          eq(timeOffBalances.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!balance) {
      throw new Error("No balance record found for this employee and policy");
    }

    // Compute current_balance (mirrors the generated column formula)
    const currentBalance =
      parseFloat(balance.openingBalance) +
      parseFloat(balance.accrued) +
      parseFloat(balance.adjustment) +
      parseFloat(balance.carryoverFromPrevious) -
      parseFloat(balance.used) -
      parseFloat(balance.pending) -
      parseFloat(balance.carryoverExpired);

    const totalDays = parseFloat(input.totalDays);

    if (currentBalance < totalDays) {
      throw new Error(
        `Insufficient balance. Available: ${currentBalance.toFixed(2)}, Requested: ${totalDays.toFixed(2)}`,
      );
    }

    // Look up the employee's manager for notification
    const [employee] = await db
      .select({
        firstName: employees.firstName,
        lastName: employees.lastName,
        reportsTo: employees.reportsTo,
      })
      .from(employees)
      .where(
        and(
          eq(employees.id, input.employeeId),
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
        ),
      )
      .limit(1);

    if (!employee) {
      throw new Error("Employee not found");
    }

    // Insert request, update balance, create history, and send notification in a transaction
    const result = await db.transaction(async (tx) => {
      // Insert the request
      const [request] = await tx
        .insert(timeOffRequests)
        .values({
          employeeId: input.employeeId,
          policyId: input.policyId,
          startDate: input.startDate,
          endDate: input.endDate,
          startHalf: input.startHalf,
          endHalf: input.endHalf,
          totalDays: input.totalDays,
          employeeNotes: input.employeeNotes,
          status: "pending",
          orgId: ctx.orgId,
        })
        .returning();

      // Increment pending in balance
      const newPending = parseFloat(balance.pending) + totalDays;
      await tx
        .update(timeOffBalances)
        .set({ pending: newPending.toFixed(2) })
        .where(eq(timeOffBalances.id, balance.id));

      // Insert approval history record
      await tx.insert(timeOffApprovalHistory).values({
        requestId: request.id,
        action: "submitted",
        actorId: ctx.userId,
        notes: input.employeeNotes,
      });

      // Create notification for the employee's manager
      if (employee.reportsTo) {
        await tx.insert(notifications).values({
          recipientId: employee.reportsTo,
          type: "time_off_request",
          title: "New Time Off Request",
          message: `${employee.firstName} ${employee.lastName} has requested time off from ${input.startDate} to ${input.endDate}`,
          actionUrl: `/time-off/requests/${request.id}`,
          entityType: "time_off_request",
          entityId: request.id,
          orgId: ctx.orgId,
          createdBy: ctx.userId,
        });
      }

      return request;
    });

    return result;
  },
  { permission: "time_off.create" },
);
