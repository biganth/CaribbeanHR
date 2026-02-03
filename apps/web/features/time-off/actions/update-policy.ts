"use server";

import { createAction } from "@/lib/actions";
import { db, timeOffPolicies } from "@poultry-pro/db";
import { eq, and, isNull, ne } from "drizzle-orm";
import { updatePolicySchema } from "../schemas/time-off";

export const updatePolicy = createAction(
  updatePolicySchema,
  async (input, ctx) => {
    const { id, ...updates } = input;

    // Verify policy exists and belongs to org
    const [current] = await db
      .select()
      .from(timeOffPolicies)
      .where(
        and(
          eq(timeOffPolicies.id, id),
          eq(timeOffPolicies.orgId, ctx.orgId),
          isNull(timeOffPolicies.deletedAt),
        ),
      )
      .limit(1);

    if (!current) {
      throw new Error("Policy not found");
    }

    // Check for duplicate code if it's being changed
    if (updates.code && updates.code !== current.code) {
      const [dup] = await db
        .select({ id: timeOffPolicies.id })
        .from(timeOffPolicies)
        .where(
          and(
            eq(timeOffPolicies.orgId, ctx.orgId),
            eq(timeOffPolicies.code, updates.code),
            isNull(timeOffPolicies.deletedAt),
            ne(timeOffPolicies.id, id),
          ),
        )
        .limit(1);

      if (dup) {
        throw new Error(
          "A time-off policy with this code already exists in your organization",
        );
      }
    }

    const [updated] = await db
      .update(timeOffPolicies)
      .set({
        ...updates,
        updatedBy: ctx.userId,
      })
      .where(
        and(
          eq(timeOffPolicies.id, id),
          eq(timeOffPolicies.orgId, ctx.orgId),
        ),
      )
      .returning();

    return updated;
  },
  { permission: "time_off.update" },
);
