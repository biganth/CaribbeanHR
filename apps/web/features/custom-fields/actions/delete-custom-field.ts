"use server";

import { createAction } from "@/lib/actions";
import { db, customFieldDefinitions, customFieldValues } from "@poultry-pro/db";
import { eq, and, sql } from "drizzle-orm";
import { deleteCustomFieldSchema } from "../schemas/custom-field";

export const deleteCustomField = createAction(
  deleteCustomFieldSchema,
  async (input, ctx) => {
    // Verify the field exists and belongs to this org
    const [existing] = await db
      .select({ id: customFieldDefinitions.id })
      .from(customFieldDefinitions)
      .where(
        and(
          eq(customFieldDefinitions.id, input.id),
          eq(customFieldDefinitions.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Custom field not found");
    }

    // Check if any values exist for this field
    const [valueCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(customFieldValues)
      .where(eq(customFieldValues.fieldDefinitionId, input.id));

    if (valueCount && valueCount.count > 0) {
      // Hard delete both values and definition (cascade handles values)
    }

    // Delete the field definition (cascade deletes values)
    const [deleted] = await db
      .delete(customFieldDefinitions)
      .where(
        and(
          eq(customFieldDefinitions.id, input.id),
          eq(customFieldDefinitions.orgId, ctx.orgId),
        ),
      )
      .returning({ id: customFieldDefinitions.id });

    return deleted;
  },
  { permission: "hr_custom_fields.delete" },
);
