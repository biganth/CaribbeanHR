"use server";

import { createAction } from "@/lib/actions";
import { db, departments } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { createDepartmentSchema } from "../schemas/department";

export const createDepartment = createAction(
  createDepartmentSchema,
  async (input, ctx) => {
    // Check for duplicate code within the org
    const [existing] = await db
      .select({ id: departments.id })
      .from(departments)
      .where(
        and(
          eq(departments.orgId, ctx.orgId),
          eq(departments.code, input.code),
          isNull(departments.deletedAt),
        ),
      )
      .limit(1);

    if (existing) {
      throw new Error(
        "A department with this code already exists in your organization",
      );
    }

    // Validate parentId exists if provided
    if (input.parentId) {
      const [parent] = await db
        .select({ id: departments.id })
        .from(departments)
        .where(
          and(
            eq(departments.id, input.parentId),
            eq(departments.orgId, ctx.orgId),
            isNull(departments.deletedAt),
          ),
        )
        .limit(1);

      if (!parent) {
        throw new Error("Parent department not found");
      }
    }

    const [department] = await db
      .insert(departments)
      .values({
        ...input,
        orgId: ctx.orgId,
      })
      .returning();

    return department;
  },
  { permission: "hr_departments.create" },
);
