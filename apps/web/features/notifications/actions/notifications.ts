"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  notifications,
  notificationPreferences,
  profiles,
} from "@poultry-pro/db";
import { eq, and, desc, sql, not } from "drizzle-orm";
import {
  listNotificationsSchema,
  markNotificationReadSchema,
  markAllNotificationsReadSchema,
  archiveNotificationSchema,
  archiveAllReadSchema,
  deleteNotificationSchema,
  createNotificationSchema,
} from "../schemas/notifications";

// ---------------------------------------------------------------------------
// Helper: resolve recipient ID (user's auth ID or linked employee ID)
// ---------------------------------------------------------------------------

async function resolveRecipientId(userId: string): Promise<string> {
  const [profile] = await db
    .select({ employeeId: profiles.employee_id })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);

  return profile?.employeeId ?? userId;
}

// ---------------------------------------------------------------------------
// List notifications with pagination and filtering
// ---------------------------------------------------------------------------

export const listNotifications = createAction(
  listNotificationsSchema,
  async (input, ctx) => {
    const { limit, offset, unreadOnly, type, archived } = input;

    const recipientId = await resolveRecipientId(ctx.userId);

    const conditions = [
      eq(notifications.recipientId, recipientId),
      eq(notifications.orgId, ctx.orgId),
      eq(notifications.isArchived, archived),
    ];

    if (unreadOnly) {
      conditions.push(eq(notifications.isRead, false));
    }

    if (type) {
      conditions.push(eq(notifications.type, type));
    }

    const where = and(...conditions);

    const [data, [countResult], [unreadResult]] = await Promise.all([
      db
        .select()
        .from(notifications)
        .where(where)
        .orderBy(desc(notifications.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(notifications)
        .where(where),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(notifications)
        .where(
          and(
            eq(notifications.recipientId, recipientId),
            eq(notifications.orgId, ctx.orgId),
            eq(notifications.isRead, false),
            eq(notifications.isArchived, false),
          ),
        ),
    ]);

    const total = countResult?.count ?? 0;
    const unreadCount = unreadResult?.count ?? 0;

    return {
      data,
      unreadCount,
      pagination: { total, limit, offset, hasMore: offset + limit < total },
    };
  },
);

// ---------------------------------------------------------------------------
// Mark single notification as read
// ---------------------------------------------------------------------------

export const markNotificationRead = createAction(
  markNotificationReadSchema,
  async (input, _ctx) => {
    const [notification] = await db
      .update(notifications)
      .set({
        isRead: true,
        readAt: new Date(),
      })
      .where(eq(notifications.id, input.id))
      .returning();

    if (!notification) {
      throw new Error("Notification not found");
    }

    return notification;
  },
);

// ---------------------------------------------------------------------------
// Mark all notifications as read
// ---------------------------------------------------------------------------

export const markAllNotificationsRead = createAction(
  markAllNotificationsReadSchema,
  async (_input, ctx) => {
    const recipientId = await resolveRecipientId(ctx.userId);

    await db
      .update(notifications)
      .set({
        isRead: true,
        readAt: new Date(),
      })
      .where(
        and(
          eq(notifications.recipientId, recipientId),
          eq(notifications.orgId, ctx.orgId),
          eq(notifications.isRead, false),
        ),
      );

    return { success: true };
  },
);

// ---------------------------------------------------------------------------
// Archive a notification
// ---------------------------------------------------------------------------

export const archiveNotification = createAction(
  archiveNotificationSchema,
  async (input, _ctx) => {
    const [notification] = await db
      .update(notifications)
      .set({ isArchived: true })
      .where(eq(notifications.id, input.id))
      .returning();

    if (!notification) {
      throw new Error("Notification not found");
    }

    return notification;
  },
);

// ---------------------------------------------------------------------------
// Archive all read notifications
// ---------------------------------------------------------------------------

export const archiveAllRead = createAction(
  archiveAllReadSchema,
  async (_input, ctx) => {
    const recipientId = await resolveRecipientId(ctx.userId);

    const result = await db
      .update(notifications)
      .set({ isArchived: true })
      .where(
        and(
          eq(notifications.recipientId, recipientId),
          eq(notifications.orgId, ctx.orgId),
          eq(notifications.isRead, true),
          eq(notifications.isArchived, false),
        ),
      )
      .returning({ id: notifications.id });

    return { archivedCount: result.length };
  },
);

// ---------------------------------------------------------------------------
// Delete a notification
// ---------------------------------------------------------------------------

export const deleteNotification = createAction(
  deleteNotificationSchema,
  async (input, _ctx) => {
    const [notification] = await db
      .delete(notifications)
      .where(eq(notifications.id, input.id))
      .returning();

    if (!notification) {
      throw new Error("Notification not found");
    }

    return { success: true };
  },
);

// ---------------------------------------------------------------------------
// Create a notification (service function for use by other features)
// ---------------------------------------------------------------------------

export const createNotification = createAction(
  createNotificationSchema,
  async (input, ctx) => {
    // Check recipient preferences before creating
    const [pref] = await db
      .select()
      .from(notificationPreferences)
      .where(
        and(
          eq(notificationPreferences.userId, input.recipientId),
          eq(notificationPreferences.notificationType, input.type),
        ),
      )
      .limit(1);

    // If user has explicitly disabled in-app for this type, skip
    if (pref && !pref.inApp) {
      return { skipped: true, reason: "in_app_disabled" };
    }

    // If frequency is "never", skip
    if (pref?.frequency === "never") {
      return { skipped: true, reason: "frequency_never" };
    }

    const [notification] = await db
      .insert(notifications)
      .values({
        recipientId: input.recipientId,
        type: input.type,
        title: input.title,
        message: input.message,
        actionUrl: input.actionUrl,
        priority: input.priority,
        entityType: input.entityType,
        entityId: input.entityId,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
      })
      .returning();

    return { skipped: false, notification };
  },
);
