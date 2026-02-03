"use server";

import { createAction } from "@/lib/actions";
import { db, timeOffPolicies } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { deletePolicySchema } from "../schemas/time-off";

export const deletePolicy = createAction(
  deletePolicySchema,
  async (input, ctx) => {
    // Verify policy exists and belongs to org
    const [existing] = await db
      .select({ id: timeOffPolicies.id })
      .from(timeOffPolicies)
      .where(
        and(
          eq(timeOffPolicies.id, input.id),
          eq(timeOffPolicies.orgId, ctx.orgId),
          isNull(timeOffPolicies.deletedAt),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Policy not found");
    }

    // Soft delete
    await db
      .update(timeOffPolicies)
      .set({ deletedAt: new Date() })
      .where(
        and(
          eq(timeOffPolicies.id, input.id),
          eq(timeOffPolicies.orgId, ctx.orgId),
        ),
      );

    return { success: true };
  },
  { permission: "time_off.delete" },
);
