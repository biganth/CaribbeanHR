"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  employees,
  profileChangeRequests,
  selfServiceActions,
  notifications,
  profiles,
} from "@poultry-pro/db";
import { eq, and, isNull, desc, sql } from "drizzle-orm";
import {
  submitChangeRequestSchema,
  listMyChangeRequestsSchema,
  listPendingChangeRequestsSchema,
  approveChangeRequestSchema,
  denyChangeRequestSchema,
  cancelChangeRequestSchema,
} from "../schemas/profile-changes";

// ---------------------------------------------------------------------------
// Helper: human-readable field label
// ---------------------------------------------------------------------------

const FIELD_LABELS: Record<string, string> = {
  firstName: "First Name",
  middleName: "Middle Name",
  lastName: "Last Name",
  preferredName: "Preferred Name",
  maritalStatus: "Marital Status",
};

function getFieldLabel(fieldName: string): string {
  return FIELD_LABELS[fieldName] ?? fieldName;
}

// ---------------------------------------------------------------------------
// Helper: find HR users to notify about new change requests
// ---------------------------------------------------------------------------

async function getHrUserIds(orgId: string): Promise<string[]> {
  const hrProfiles = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(
      and(
        eq(profiles.orgId, orgId),
        sql`${profiles.role} IN ('super_admin', 'admin', 'hr_manager')`,
      ),
    );

  return hrProfiles.map((p) => p.id);
}

// ---------------------------------------------------------------------------
// Submit a change request
// ---------------------------------------------------------------------------

