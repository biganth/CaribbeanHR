"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  documents,
  documentExpirationAlerts,
  employees,
  notifications,
  profiles,
} from "@poultry-pro/db";
import { eq, and, sql, desc, lte, gte, isNotNull } from "drizzle-orm";
import {
  createExpirationAlertSchema,
  listExpirationAlertsSchema,
  dismissAlertSchema,
  checkExpiringDocumentsSchema,
} from "../schemas/expiration-alert";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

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
// Create expiration alert for a document
// ---------------------------------------------------------------------------

export const createExpirationAlert = createAction(
  createExpirationAlertSchema,
  async (input, ctx) => {
    // Verify document exists and has an expiration date
    const [doc] = await db
      .select({
        id: documents.id,
        expiresAt: documents.expiresAt,
        title: documents.title,
      })
      .from(documents)
      .where(
        and(
          eq(documents.id, input.documentId),
          eq(documents.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!doc) {
      throw new Error("Document not found");
    }
    if (!doc.expiresAt) {
      throw new Error("Document has no expiration date set");
    }

    // Calculate next alert date
    const expiresAt = new Date(doc.expiresAt);
    const nextAlertAt = new Date(expiresAt);
    nextAlertAt.setDate(nextAlertAt.getDate() - input.alertDaysBefore);

    const [alert] = await db
      .insert(documentExpirationAlerts)
      .values({
        documentId: input.documentId,
        alertDaysBefore: input.alertDaysBefore,
        isRecurring: input.isRecurring,
        nextAlertAt,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
      })
      .returning();

    return alert;
  },
  { permission: "hr_documents.create" },
);

// ---------------------------------------------------------------------------
// List expiration alerts
// ---------------------------------------------------------------------------

export const listExpirationAlerts = createAction(
  listExpirationAlertsSchema,
  async (input, ctx) => {
    const conditions = [eq(documentExpirationAlerts.orgId, ctx.orgId)];

    if (input.status) {
      conditions.push(eq(documentExpirationAlerts.status, input.status));
    }

    const rows = await db
      .select({
        id: documentExpirationAlerts.id,
        documentId: documentExpirationAlerts.documentId,
        documentTitle: documents.title,
        documentFileName: documents.fileName,
        documentExpiresAt: documents.expiresAt,
        alertDaysBefore: documentExpirationAlerts.alertDaysBefore,
        isRecurring: documentExpirationAlerts.isRecurring,
        status: documentExpirationAlerts.status,
        lastAlertSentAt: documentExpirationAlerts.lastAlertSentAt,
        nextAlertAt: documentExpirationAlerts.nextAlertAt,
        alertCount: documentExpirationAlerts.alertCount,
        createdAt: documentExpirationAlerts.createdAt,
      })
      .from(documentExpirationAlerts)
      .innerJoin(
        documents,
        eq(documentExpirationAlerts.documentId, documents.id),
      )
      .where(and(...conditions))
      .orderBy(desc(documentExpirationAlerts.nextAlertAt))
      .limit(input.limit)
      .offset(input.offset);

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(documentExpirationAlerts)
      .where(and(...conditions));

    return { rows, total: count };
  },
  { permission: "hr_documents.read" },
);

// ---------------------------------------------------------------------------
// Dismiss an expiration alert
// ---------------------------------------------------------------------------

export const dismissAlert = createAction(
  dismissAlertSchema,
  async (input, ctx) => {
    const [updated] = await db
      .update(documentExpirationAlerts)
      .set({ status: "dismissed" })
      .where(
        and(
          eq(documentExpirationAlerts.id, input.id),
          eq(documentExpirationAlerts.orgId, ctx.orgId),
        ),
      )
      .returning({ id: documentExpirationAlerts.id });

    if (!updated) {
      throw new Error("Alert not found");
    }

    return updated;
  },
  { permission: "hr_documents.update" },
);

// ---------------------------------------------------------------------------
// Batch check for expiring documents — creates notifications
// ---------------------------------------------------------------------------

export const checkExpiringDocuments = createAction(
  checkExpiringDocumentsSchema,
  async (input, ctx) => {
    const now = new Date();
    const results = {
      checked: 0,
      alertsSent: 0,
      expired: 0,
    };

    // Find active alerts where nextAlertAt has passed
    const dueAlerts = await db
      .select({
        alertId: documentExpirationAlerts.id,
        documentId: documentExpirationAlerts.documentId,
        alertDaysBefore: documentExpirationAlerts.alertDaysBefore,
        isRecurring: documentExpirationAlerts.isRecurring,
        alertCount: documentExpirationAlerts.alertCount,
        documentTitle: documents.title,
        documentExpiresAt: documents.expiresAt,
        ownerEmployeeId: documents.ownerEmployeeId,
      })
      .from(documentExpirationAlerts)
      .innerJoin(
        documents,
        eq(documentExpirationAlerts.documentId, documents.id),
      )
      .where(
        and(
          eq(documentExpirationAlerts.orgId, ctx.orgId),
          eq(documentExpirationAlerts.status, "active"),
          lte(documentExpirationAlerts.nextAlertAt, now),
          isNotNull(documents.expiresAt),
        ),
      );

    results.checked = dueAlerts.length;

    if (input.dryRun) {
      return { ...results, dryRun: true, dueAlerts: dueAlerts.length };
    }

    for (const alert of dueAlerts) {
      const expiresAt = new Date(alert.documentExpiresAt!);
      const isExpired = expiresAt <= now;
      const notifType = isExpired
        ? "document_expired" as const
        : "document_expiring_soon" as const;

      if (isExpired) results.expired++;

      // Notify document owner if they have a user account
      if (alert.ownerEmployeeId) {
        const userId = await resolveUserIdFromEmployee(
          alert.ownerEmployeeId,
          ctx.orgId,
        );
        if (userId) {
          const daysUntilExpiry = Math.ceil(
            (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
          );
          const message = isExpired
            ? `Document "${alert.documentTitle}" has expired.`
            : `Document "${alert.documentTitle}" expires in ${daysUntilExpiry} day${daysUntilExpiry === 1 ? "" : "s"}.`;

          await db.insert(notifications).values({
            recipientId: userId,
            type: notifType,
            title: isExpired ? "Document Expired" : "Document Expiring Soon",
            message,
            actionUrl: `/documents/${alert.documentId}`,
            priority: isExpired ? "high" : "normal",
            entityType: "document",
            entityId: alert.documentId,
            orgId: ctx.orgId,
            createdBy: ctx.userId,
          });

          results.alertsSent++;
        }
      }

      // Also notify HR managers by finding users with hr_manager role
      const hrProfiles = await db
        .select({ id: profiles.id })
        .from(profiles)
        .where(
          and(
            eq(profiles.orgId, ctx.orgId),
            eq(profiles.role, "hr_manager"),
          ),
        );

      for (const hr of hrProfiles) {
        // Don't double-notify if the owner IS the HR manager
        if (alert.ownerEmployeeId) {
          const ownerId = await resolveUserIdFromEmployee(
            alert.ownerEmployeeId,
            ctx.orgId,
          );
          if (ownerId === hr.id) continue;
        }

        const daysUntilExpiry = Math.ceil(
          (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
        );
        const message = isExpired
          ? `Document "${alert.documentTitle}" has expired.`
          : `Document "${alert.documentTitle}" expires in ${daysUntilExpiry} day${daysUntilExpiry === 1 ? "" : "s"}.`;

        await db.insert(notifications).values({
          recipientId: hr.id,
          type: notifType,
          title: isExpired ? "Document Expired" : "Document Expiring Soon",
          message,
          actionUrl: `/documents/${alert.documentId}`,
          priority: isExpired ? "high" : "normal",
          entityType: "document",
          entityId: alert.documentId,
          orgId: ctx.orgId,
          createdBy: ctx.userId,
        });

        results.alertsSent++;
      }

      // Update alert status
      if (alert.isRecurring && !isExpired) {
        // Reschedule recurring alert (7 days from now)
        const nextAlertAt = new Date(now);
        nextAlertAt.setDate(nextAlertAt.getDate() + 7);

        await db
          .update(documentExpirationAlerts)
          .set({
            lastAlertSentAt: now,
            nextAlertAt,
            alertCount: alert.alertCount + 1,
          })
          .where(eq(documentExpirationAlerts.id, alert.alertId));
      } else {
        await db
          .update(documentExpirationAlerts)
          .set({
            status: "sent",
            lastAlertSentAt: now,
            alertCount: alert.alertCount + 1,
          })
          .where(eq(documentExpirationAlerts.id, alert.alertId));
      }
    }

    // Also check for documents that have expired but haven't been updated
    const expiredDocs = await db
      .update(documents)
      .set({ status: "expired" })
      .where(
        and(
          eq(documents.orgId, ctx.orgId),
          eq(documents.status, "active"),
          lte(documents.expiresAt, now),
        ),
      )
      .returning({ id: documents.id });

    results.expired += expiredDocs.length;

    return results;
  },
  { permission: "hr_documents.update" },
);
