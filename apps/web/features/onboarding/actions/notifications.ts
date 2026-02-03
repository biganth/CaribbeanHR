"use server";

import { createAction } from "@/lib/actions";
import { db, notifications, profiles } from "@poultry-pro/db";
import { eq, and, desc, sql } from "drizzle-orm";
import {
  listNotificationsSchema,
  markNotificationReadSchema,
  markAllNotificationsReadSchema,
} from "../schemas/onboarding";

export const listNotifications = createAction(
  listNotificationsSchema,
  async (input, ctx) => {
    const { limit, offset, unreadOnly } = input;

    // Get employee ID for current user
    const [profile] = await db
      .select({ employeeId: profiles.employee_id })
      .from(profiles)
      .where(eq(profiles.id, ctx.userId))
      .limit(1);

    const recipientId = profile?.employeeId ?? ctx.userId;

    const conditions = [
      eq(notifications.recipientId, recipientId),
      eq(notifications.orgId, ctx.orgId),
    ];

    if (unreadOnly) {
      conditions.push(eq(notifications.isRead, false));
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

export const markAllNotificationsRead = createAction(
  markAllNotificationsReadSchema,
  async (_input, ctx) => {
    const [profile] = await db
      .select({ employeeId: profiles.employee_id })
      .from(profiles)
      .where(eq(profiles.id, ctx.userId))
      .limit(1);

    const recipientId = profile?.employeeId ?? ctx.userId;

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
