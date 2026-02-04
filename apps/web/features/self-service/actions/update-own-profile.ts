"use server";

import { createAction } from "@/lib/actions";
import { db, employees, selfServiceActions } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { updateOwnProfileSchema } from "../schemas/profile-changes";

/**
 * Update self-editable profile fields directly (no approval needed).
 * Fields: personalPhone, mobilePhone, personalEmail, emergency contact fields.
 */
export const updateOwnProfile = createAction(
  updateOwnProfileSchema,
  async (input, ctx) => {
    if (!ctx.employeeId) {
      throw new Error("No employee record linked to your account");
    }

    // Filter out undefined fields to only update provided values
    const updates: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input)) {
      if (value !== undefined) {
        updates[key] = value;
      }
    }

    if (Object.keys(updates).length === 0) {
      throw new Error("No fields to update");
    }

    // Fetch current values for audit trail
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

    // Build changes object for audit log
    const changes: Record<string, { old: unknown; new: unknown }> = {};
    for (const [key, value] of Object.entries(updates)) {
      const currentValue = current[key as keyof typeof current];
      if (currentValue !== value) {
        changes[key] = { old: currentValue, new: value };
      }
    }

    // If nothing actually changed, return early
    if (Object.keys(changes).length === 0) {
      return { employee: current, changes: {} };
    }

    const [updated] = await db
      .update(employees)
      .set({
        ...updates,
        updatedBy: ctx.userId,
      })
      .where(
        and(
          eq(employees.id, ctx.employeeId),
          eq(employees.orgId, ctx.orgId),
        ),
      )
      .returning();

    // Log the self-service action
    await db.insert(selfServiceActions).values({
      employeeId: ctx.employeeId,
      userId: ctx.userId,
      actionType: "profile_update",
      entityType: "employee",
      entityId: ctx.employeeId,
      changes,
      orgId: ctx.orgId,
    });

    return { employee: updated, changes };
  },
);
