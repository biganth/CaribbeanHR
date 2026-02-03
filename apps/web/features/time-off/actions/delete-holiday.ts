"use server";

import { createAction } from "@/lib/actions";
import { db, publicHolidays } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import { deleteHolidaySchema } from "../schemas/time-off";

export const deleteHoliday = createAction(
  deleteHolidaySchema,
  async (input, ctx) => {
    // Verify the holiday exists and belongs to this org
    const [existing] = await db
      .select({ id: publicHolidays.id })
      .from(publicHolidays)
      .where(
        and(
          eq(publicHolidays.id, input.id),
          eq(publicHolidays.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Public holiday not found");
    }

    // Hard delete — holidays don't use soft delete
    await db
      .delete(publicHolidays)
      .where(
        and(
          eq(publicHolidays.id, input.id),
          eq(publicHolidays.orgId, ctx.orgId),
        ),
      );

    return { success: true };
  },
  { permission: "time_off.delete" },
);
