"use server";

import { createAction } from "@/lib/actions";
import { db, locations, employees } from "@poultry-pro/db";
import { eq, and, isNull, sql } from "drizzle-orm";
import { deleteLocationSchema } from "../schemas/location";

export const deleteLocation = createAction(
  deleteLocationSchema,
  async (input, ctx) => {
    // Verify location exists
    const [existing] = await db
      .select({ id: locations.id })
      .from(locations)
      .where(
        and(
          eq(locations.id, input.id),
          eq(locations.orgId, ctx.orgId),
          isNull(locations.deletedAt),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Location not found");
    }

    // Check for active employees
    const [empCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(employees)
      .where(
        and(
          eq(employees.locationId, input.id),
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
        ),
      );

    if (empCount && empCount.count > 0) {
      throw new Error(
        "Cannot delete location with active employees. Reassign employees first.",
      );
    }

    // Soft delete
    const [deleted] = await db
      .update(locations)
      .set({ deletedAt: new Date() })
      .where(and(eq(locations.id, input.id), eq(locations.orgId, ctx.orgId)))
      .returning({ id: locations.id, deletedAt: locations.deletedAt });

    return deleted;
  },
  { permission: "hr_locations.delete" },
);