export const submitChangeRequest = createAction(
  submitChangeRequestSchema,
  async (input, ctx) => {
    if (!ctx.employeeId) {
      throw new Error("No employee record linked to your account");
    }

    // Get current value of the field
    const [current] = await db
      .select()
      .from(employees)
      .where(
        and(
          eq(employees.id, ctx.employeeId),
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
        ),
      )
      .limit(1);

    if (!current) {
      throw new Error("Employee record not found");
    }

    const currentValue =
      current[input.fieldName as keyof typeof current]?.toString() ?? null;

    // Check for existing pending request on the same field
    const [existing] = await db
      .select({ id: profileChangeRequests.id })
      .from(profileChangeRequests)
      .where(
        and(
          eq(profileChangeRequests.employeeId, ctx.employeeId),
          eq(profileChangeRequests.fieldName, input.fieldName),
          eq(profileChangeRequests.status, "pending"),
          eq(profileChangeRequests.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (existing) {
      throw new Error(
        `You already have a pending change request for ${getFieldLabel(input.fieldName)}`,
      );
    }

    const [request] = await db
      .insert(profileChangeRequests)
      .values({
        employeeId: ctx.employeeId,
        fieldName: input.fieldName,
        currentValue,
        requestedValue: input.requestedValue,
        reason: input.reason,
        orgId: ctx.orgId,
      })
      .returning();

    // Log self-service action
    await db.insert(selfServiceActions).values({
      employeeId: ctx.employeeId,
      userId: ctx.userId,
      actionType: "profile_update",
      entityType: "profile_change_request",
      entityId: request.id,
      changes: {
        [input.fieldName]: {
          old: currentValue,
          new: input.requestedValue,
        },
      },
      orgId: ctx.orgId,
    });

    // Notify HR users
    const hrUserIds = await getHrUserIds(ctx.orgId);
    const employeeName = `${current.firstName} ${current.lastName}`;

    for (const hrUserId of hrUserIds) {
      await db.insert(notifications).values({
        recipientId: hrUserId,
        type: "approval_needed",
        title: "Profile Change Request",
        message: `${employeeName} has requested a change to their ${getFieldLabel(input.fieldName)}`,
        actionUrl: "/change-requests",
        priority: "normal",
        entityType: "profile_change_request",
        entityId: request.id,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
      });
    }

    return request;
  },
);

// ---------------------------------------------------------------------------
// List my change requests (employee view)
// ---------------------------------------------------------------------------

export const listMyChangeRequests = createAction(
  listMyChangeRequestsSchema,
  async (input, ctx) => {
    if (!ctx.employeeId) {
      throw new Error("No employee record linked to your account");
    }

    const conditions = [
      eq(profileChangeRequests.employeeId, ctx.employeeId),
      eq(profileChangeRequests.orgId, ctx.orgId),
    ];

    if (input.status) {
      conditions.push(eq(profileChangeRequests.status, input.status));
    }

    const [requests, countResult] = await Promise.all([
      db
        .select()
        .from(profileChangeRequests)
        .where(and(...conditions))
        .orderBy(desc(profileChangeRequests.createdAt))
        .limit(input.limit)
        .offset(input.offset),
      db
        .select({ count: sql<number>`count(*)` })
        .from(profileChangeRequests)
        .where(and(...conditions)),
    ]);

    return {
      requests,
      total: Number(countResult[0]?.count ?? 0),
    };
  },
);

// ---------------------------------------------------------------------------
// List pending change requests (HR view)
// ---------------------------------------------------------------------------

export const listPendingChangeRequests = createAction(
  listPendingChangeRequestsSchema,
  async (input, ctx) => {
    const conditions = [
      eq(profileChangeRequests.orgId, ctx.orgId),
      eq(profileChangeRequests.status, input.status),
    ];

    const [requests, countResult] = await Promise.all([
      db
        .select({
          request: profileChangeRequests,
          employeeFirstName: employees.firstName,
          employeeLastName: employees.lastName,
          employeeNumber: employees.employeeNumber,
        })
        .from(profileChangeRequests)
        .innerJoin(
          employees,
          eq(profileChangeRequests.employeeId, employees.id),
        )
        .where(and(...conditions))
        .orderBy(desc(profileChangeRequests.createdAt))
        .limit(input.limit)
        .offset(input.offset),
      db
        .select({ count: sql<number>`count(*)` })
        .from(profileChangeRequests)
        .where(and(...conditions)),
    ]);

    return {
      requests: requests.map((r) => ({
        ...r.request,
        employeeName: `${r.employeeFirstName} ${r.employeeLastName}`,
        employeeNumber: r.employeeNumber,
      })),
      total: Number(countResult[0]?.count ?? 0),
    };
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Approve a change request
// ---------------------------------------------------------------------------

export const approveChangeRequest = createAction(
  approveChangeRequestSchema,
  async (input, ctx) => {
    // Fetch the request
    const [request] = await db
      .select()
      .from(profileChangeRequests)
      .where(
        and(
          eq(profileChangeRequests.id, input.id),
          eq(profileChangeRequests.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!request) {
      throw new Error("Change request not found");
    }

    if (request.status !== "pending") {
      throw new Error(`Cannot approve a ${request.status} request`);
    }

    // Apply the change and update request status in a transaction
    const result = await db.transaction(async (tx) => {
      // Update the request status
      const [updated] = await tx
        .update(profileChangeRequests)
        .set({
          status: "approved",
          reviewedBy: ctx.userId,
          reviewedAt: new Date(),
          reviewerNotes: input.reviewerNotes,
        })
        .where(eq(profileChangeRequests.id, input.id))
        .returning();

      // Apply the change to the employee record
      await tx
        .update(employees)
        .set({
          [request.fieldName]: request.requestedValue,
          updatedBy: ctx.userId,
        })
        .where(eq(employees.id, request.employeeId));

      return updated;
    });

    // Notify the employee
    const employeeProfile = await db
      .select({ userId: profiles.id })
      .from(profiles)
      .where(eq(profiles.employeeId, request.employeeId))
      .limit(1);

    if (employeeProfile[0]) {
      await db.insert(notifications).values({
        recipientId: employeeProfile[0].userId,
        type: "profile_update_approved",
        title: "Profile Update Approved",
        message: `Your request to change ${getFieldLabel(request.fieldName)} has been approved`,
        actionUrl: "/portal/profile",
        priority: "normal",
        entityType: "profile_change_request",
        entityId: request.id,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
      });
    }

    return result;
  },
  { permission: "hr_employees.update" },
);

// ---------------------------------------------------------------------------
// Deny a change request
// ---------------------------------------------------------------------------

export const denyChangeRequest = createAction(
  denyChangeRequestSchema,
  async (input, ctx) => {
    const [request] = await db
      .select()
      .from(profileChangeRequests)
      .where(
        and(
          eq(profileChangeRequests.id, input.id),
          eq(profileChangeRequests.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!request) {
      throw new Error("Change request not found");
    }

    if (request.status !== "pending") {
      throw new Error(`Cannot deny a ${request.status} request`);
    }

    const [updated] = await db
      .update(profileChangeRequests)
      .set({
        status: "denied",
        reviewedBy: ctx.userId,
        reviewedAt: new Date(),
        reviewerNotes: input.reviewerNotes,
      })
      .where(eq(profileChangeRequests.id, input.id))
      .returning();

    // Notify the employee
    const employeeProfile = await db
      .select({ userId: profiles.id })
      .from(profiles)
      .where(eq(profiles.employeeId, request.employeeId))
      .limit(1);

    if (employeeProfile[0]) {
      await db.insert(notifications).values({
        recipientId: employeeProfile[0].userId,
        type: "profile_update_denied",
        title: "Profile Update Denied",
        message: `Your request to change ${getFieldLabel(request.fieldName)} was denied: ${input.reviewerNotes}`,
        actionUrl: "/portal/profile",
        priority: "normal",
        entityType: "profile_change_request",
        entityId: request.id,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
      });
    }

    return updated;
  },
  { permission: "hr_employees.update" },
);

// ---------------------------------------------------------------------------
// Cancel a change request (employee cancels their own pending request)
// ---------------------------------------------------------------------------

export const cancelChangeRequest = createAction(
  cancelChangeRequestSchema,
  async (input, ctx) => {
    if (!ctx.employeeId) {
      throw new Error("No employee record linked to your account");
    }

    const [request] = await db
      .select()
      .from(profileChangeRequests)
      .where(
        and(
          eq(profileChangeRequests.id, input.id),
          eq(profileChangeRequests.employeeId, ctx.employeeId),
          eq(profileChangeRequests.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!request) {
      throw new Error("Change request not found");
    }

    if (request.status !== "pending") {
      throw new Error(`Cannot cancel a ${request.status} request`);
    }

    const [updated] = await db
      .update(profileChangeRequests)
      .set({ status: "cancelled" })
      .where(eq(profileChangeRequests.id, input.id))
      .returning();

    return updated;
  },
);
