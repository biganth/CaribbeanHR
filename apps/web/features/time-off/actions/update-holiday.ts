"use server";

import { createAction } from "@/lib/actions";
import { db, publicHolidays } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import { updateHolidaySchema } from "../schemas/time-off";

export const updateHoliday = createAction(
  updateHolidaySchema,
  async (input, ctx) => {
    const { id, ...updates } = input;

    // Verify the holiday exists and belongs to this org
    const [existing] = await db
      .select({ id: publicHolidays.id })
      .from(publicHolidays)
      .where(
        and(
          eq(publicHolidays.id, id),
          eq(publicHolidays.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Public holiday not found");
    }

    const [updated] = await db
      .update(publicHolidays)
      .set(updates)
      .where(
        and(
          eq(publicHolidays.id, id),
          eq(publicHolidays.orgId, ctx.orgId),
        ),
      )
      .returning();

    return updated;
  },
  { permission: "time_off.update" },
);
