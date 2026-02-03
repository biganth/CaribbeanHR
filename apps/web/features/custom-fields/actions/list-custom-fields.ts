"use server";

import { createAction } from "@/lib/actions";
import { db, customFieldDefinitions } from "@poultry-pro/db";
import { eq, and, or, ilike, asc, desc, sql } from "drizzle-orm";
import { listCustomFieldsSchema } from "../schemas/custom-field";

/** Row returned by the list action */
export interface CustomFieldListRow {
  id: string;
  fieldName: string;
  fieldKey: string;
  fieldType: string;
  options: string[] | null;
  isRequired: boolean;
  appliesTo: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const listCustomFields = createAction(
  listCustomFieldsSchema,
  async (input, ctx) => {
    const { limit, offset, search, appliesTo, isActive, sortBy, sortOrder } =
      input;

    const conditions = [eq(customFieldDefinitions.orgId, ctx.orgId)];

    if (search) {
      conditions.push(
        or(
          ilike(customFieldDefinitions.fieldName, `%${search}%`),
          ilike(customFieldDefinitions.fieldKey, `%${search}%`),
        )!,
      );
    }

    if (appliesTo) {
      conditions.push(eq(customFieldDefinitions.appliesTo, appliesTo));
    }

    if (isActive !== null && isActive !== undefined) {
      conditions.push(eq(customFieldDefinitions.isActive, isActive));
    }

    const where = and(...conditions);

    const sortColumn =
      customFieldDefinitions[sortBy] ?? customFieldDefinitions.displayOrder;
    const orderFn = sortOrder === "desc" ? desc : asc;

    const [data, [countResult]] = await Promise.all([
      db
        .select({
          id: customFieldDefinitions.id,
          fieldName: customFieldDefinitions.fieldName,
          fieldKey: customFieldDefinitions.fieldKey,
          fieldType: customFieldDefinitions.fieldType,
          options: customFieldDefinitions.options,
          isRequired: customFieldDefinitions.isRequired,
          appliesTo: customFieldDefinitions.appliesTo,
          displayOrder: customFieldDefinitions.displayOrder,
          isActive: customFieldDefinitions.isActive,
          createdAt: customFieldDefinitions.createdAt,
          updatedAt: customFieldDefinitions.updatedAt,
        })
        .from(customFieldDefinitions)
        .where(where)
        .orderBy(orderFn(sortColumn))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(customFieldDefinitions)
        .where(where),
    ]);

    return {
      data: data as CustomFieldListRow[],
      pagination: {
        total: countResult?.count ?? 0,
        limit,
        offset,
        hasMore: offset + limit < (countResult?.count ?? 0),
      },
    };
  },
  { permission: "hr_custom_fields.read" },
);
