"use server";

import { createAction } from "@/lib/actions";
import { db, divisions } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { createDivisionSchema } from "../schemas/division";

export const createDivision = createAction(
  createDivisionSchema,
  async (input, ctx) => {
    // Check for duplicate code within the org
    if (input.code) {
      const [existing] = await db
        .select({ id: divisions.id })
        .from(divisions)
        .where(
          and(
            eq(divisions.orgId, ctx.orgId),
            eq(divisions.code, input.code),
            isNull(divisions.deletedAt),
          ),
        )
        .limit(1);

      if (existing) {
        throw new Error(
          "A division with this code already exists in your organization",
        );
      }
    }

    const [division] = await db
      .insert(divisions)
      .values({
        ...input,
        orgId: ctx.orgId,
      })
      .returning();

    return division;
  },
  { permission: "hr_divisions.create" },
);
