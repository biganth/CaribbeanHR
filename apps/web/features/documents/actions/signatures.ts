"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  signatureRequests,
  signatureRequestRecipients,
  documents,
  employees,
  notifications,
  profiles,
} from "@poultry-pro/db";
import { eq, and, desc, asc, sql, ilike, or, inArray } from "drizzle-orm";
import { headers } from "next/headers";
import {
  createSignatureRequestSchema,
  sendSignatureRequestSchema,
  signDocumentSchema,
  declineSignatureSchema,
  cancelSignatureRequestSchema,
  listSignatureRequestsSchema,
  getSignatureRequestSchema,
  listMyPendingSignaturesSchema,
} from "../schemas/signature";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Resolve an employee ID to a user (auth) ID via the profiles table.
 * Returns null if the employee has no linked user account.
 */
async function resolveUserIdFromEmployee(
  employeeId: string,
  orgId: string,
): Promise<string | null> {
  const [profile] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(
      and(
        eq(profiles.employeeId, employeeId),
        eq(profiles.orgId, orgId),
      ),
    )
    .limit(1);

  return profile?.id ?? null;
}

// ---------------------------------------------------------------------------
// Create signature request (draft)
// ---------------------------------------------------------------------------

export const createSignatureRequest = createAction(
  createSignatureRequestSchema,
  async (input, ctx) => {
    // Verify document exists in this org
    const [doc] = await db
      .select({ id: documents.id, title: documents.title })
      .from(documents)
      .where(
        and(eq(documents.id, input.documentId), eq(documents.orgId, ctx.orgId)),
      )
      .limit(1);

    if (!doc) {
      throw new Error("Document not found");
    }

    // Verify all recipients are valid employees in this org
    const employeeIds = input.recipients.map((r) => r.employeeId);
    const validEmployees = await db
      .select({ id: employees.id })
      .from(employees)
      .where(
        and(
          inArray(employees.id, employeeIds),
          eq(employees.orgId, ctx.orgId),
        ),
      );

    const validIds = new Set(validEmployees.map((e) => e.id));
    const invalidIds = employeeIds.filter((id) => !validIds.has(id));
    if (invalidIds.length > 0) {
      throw new Error(
        `Invalid employee IDs: ${invalidIds.join(", ")}`,
      );
    }

    // Create request + recipients in a transaction
    const result = await db.transaction(async (tx) => {
      const [request] = await tx
        .insert(signatureRequests)
        .values({
          documentId: input.documentId,
          title: input.title,
          message: input.message ?? null,
          status: "draft",
          totalRecipients: input.recipients.length,
          completedRecipients: 0,
          expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
          orgId: ctx.orgId,
          createdBy: ctx.userId,
        })
        .returning();

      // Insert recipients
      const recipientValues = input.recipients.map((r) => ({
        requestId: request.id,
        employeeId: r.employeeId,
        signOrder: r.signOrder,
        status: "pending" as const,
        orgId: ctx.orgId,
      }));

      await tx.insert(signatureRequestRecipients).values(recipientValues);

      return request;
    });

    return result;
  },
  { permission: "hr_employees.create", revalidatePath: "/documents/signatures" },
);

// ---------------------------------------------------------------------------
// Send signature request (draft -> pending)
// ---------------------------------------------------------------------------

