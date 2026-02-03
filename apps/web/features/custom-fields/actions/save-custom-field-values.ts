"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  customFieldDefinitions,
  customFieldValues,
} from "@poultry-pro/db";
import { eq, and, inArray } from "drizzle-orm";
import { saveCustomFieldValuesSchema } from "../schemas/custom-field";

export const saveCustomFieldValues = createAction(
  saveCustomFieldValuesSchema,
  async (input, ctx) => {
    const { entityType, entityId, values } = input;

    const definitionIds = Object.keys(values);
    if (definitionIds.length === 0) return { saved: 0 };

    // Verify all definition IDs belong to this org
    const definitions = await db
      .select({
        id: customFieldDefinitions.id,
        fieldType: customFieldDefinitions.fieldType,
      })
      .from(customFieldDefinitions)
      .where(
        and(
          eq(customFieldDefinitions.orgId, ctx.orgId),
          inArray(customFieldDefinitions.id, definitionIds),
        ),
      );

    const defMap = new Map(definitions.map((d) => [d.id, d.fieldType]));

    // Delete existing values for these definitions + entity
    await db.delete(customFieldValues).where(
      and(
        eq(customFieldValues.entityType, entityType),
        eq(customFieldValues.entityId, entityId),
        inArray(customFieldValues.fieldDefinitionId, definitionIds),
      ),
    );

    // Build insert rows — skip null values
    const rows = definitionIds
      .filter((defId) => {
        const val = values[defId];
        return val !== null && val !== undefined && val !== "";
      })
      .map((defId) => {
        const fieldType = defMap.get(defId);
        const rawValue = values[defId];

        const row: {
          fieldDefinitionId: string;
          entityType: typeof entityType;
          entityId: string;
          valueText?: string | null;
          valueNumber?: string | null;
          valueDate?: string | null;
          valueBoolean?: boolean | null;
        } = {
          fieldDefinitionId: defId,
          entityType,
          entityId,
        };

        switch (fieldType) {
          case "number":
            row.valueNumber = String(rawValue);
            break;
          case "boolean":
            row.valueBoolean =
              typeof rawValue === "boolean"
                ? rawValue
                : rawValue === "true";
            break;
          case "date":
            row.valueDate = String(rawValue);
            break;
          default:
            // text, select, url, email, phone
            row.valueText = String(rawValue);
            break;
        }

        return row;
      });

    if (rows.length > 0) {
      await db.insert(customFieldValues).values(rows);
    }

    return { saved: rows.length };
  },
  { permission: "hr_employees.update" },
);
