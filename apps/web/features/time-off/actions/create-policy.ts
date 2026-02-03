"use server";

import { createAction } from "@/lib/actions";
import { db, timeOffPolicies } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { createPolicySchema } from "../schemas/time-off";

export const createPolicy = createAction(
  createPolicySchema,
  async (input, ctx) => {
    // Check for duplicate code within the org
    const [existing] = await db
      .select({ id: timeOffPolicies.id })
      .from(timeOffPolicies)
      .where(
        and(
          eq(timeOffPolicies.orgId, ctx.orgId),
          eq(timeOffPolicies.code, input.code),
          isNull(timeOffPolicies.deletedAt),
        ),
      )
      .limit(1);

    if (existing) {
      throw new Error(
        "A time-off policy with this code already exists in your organization",
      );
    }

    const [policy] = await db
      .insert(timeOffPolicies)
      .values({
        ...input,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
        updatedBy: ctx.userId,
      })
      .returning();

    return policy;
  },
  { permission: "time_off.create" },
);