export const sendSignatureRequest = createAction(
  sendSignatureRequestSchema,
  async (input, ctx) => {
    const [request] = await db
      .select()
      .from(signatureRequests)
      .where(
        and(
          eq(signatureRequests.id, input.requestId),
          eq(signatureRequests.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!request) {
      throw new Error("Signature request not found");
    }

    if (request.status !== "draft") {
      throw new Error("Only draft requests can be sent");
    }

    // Transition to pending
    const [updated] = await db
      .update(signatureRequests)
      .set({
        status: "pending",
        sentAt: new Date(),
      })
      .where(eq(signatureRequests.id, input.requestId))
      .returning();

    // Notify recipients
    const recipients = await db
      .select({
        employeeId: signatureRequestRecipients.employeeId,
        signOrder: signatureRequestRecipients.signOrder,
      })
      .from(signatureRequestRecipients)
      .where(eq(signatureRequestRecipients.requestId, input.requestId));

    // Determine which recipients to notify now
    // If sequential signing, only notify the first group (lowest signOrder)
    const minOrder = Math.min(...recipients.map((r) => r.signOrder));
    const toNotify = recipients.filter((r) => r.signOrder === minOrder);

    for (const recipient of toNotify) {
      const userId = await resolveUserIdFromEmployee(
        recipient.employeeId,
        ctx.orgId,
      );
      if (userId) {
        await db.insert(notifications).values({
          recipientId: userId,
          type: "signature_requested",
          title: "Signature Requested",
          message: `You have been asked to sign: ${request.title}`,
          actionUrl: `/documents/signatures/${request.id}/sign`,
          priority: "high",
          entityType: "signature_request",
          entityId: request.id,
          orgId: ctx.orgId,
          createdBy: ctx.userId,
        });
      }
    }

    return updated;
  },
  { permission: "hr_employees.create", revalidatePath: "/documents/signatures" },
);

// ---------------------------------------------------------------------------
// Sign a document (recipient submits signature)
// ---------------------------------------------------------------------------

export const signDocument = createAction(
  signDocumentSchema,
  async (input, ctx) => {
    if (!ctx.employeeId) {
      throw new Error("No employee record linked to your account");
    }

    // Get the request
    const [request] = await db
      .select()
      .from(signatureRequests)
      .where(
        and(
          eq(signatureRequests.id, input.requestId),
          eq(signatureRequests.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!request) {
      throw new Error("Signature request not found");
    }

    if (request.status !== "pending") {
      throw new Error("This signature request is not active");
    }

    // Find the recipient record for this employee
    const [recipient] = await db
      .select()
      .from(signatureRequestRecipients)
      .where(
        and(
          eq(signatureRequestRecipients.requestId, input.requestId),
          eq(signatureRequestRecipients.employeeId, ctx.employeeId),
          eq(signatureRequestRecipients.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!recipient) {
      throw new Error("You are not a recipient of this signature request");
    }

    if (recipient.status !== "pending") {
      throw new Error(`You have already ${recipient.status} this request`);
    }

    // Check sequential signing: is it this recipient's turn?
    const earlierPending = await db
      .select({ id: signatureRequestRecipients.id })
      .from(signatureRequestRecipients)
      .where(
        and(
          eq(signatureRequestRecipients.requestId, input.requestId),
          eq(signatureRequestRecipients.status, "pending"),
          sql`${signatureRequestRecipients.signOrder} < ${recipient.signOrder}`,
        ),
      )
      .limit(1);

    if (earlierPending.length > 0) {
      throw new Error(
        "It is not your turn to sign yet — earlier signers have not completed",
      );
    }

    // Capture signing context
    const hdrs = await headers();
    const ipAddress =
      hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      hdrs.get("x-real-ip") ??
      null;
    const userAgent = hdrs.get("user-agent") ?? null;

    // Update recipient record + request progress in a transaction
    const result = await db.transaction(async (tx) => {
      // Mark recipient as signed
      const [updatedRecipient] = await tx
        .update(signatureRequestRecipients)
        .set({
          status: "signed",
          signedAt: new Date(),
          signatureData: input.signatureData,
          signatureType: input.signatureType,
          ipAddress,
          userAgent,
        })
        .where(eq(signatureRequestRecipients.id, recipient.id))
        .returning();

      // Increment completed count
      const newCompleted = request.completedRecipients + 1;
      const isFullyCompleted = newCompleted >= request.totalRecipients;

      const [updatedRequest] = await tx
        .update(signatureRequests)
        .set({
          completedRecipients: newCompleted,
          ...(isFullyCompleted
            ? { status: "completed" as const, completedAt: new Date() }
            : {}),
        })
        .where(eq(signatureRequests.id, input.requestId))
        .returning();

      return { recipient: updatedRecipient, request: updatedRequest };
    });

    // Notify the request creator that this recipient signed
    if (request.createdBy) {
      await db.insert(notifications).values({
        recipientId: request.createdBy,
        type: "signature_completed",
        title: "Signature Received",
        message: `A recipient has signed: ${request.title}`,
        actionUrl: `/documents/signatures/${request.id}`,
        priority: "normal",
        entityType: "signature_request",
        entityId: request.id,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
      });
    }

    // If sequential and there are more recipients, notify the next group
    if (result.request.status === "pending") {
      const remainingRecipients = await db
        .select({
          employeeId: signatureRequestRecipients.employeeId,
          signOrder: signatureRequestRecipients.signOrder,
        })
        .from(signatureRequestRecipients)
        .where(
          and(
            eq(signatureRequestRecipients.requestId, input.requestId),
            eq(signatureRequestRecipients.status, "pending"),
          ),
        )
        .orderBy(asc(signatureRequestRecipients.signOrder));

      if (remainingRecipients.length > 0) {
        const nextOrder = remainingRecipients[0].signOrder;
        const nextGroup = remainingRecipients.filter(
          (r) => r.signOrder === nextOrder,
        );

        // Only notify if this is a different sign order group than the one that just signed
        if (nextOrder > recipient.signOrder) {
          for (const next of nextGroup) {
            const userId = await resolveUserIdFromEmployee(
              next.employeeId,
              ctx.orgId,
            );
            if (userId) {
              await db.insert(notifications).values({
                recipientId: userId,
                type: "signature_requested",
                title: "Signature Requested",
                message: `You have been asked to sign: ${request.title}`,
                actionUrl: `/documents/signatures/${request.id}/sign`,
                priority: "high",
                entityType: "signature_request",
                entityId: request.id,
                orgId: ctx.orgId,
                createdBy: ctx.userId,
              });
            }
          }
        }
      }
    }

    return result;
  },
  { permission: "hr_employees.read", revalidatePath: "/documents/signatures" },
);

// ---------------------------------------------------------------------------
// Decline a signature request
// ---------------------------------------------------------------------------

export const declineSignature = createAction(
  declineSignatureSchema,
  async (input, ctx) => {
    if (!ctx.employeeId) {
      throw new Error("No employee record linked to your account");
    }

    const [request] = await db
      .select()
      .from(signatureRequests)
      .where(
        and(
          eq(signatureRequests.id, input.requestId),
          eq(signatureRequests.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!request) {
      throw new Error("Signature request not found");
    }

    if (request.status !== "pending") {
      throw new Error("This signature request is not active");
    }

    const [recipient] = await db
      .select()
      .from(signatureRequestRecipients)
      .where(
        and(
          eq(signatureRequestRecipients.requestId, input.requestId),
          eq(signatureRequestRecipients.employeeId, ctx.employeeId),
          eq(signatureRequestRecipients.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!recipient) {
      throw new Error("You are not a recipient of this signature request");
    }

    if (recipient.status !== "pending") {
      throw new Error(`You have already ${recipient.status} this request`);
    }

    // Mark as declined
    const [updated] = await db
      .update(signatureRequestRecipients)
      .set({
        status: "declined",
        declinedAt: new Date(),
        declinedReason: input.reason,
      })
      .where(eq(signatureRequestRecipients.id, recipient.id))
      .returning();

    // Notify the request creator
    if (request.createdBy) {
      await db.insert(notifications).values({
        recipientId: request.createdBy,
        type: "signature_declined",
        title: "Signature Declined",
        message: `A recipient has declined to sign: ${request.title}`,
        actionUrl: `/documents/signatures/${request.id}`,
        priority: "high",
        entityType: "signature_request",
        entityId: request.id,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
      });
    }

    return updated;
  },
  { permission: "hr_employees.read", revalidatePath: "/documents/signatures" },
);

// ---------------------------------------------------------------------------
// Cancel a signature request (creator/admin only)
// ---------------------------------------------------------------------------

export const cancelSignatureRequest = createAction(
  cancelSignatureRequestSchema,
  async (input, ctx) => {
    const [request] = await db
      .select()
      .from(signatureRequests)
      .where(
        and(
          eq(signatureRequests.id, input.requestId),
          eq(signatureRequests.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!request) {
      throw new Error("Signature request not found");
    }

    // Only the creator or admin roles can cancel
    const ADMIN_ROLES = ["super_admin", "admin", "hr_manager"];
    if (
      request.createdBy !== ctx.userId &&
      !ADMIN_ROLES.includes(ctx.role)
    ) {
      throw new Error("You don't have permission to cancel this request");
    }

    if (request.status === "completed" || request.status === "cancelled") {
      throw new Error(`Cannot cancel a ${request.status} request`);
    }

    const [updated] = await db
      .update(signatureRequests)
      .set({ status: "cancelled" })
      .where(eq(signatureRequests.id, input.requestId))
      .returning();

    return updated;
  },
  { permission: "hr_employees.create", revalidatePath: "/documents/signatures" },
);

// ---------------------------------------------------------------------------
// List signature requests (with filters)
// ---------------------------------------------------------------------------

export const listSignatureRequests = createAction(
  listSignatureRequestsSchema,
  async (input, ctx) => {
    const conditions = [eq(signatureRequests.orgId, ctx.orgId)];

    if (input.status) {
      conditions.push(eq(signatureRequests.status, input.status));
    }

    if (input.documentId) {
      conditions.push(eq(signatureRequests.documentId, input.documentId));
    }

    if (input.search) {
      conditions.push(ilike(signatureRequests.title, `%${input.search}%`));
    }

    const [data, countResult] = await Promise.all([
      db
        .select({
          id: signatureRequests.id,
          title: signatureRequests.title,
          status: signatureRequests.status,
          documentId: signatureRequests.documentId,
          documentTitle: documents.title,
          totalRecipients: signatureRequests.totalRecipients,
          completedRecipients: signatureRequests.completedRecipients,
          sentAt: signatureRequests.sentAt,
          completedAt: signatureRequests.completedAt,
          expiresAt: signatureRequests.expiresAt,
          createdAt: signatureRequests.createdAt,
          createdBy: signatureRequests.createdBy,
        })
        .from(signatureRequests)
        .leftJoin(documents, eq(signatureRequests.documentId, documents.id))
        .where(and(...conditions))
        .orderBy(desc(signatureRequests.createdAt))
        .limit(input.limit)
        .offset(input.offset),
      db
        .select({ count: sql<number>`count(*)` })
        .from(signatureRequests)
        .where(and(...conditions)),
    ]);

    return {
      data,
      total: Number(countResult[0]?.count ?? 0),
    };
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Get a single signature request with recipients
// ---------------------------------------------------------------------------

export const getSignatureRequest = createAction(
  getSignatureRequestSchema,
  async (input, ctx) => {
    const [request] = await db
      .select({
        id: signatureRequests.id,
        title: signatureRequests.title,
        message: signatureRequests.message,
        status: signatureRequests.status,
        documentId: signatureRequests.documentId,
        documentTitle: documents.title,
        documentFileName: documents.fileName,
        totalRecipients: signatureRequests.totalRecipients,
        completedRecipients: signatureRequests.completedRecipients,
        sentAt: signatureRequests.sentAt,
        completedAt: signatureRequests.completedAt,
        expiresAt: signatureRequests.expiresAt,
        createdAt: signatureRequests.createdAt,
        createdBy: signatureRequests.createdBy,
      })
      .from(signatureRequests)
      .leftJoin(documents, eq(signatureRequests.documentId, documents.id))
      .where(
        and(
          eq(signatureRequests.id, input.id),
          eq(signatureRequests.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!request) {
      throw new Error("Signature request not found");
    }

    // Get recipients with employee names
    const recipients = await db
      .select({
        id: signatureRequestRecipients.id,
        employeeId: signatureRequestRecipients.employeeId,
        firstName: employees.firstName,
        lastName: employees.lastName,
        status: signatureRequestRecipients.status,
        signedAt: signatureRequestRecipients.signedAt,
        signatureType: signatureRequestRecipients.signatureType,
        declinedAt: signatureRequestRecipients.declinedAt,
        declinedReason: signatureRequestRecipients.declinedReason,
        signOrder: signatureRequestRecipients.signOrder,
        createdAt: signatureRequestRecipients.createdAt,
      })
      .from(signatureRequestRecipients)
      .leftJoin(
        employees,
        eq(signatureRequestRecipients.employeeId, employees.id),
      )
      .where(eq(signatureRequestRecipients.requestId, input.id))
      .orderBy(
        asc(signatureRequestRecipients.signOrder),
        asc(signatureRequestRecipients.createdAt),
      );

    return { ...request, recipients };
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// List pending signatures for the current employee
// ---------------------------------------------------------------------------

export const listMyPendingSignatures = createAction(
  listMyPendingSignaturesSchema,
  async (input, ctx) => {
    if (!ctx.employeeId) {
      return { data: [], total: 0 };
    }

    const conditions = [
      eq(signatureRequestRecipients.employeeId, ctx.employeeId),
      eq(signatureRequestRecipients.orgId, ctx.orgId),
      eq(signatureRequestRecipients.status, "pending"),
      eq(signatureRequests.status, "pending"),
    ];

    const [data, countResult] = await Promise.all([
      db
        .select({
          recipientId: signatureRequestRecipients.id,
          requestId: signatureRequests.id,
          requestTitle: signatureRequests.title,
          requestMessage: signatureRequests.message,
          documentId: signatureRequests.documentId,
          documentTitle: documents.title,
          signOrder: signatureRequestRecipients.signOrder,
          expiresAt: signatureRequests.expiresAt,
          sentAt: signatureRequests.sentAt,
        })
        .from(signatureRequestRecipients)
        .innerJoin(
          signatureRequests,
          eq(signatureRequestRecipients.requestId, signatureRequests.id),
        )
        .leftJoin(
          documents,
          eq(signatureRequests.documentId, documents.id),
        )
        .where(and(...conditions))
        .orderBy(asc(signatureRequestRecipients.signOrder), desc(signatureRequests.sentAt))
        .limit(input.limit)
        .offset(input.offset),
      db
        .select({ count: sql<number>`count(*)` })
        .from(signatureRequestRecipients)
        .innerJoin(
          signatureRequests,
          eq(signatureRequestRecipients.requestId, signatureRequests.id),
        )
        .where(and(...conditions)),
    ]);

    return {
      data,
      total: Number(countResult[0]?.count ?? 0),
    };
  },
);
