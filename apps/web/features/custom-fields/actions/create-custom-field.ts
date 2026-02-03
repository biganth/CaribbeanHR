"use server";

import { createAction } from "@/lib/actions";
import { db, customFieldDefinitions } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import { createCustomFieldSchema } from "../schemas/custom-field";

export const createCustomField = createAction(
  createCustomFieldSchema,
  async (input, ctx) => {
    // Check for duplicate key within the org
    const [existing] = await db
      .select({ id: customFieldDefinitions.id })
      .from(customFieldDefinitions)
      .where(
        and(
          eq(customFieldDefinitions.orgId, ctx.orgId),
          eq(customFieldDefinitions.fieldKey, input.fieldKey),
        ),
      )
      .limit(1);

    if (existing) {
      throw new Error(
        "A custom field with this key already exists in your organization",
      );
    }

    const [field] = await db
      .insert(customFieldDefinitions)
      .values({
        ...input,
        orgId: ctx.orgId,
      })
      .returning();

    return field;
  },
  { permission: "hr_custom_fields.create" },
);
