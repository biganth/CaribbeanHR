"use server";

import { createAction } from "@/lib/actions";
import { db, locations } from "@poultry-pro/db";
import { eq, and, isNull, ne } from "drizzle-orm";
import { updateLocationSchema } from "../schemas/location";

export const updateLocation = createAction(
  updateLocationSchema,
  async (input, ctx) => {
    const { id, ...updates } = input;

    // Verify location exists
    const [current] = await db
      .select()
      .from(locations)
      .where(
        and(
          eq(locations.id, id),
          eq(locations.orgId, ctx.orgId),
          isNull(locations.deletedAt),
        ),
      )
      .limit(1);

    if (!current) {
      throw new Error("Location not found");
    }

    // Check for duplicate name if it's being changed
    if (updates.name && updates.name !== current.name) {
      const [dup] = await db
        .select({ id: locations.id })
        .from(locations)
        .where(
          and(
            eq(locations.orgId, ctx.orgId),
            eq(locations.name, updates.name),
            isNull(locations.deletedAt),
            ne(locations.id, id),
          ),
        )
        .limit(1);

      if (dup) {
        throw new Error(
          "A location with this name already exists in your organization",
        );
      }
    }

    const [updated] = await db
      .update(locations)
      .set(updates)
      .where(and(eq(locations.id, id), eq(locations.orgId, ctx.orgId)))
      .returning();

    return updated;
  },
  { permission: "hr_locations.update" },
);
