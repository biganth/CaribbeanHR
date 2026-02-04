"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  documents,
  documentAcknowledgments,
  documentAccess,
  employees,
  profiles,
} from "@poultry-pro/db";
import { eq, and, sql, desc, isNull } from "drizzle-orm";
import {
  acknowledgeDocumentSchema,
  listDocumentAcknowledgmentsSchema,
  getAcknowledgmentStatsSchema,
  listMyPendingAcknowledgmentsSchema,
} from "../schemas/acknowledgment";

// ---------------------------------------------------------------------------
// Helper: get employee ID from auth user ID
// ---------------------------------------------------------------------------

async function getEmployeeId(userId: string): Promise<string | null> {
  const [profile] = await db
    .select({ employeeId: profiles.employeeId })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);

  return profile?.employeeId ?? null;
}

// ---------------------------------------------------------------------------
// Acknowledge a document
// ---------------------------------------------------------------------------

export const acknowledgeDocument = createAction(
  acknowledgeDocumentSchema,
  async (input, ctx) => {
    const employeeId = await getEmployeeId(ctx.userId);
    if (!employeeId) {
      throw new Error("No employee record linked to your account");
    }

    // Check if already acknowledged
    const [existing] = await db
      .select({ id: documentAcknowledgments.id })
      .from(documentAcknowledgments)
      .where(
        and(
          eq(documentAcknowledgments.documentId, input.documentId),
          eq(documentAcknowledgments.employeeId, employeeId),
          eq(documentAcknowledgments.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (existing) {
      return { alreadyAcknowledged: true, id: existing.id };
    }

    const [ack] = await db
      .insert(documentAcknowledgments)
      .values({
        documentId: input.documentId,
        employeeId,
        notes: input.notes ?? null,
        orgId: ctx.orgId,
      })
      .returning({ id: documentAcknowledgments.id });

    return { alreadyAcknowledged: false, id: ack.id };
  },
);

// ---------------------------------------------------------------------------
// List acknowledgments for a document (admin view)
// ---------------------------------------------------------------------------

export const listDocumentAcknowledgments = createAction(
  listDocumentAcknowledgmentsSchema,
  async (input, ctx) => {
    const rows = await db
      .select({
        id: documentAcknowledgments.id,
        employeeId: documentAcknowledgments.employeeId,
        firstName: employees.firstName,
        lastName: employees.lastName,
        employeeNumber: employees.employeeNumber,
        acknowledgedAt: documentAcknowledgments.acknowledgedAt,
        notes: documentAcknowledgments.notes,
      })
      .from(documentAcknowledgments)
      .innerJoin(
        employees,
        eq(documentAcknowledgments.employeeId, employees.id),
      )
      .where(
        and(
          eq(documentAcknowledgments.documentId, input.documentId),
          eq(documentAcknowledgments.orgId, ctx.orgId),
        ),
      )
      .orderBy(desc(documentAcknowledgments.acknowledgedAt))
      .limit(input.limit)
      .offset(input.offset);

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(documentAcknowledgments)
      .where(
        and(
          eq(documentAcknowledgments.documentId, input.documentId),
          eq(documentAcknowledgments.orgId, ctx.orgId),
        ),
      );

    return { rows, total: count };
  },
  { permission: "hr_documents.read" },
);

// ---------------------------------------------------------------------------
// Get acknowledgment stats for a document
// ---------------------------------------------------------------------------

export const getAcknowledgmentStats = createAction(
  getAcknowledgmentStatsSchema,
  async (input, ctx) => {
    // Count total employees with access grants for this document
    const [{ totalGranted }] = await db
      .select({
        totalGranted: sql<number>`count(distinct ${documentAccess.granteeEmployeeId})::int`,
      })
      .from(documentAccess)
      .where(
        and(
          eq(documentAccess.documentId, input.documentId),
          eq(documentAccess.orgId, ctx.orgId),
          eq(documentAccess.granteeType, "employee"),
        ),
      );

    // Count acknowledged
    const [{ totalAcknowledged }] = await db
      .select({
        totalAcknowledged: sql<number>`count(*)::int`,
      })
      .from(documentAcknowledgments)
      .where(
        and(
          eq(documentAcknowledgments.documentId, input.documentId),
          eq(documentAcknowledgments.orgId, ctx.orgId),
        ),
      );

    return {
      totalGranted,
      totalAcknowledged,
      pending: Math.max(0, totalGranted - totalAcknowledged),
      percentage:
        totalGranted > 0
          ? Math.round((totalAcknowledged / totalGranted) * 100)
          : 0,
    };
  },
  { permission: "hr_documents.read" },
);

// ---------------------------------------------------------------------------
// List documents requiring acknowledgment for the current employee
// (used by portal /portal/documents)
// ---------------------------------------------------------------------------

export const listMyPendingAcknowledgments = createAction(
  listMyPendingAcknowledgmentsSchema,
  async (input, ctx) => {
    const employeeId = await getEmployeeId(ctx.userId);
    if (!employeeId) {
      return { rows: [], total: 0 };
    }

    // Documents the employee has access grants to but hasn't acknowledged
    // LEFT JOIN acknowledgments — if null, not yet acknowledged
    const baseConditions = and(
      eq(documentAccess.granteeType, "employee"),
      eq(documentAccess.granteeEmployeeId, employeeId),
      eq(documentAccess.orgId, ctx.orgId),
      eq(documents.status, "active"),
      eq(documents.isLatestVersion, true),
    );

    const ackCondition = input.includeAcknowledged
      ? baseConditions
      : and(baseConditions, isNull(documentAcknowledgments.id));

    const rows = await db
      .select({
        documentId: documents.id,
        title: documents.title,
        description: documents.description,
        fileName: documents.fileName,
        fileType: documents.fileType,
        fileSize: documents.fileSize,
        categoryId: documents.categoryId,
        status: documents.status,
        createdAt: documents.createdAt,
        expiresAt: documents.expiresAt,
        acknowledgedAt: documentAcknowledgments.acknowledgedAt,
        acknowledgmentId: documentAcknowledgments.id,
      })
      .from(documentAccess)
      .innerJoin(documents, eq(documentAccess.documentId, documents.id))
      .leftJoin(
        documentAcknowledgments,
        and(
          eq(documentAcknowledgments.documentId, documents.id),
          eq(documentAcknowledgments.employeeId, employeeId),
        ),
      )
      .where(ackCondition)
      .orderBy(desc(documents.createdAt))
      .limit(input.limit)
      .offset(input.offset);

    // Count
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(documentAccess)
      .innerJoin(documents, eq(documentAccess.documentId, documents.id))
      .leftJoin(
        documentAcknowledgments,
        and(
          eq(documentAcknowledgments.documentId, documents.id),
          eq(documentAcknowledgments.employeeId, employeeId),
        ),
      )
      .where(ackCondition);

    return { rows, total: count };
  },
);
