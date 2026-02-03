"use server";

import { createAction } from "@/lib/actions";
import { db, customFieldDefinitions } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import { updateCustomFieldSchema } from "../schemas/custom-field";

export const updateCustomField = createAction(
  updateCustomFieldSchema,
  async (input, ctx) => {
    const { id, ...updates } = input;

    // Verify the field exists and belongs to this org
    const [existing] = await db
      .select({ id: customFieldDefinitions.id })
      .from(customFieldDefinitions)
      .where(
        and(
          eq(customFieldDefinitions.id, id),
          eq(customFieldDefinitions.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Custom field not found");
    }

    const [updated] = await db
      .update(customFieldDefinitions)
      .set(updates)
      .where(
        and(
          eq(customFieldDefinitions.id, id),
          eq(customFieldDefinitions.orgId, ctx.orgId),
        ),
      )
      .returning();

    return updated;
  },
  { permission: "hr_custom_fields.update" },
);
