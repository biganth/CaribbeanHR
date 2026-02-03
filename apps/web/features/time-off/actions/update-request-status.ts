"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  timeOffRequests,
  timeOffBalances,
  timeOffApprovalHistory,
  timeOffCalendar,
  employees,
  notifications,
} from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { updateRequestStatusSchema } from "../schemas/time-off";

/**
 * Generate an array of date strings (YYYY-MM-DD) between startDate and endDate inclusive.
 */
function generateDateRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const current = new Date(startDate + "T00:00:00Z");
  const end = new Date(endDate + "T00:00:00Z");

  while (current <= end) {
    dates.push(current.toISOString().split("T")[0]);
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return dates;
}

export const updateRequestStatus = createAction(
  updateRequestStatusSchema,
  async (input, ctx) => {
    // Fetch the existing request
    const [request] = await db
      .select()
      .from(timeOffRequests)
      .where(
        and(
          eq(timeOffRequests.id, input.id),
          eq(timeOffRequests.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!request) {
      throw new Error("Time-off request not found");
    }

    // Fetch the employee for notifications
    const [employee] = await db
      .select({
        firstName: employees.firstName,
        lastName: employees.lastName,
        reportsTo: employees.reportsTo,
      })
      .from(employees)
      .where(
        and(
          eq(employees.id, request.employeeId),
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
        ),
      )
      .limit(1);

    // Fetch the balance record
    const currentYear = new Date(request.startDate).getFullYear();
    const [balance] = await db
      .select()
      .from(timeOffBalances)
      .where(
        and(
          eq(timeOffBalances.employeeId, request.employeeId),
          eq(timeOffBalances.policyId, request.policyId),
          eq(timeOffBalances.balanceYear, currentYear),
          eq(timeOffBalances.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!balance) {
      throw new Error("Balance record not found");
    }

    const totalDays = parseFloat(request.totalDays);

    const result = await db.transaction(async (tx) => {
      let updatedRequest;

      switch (input.status) {
        case "approved": {
          if (request.status !== "pending") {
            throw new Error("Only pending requests can be approved");
          }

          // Update request status
          [updatedRequest] = await tx
            .update(timeOffRequests)
            .set({
              status: "approved",
              approverId: ctx.userId,
              approverNotes: input.notes,
              approvedAt: new Date(),
            })
            .where(eq(timeOffRequests.id, input.id))
            .returning();

          // Move balance from pending to used
          const newPending = parseFloat(balance.pending) - totalDays;
          const newUsed = parseFloat(balance.used) + totalDays;
          await tx
            .update(timeOffBalances)
            .set({
              pending: newPending.toFixed(2),
              used: newUsed.toFixed(2),
            })
            .where(eq(timeOffBalances.id, balance.id));

          // Insert approval history
          await tx.insert(timeOffApprovalHistory).values({
            requestId: input.id,
            action: "approved",
            actorId: ctx.userId,
            notes: input.notes,
          });

          // Populate calendar entries (one row per day)
          const dates = generateDateRange(request.startDate, request.endDate);
          const calendarEntries = dates.map((date, index) => {
            let dayPortion: "full" | "first_half" | "second_half" = "full";

            // First day: respect startHalf
            if (index === 0 && request.startHalf !== "full") {
              dayPortion = request.startHalf!;
            }
            // Last day: respect endHalf
            if (
              index === dates.length - 1 &&
              request.endHalf !== "full"
            ) {
              dayPortion = request.endHalf!;
            }

            return {
              employeeId: request.employeeId,
              requestId: request.id,
              policyId: request.policyId,
              date,
              dayPortion,
              isPublicHoliday: false,
              orgId: ctx.orgId,
            };
          });

          if (calendarEntries.length > 0) {
            await tx.insert(timeOffCalendar).values(calendarEntries);
          }

          // Create notification for the employee
          await tx.insert(notifications).values({
            recipientId: request.employeeId,
            type: "time_off_approved",
            title: "Time Off Request Approved",
            message: `Your time off request from ${request.startDate} to ${request.endDate} has been approved`,
            actionUrl: `/time-off/requests/${request.id}`,
            entityType: "time_off_request",
            entityId: request.id,
            orgId: ctx.orgId,
            createdBy: ctx.userId,
          });
          break;
        }

        case "denied": {
          if (request.status !== "pending") {
            throw new Error("Only pending requests can be denied");
          }

          // Update request status
          [updatedRequest] = await tx
            .update(timeOffRequests)
            .set({
              status: "denied",
              approverId: ctx.userId,
              approverNotes: input.notes,
              deniedAt: new Date(),
            })
            .where(eq(timeOffRequests.id, input.id))
            .returning();

          // Decrease pending in balance
          const newPending = parseFloat(balance.pending) - totalDays;
          await tx
            .update(timeOffBalances)
            .set({ pending: newPending.toFixed(2) })
            .where(eq(timeOffBalances.id, balance.id));

          // Insert approval history
          await tx.insert(timeOffApprovalHistory).values({
            requestId: input.id,
            action: "denied",
            actorId: ctx.userId,
            notes: input.notes,
          });

          // Create notification for the employee
          await tx.insert(notifications).values({
            recipientId: request.employeeId,
            type: "time_off_denied",
            title: "Time Off Request Denied",
            message: `Your time off request from ${request.startDate} to ${request.endDate} has been denied`,
            actionUrl: `/time-off/requests/${request.id}`,
            entityType: "time_off_request",
            entityId: request.id,
            orgId: ctx.orgId,
            createdBy: ctx.userId,
          });
          break;
        }

        case "withdrawn": {
          if (request.status !== "pending") {
            throw new Error("Only pending requests can be withdrawn");
          }

          // Update request status
          [updatedRequest] = await tx
            .update(timeOffRequests)
            .set({
              status: "withdrawn",
            })
            .where(eq(timeOffRequests.id, input.id))
            .returning();

          // Decrease pending in balance
          const newPendingW = parseFloat(balance.pending) - totalDays;
          await tx
            .update(timeOffBalances)
            .set({ pending: newPendingW.toFixed(2) })
            .where(eq(timeOffBalances.id, balance.id));

          // Insert approval history
          await tx.insert(timeOffApprovalHistory).values({
            requestId: input.id,
            action: "withdrawn",
            actorId: ctx.userId,
            notes: input.notes,
          });
          break;
        }

        case "cancelled": {
          if (request.status !== "approved") {
            throw new Error("Only approved requests can be cancelled");
          }

          // Update request status
          [updatedRequest] = await tx
            .update(timeOffRequests)
            .set({
              status: "cancelled",
              cancelledAt: new Date(),
              cancelledBy: ctx.userId,
              cancellationReason: input.notes,
            })
            .where(eq(timeOffRequests.id, input.id))
            .returning();

          // Decrease used and refund days
          const newUsedC = parseFloat(balance.used) - totalDays;
          await tx
            .update(timeOffBalances)
            .set({ used: newUsedC.toFixed(2) })
            .where(eq(timeOffBalances.id, balance.id));

          // Delete calendar entries for this request
          await tx
            .delete(timeOffCalendar)
            .where(
              and(
                eq(timeOffCalendar.requestId, request.id),
                eq(timeOffCalendar.orgId, ctx.orgId),
              ),
            );

          // Insert approval history
          await tx.insert(timeOffApprovalHistory).values({
            requestId: input.id,
            action: "cancelled",
            actorId: ctx.userId,
            notes: input.notes,
          });

          // Create notification for the employee's manager
          if (employee?.reportsTo) {
            await tx.insert(notifications).values({
              recipientId: employee.reportsTo,
              type: "time_off_cancelled",
              title: "Time Off Request Cancelled",
              message: `${employee.firstName} ${employee.lastName} has cancelled their time off from ${request.startDate} to ${request.endDate}`,
              actionUrl: `/time-off/requests/${request.id}`,
              entityType: "time_off_request",
              entityId: request.id,
              orgId: ctx.orgId,
              createdBy: ctx.userId,
            });
          }
          break;
        }

        default:
          throw new Error(`Invalid status transition: ${input.status}`);
      }

      return updatedRequest;
    });

    return result;
  },
  { permission: "time_off.create" },
);
