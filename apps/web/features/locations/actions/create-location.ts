"use server";

import { createAction } from "@/lib/actions";
import { db, locations } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { createLocationSchema } from "../schemas/location";

export const createLocation = createAction(
  createLocationSchema,
  async (input, ctx) => {
    // Check for duplicate name within the org
    const [existing] = await db
      .select({ id: locations.id })
      .from(locations)
      .where(
        and(
          eq(locations.orgId, ctx.orgId),
          eq(locations.name, input.name),
          isNull(locations.deletedAt),
        ),
      )
      .limit(1);

    if (existing) {
      throw new Error(
        "A location with this name already exists in your organization",
      );
    }

    const [location] = await db
      .insert(locations)
      .values({
        ...input,
        orgId: ctx.orgId,
      })
      .returning();

    return location;
  },
  { permission: "hr_locations.create" },
);
