"use server";

import { createAction } from "@/lib/actions";
import { db, timeOffPolicies } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { getPolicySchema } from "../schemas/time-off";

export const getPolicy = createAction(
  getPolicySchema,
  async (input, ctx) => {
    const [policy] = await db
      .select()
      .from(timeOffPolicies)
      .where(
        and(
          eq(timeOffPolicies.id, input.id),
          eq(timeOffPolicies.orgId, ctx.orgId),
          isNull(timeOffPolicies.deletedAt),
        ),
      )
      .limit(1);

    if (!policy) {
      throw new Error("Policy not found");
    }

    return policy;
  },
  { permission: "time_off.read" },
);
