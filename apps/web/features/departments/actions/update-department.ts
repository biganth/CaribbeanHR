"use server";

import { createAction } from "@/lib/actions";
import { db, departments } from "@poultry-pro/db";
import { eq, and, isNull, ne } from "drizzle-orm";
import { updateDepartmentSchema } from "../schemas/department";

export const updateDepartment = createAction(
  updateDepartmentSchema,
  async (input, ctx) => {
    const { id, ...updates } = input;

    // Verify department exists
    const [current] = await db
      .select()
      .from(departments)
      .where(
        and(
          eq(departments.id, id),
          eq(departments.orgId, ctx.orgId),
          isNull(departments.deletedAt),
        ),
      )
      .limit(1);

    if (!current) {
      throw new Error("Department not found");
    }

    // Check for duplicate code if it's being changed
    if (updates.code && updates.code !== current.code) {
      const [dup] = await db
        .select({ id: departments.id })
        .from(departments)
        .where(
          and(
            eq(departments.orgId, ctx.orgId),
            eq(departments.code, updates.code),
            isNull(departments.deletedAt),
            ne(departments.id, id),
          ),
        )
        .limit(1);

      if (dup) {
        throw new Error(
          "A department with this code already exists in your organization",
        );
      }
    }

    // Prevent setting parentId to self
    if (updates.parentId && updates.parentId === id) {
      throw new Error("A department cannot be its own parent");
    }

    // Validate parentId exists if being changed
    if (updates.parentId && updates.parentId !== current.parentId) {
      const [parent] = await db
        .select({ id: departments.id })
        .from(departments)
        .where(
          and(
            eq(departments.id, updates.parentId),
            eq(departments.orgId, ctx.orgId),
            isNull(departments.deletedAt),
          ),
        )
        .limit(1);

      if (!parent) {
        throw new Error("Parent department not found");
      }
    }

    const [updated] = await db
      .update(departments)
      .set(updates)
      .where(and(eq(departments.id, id), eq(departments.orgId, ctx.orgId)))
      .returning();

    return updated;
  },
  { permission: "hr_departments.update" },
);
