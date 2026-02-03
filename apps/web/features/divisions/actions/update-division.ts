"use server";

import { createAction } from "@/lib/actions";
import { db, divisions } from "@poultry-pro/db";
import { eq, and, isNull, ne } from "drizzle-orm";
import { updateDivisionSchema } from "../schemas/division";

export const updateDivision = createAction(
  updateDivisionSchema,
  async (input, ctx) => {
    const { id, ...updates } = input;

    // Verify division exists
    const [current] = await db
      .select()
      .from(divisions)
      .where(
        and(
          eq(divisions.id, id),
          eq(divisions.orgId, ctx.orgId),
          isNull(divisions.deletedAt),
        ),
      )
      .limit(1);

    if (!current) {
      throw new Error("Division not found");
    }

    // Check for duplicate code if it's being changed
    if (updates.code && updates.code !== current.code) {
      const [dup] = await db
        .select({ id: divisions.id })
        .from(divisions)
        .where(
          and(
            eq(divisions.orgId, ctx.orgId),
            eq(divisions.code, updates.code),
            isNull(divisions.deletedAt),
            ne(divisions.id, id),
          ),
        )
        .limit(1);

      if (dup) {
        throw new Error(
          "A division with this code already exists in your organization",
        );
      }
    }

    const [updated] = await db
      .update(divisions)
      .set(updates)
      .where(and(eq(divisions.id, id), eq(divisions.orgId, ctx.orgId)))
      .returning();

    return updated;
  },
  { permission: "hr_divisions.update" },
);
