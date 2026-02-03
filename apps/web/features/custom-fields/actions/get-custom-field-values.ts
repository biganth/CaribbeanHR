"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  customFieldDefinitions,
  customFieldValues,
} from "@poultry-pro/db";
import { eq, and, asc } from "drizzle-orm";
import { getCustomFieldValuesSchema } from "../schemas/custom-field";

/** A custom field definition with its current value for an entity */
export interface CustomFieldWithValue {
  definitionId: string;
  fieldName: string;
  fieldKey: string;
  fieldType: string;
  options: string[] | null;
  isRequired: boolean;
  displayOrder: number;
  /** The resolved value (from the appropriate value column) */
  value: string | number | boolean | null;
}

export const getCustomFieldValues = createAction(
  getCustomFieldValuesSchema,
  async (input, ctx) => {
    // Get all active field definitions for this entity type
    const definitions = await db
      .select({
        id: customFieldDefinitions.id,
        fieldName: customFieldDefinitions.fieldName,
        fieldKey: customFieldDefinitions.fieldKey,
        fieldType: customFieldDefinitions.fieldType,
        options: customFieldDefinitions.options,
        isRequired: customFieldDefinitions.isRequired,
        displayOrder: customFieldDefinitions.displayOrder,
      })
      .from(customFieldDefinitions)
      .where(
        and(
          eq(customFieldDefinitions.orgId, ctx.orgId),
          eq(customFieldDefinitions.appliesTo, input.entityType),
          eq(customFieldDefinitions.isActive, true),
        ),
      )
      .orderBy(asc(customFieldDefinitions.displayOrder));

    if (definitions.length === 0) {
      return [];
    }

    // Get all values for this entity
    const values = await db
      .select()
      .from(customFieldValues)
      .where(
        and(
          eq(customFieldValues.entityType, input.entityType),
          eq(customFieldValues.entityId, input.entityId),
        ),
      );

    // Map values by definition ID
    const valueMap = new Map(
      values.map((v) => [v.fieldDefinitionId, v]),
    );

    // Combine definitions with values
    const result: CustomFieldWithValue[] = definitions.map((def) => {
      const val = valueMap.get(def.id);
      let value: string | number | boolean | null = null;

      if (val) {
        switch (def.fieldType) {
          case "number":
            value = val.valueNumber !== null ? Number(val.valueNumber) : null;
            break;
          case "boolean":
            value = val.valueBoolean;
            break;
          case "date":
            value = val.valueDate;
            break;
          default:
            // text, select, url, email, phone all use valueText
            value = val.valueText;
            break;
        }
      }

      return {
        definitionId: def.id,
        fieldName: def.fieldName,
        fieldKey: def.fieldKey,
        fieldType: def.fieldType,
        options: def.options,
        isRequired: def.isRequired,
        displayOrder: def.displayOrder,
        value,
      };
    });

    return result;
  },
  { permission: "hr_employees.read" },
);
