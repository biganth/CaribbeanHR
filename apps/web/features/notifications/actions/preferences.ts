"use server";

import { createAction } from "@/lib/actions";
import { db, notificationPreferences } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import {
  getPreferencesSchema,
  updatePreferenceSchema,
  updatePreferencesBatchSchema,
} from "../schemas/notifications";

// ---------------------------------------------------------------------------
// Get all notification preferences for the current user
// ---------------------------------------------------------------------------

export const getPreferences = createAction(
  getPreferencesSchema,
  async (_input, ctx) => {
    const prefs = await db
      .select()
      .from(notificationPreferences)
      .where(
        and(
          eq(notificationPreferences.userId, ctx.userId),
          eq(notificationPreferences.orgId, ctx.orgId),
        ),
      );

    return prefs;
  },
);

// ---------------------------------------------------------------------------
// Update a single notification preference (upsert)
// ---------------------------------------------------------------------------

export const updatePreference = createAction(
  updatePreferenceSchema,
  async (input, ctx) => {
    const { notificationType, ...updates } = input;

    // Check if preference exists
    const [existing] = await db
      .select()
      .from(notificationPreferences)
      .where(
        and(
          eq(notificationPreferences.userId, ctx.userId),
          eq(notificationPreferences.notificationType, notificationType),
        ),
      )
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(notificationPreferences)
        .set(updates)
        .where(eq(notificationPreferences.id, existing.id))
        .returning();
      return updated;
    }

    // Create with defaults merged with updates
    const [created] = await db
      .insert(notificationPreferences)
      .values({
        userId: ctx.userId,
        notificationType,
        inApp: updates.inApp ?? true,
        email: updates.email ?? true,
        push: updates.push ?? false,
        frequency: updates.frequency ?? "immediate",
        orgId: ctx.orgId,
      })
      .returning();

    return created;
  },
);

// ---------------------------------------------------------------------------
// Batch update notification preferences
// ---------------------------------------------------------------------------

export const updatePreferencesBatch = createAction(
  updatePreferencesBatchSchema,
  async (input, ctx) => {
    const results = [];

    for (const pref of input.preferences) {
      const { notificationType, ...values } = pref;

      // Check if preference exists
      const [existing] = await db
        .select({ id: notificationPreferences.id })
        .from(notificationPreferences)
        .where(
          and(
            eq(notificationPreferences.userId, ctx.userId),
            eq(notificationPreferences.notificationType, notificationType),
          ),
        )
        .limit(1);

      if (existing) {
        const [updated] = await db
          .update(notificationPreferences)
          .set(values)
          .where(eq(notificationPreferences.id, existing.id))
          .returning();
        results.push(updated);
      } else {
        const [created] = await db
          .insert(notificationPreferences)
          .values({
            userId: ctx.userId,
            notificationType,
            ...values,
            orgId: ctx.orgId,
          })
          .returning();
        results.push(created);
      }
    }

    return results;
  },
);
