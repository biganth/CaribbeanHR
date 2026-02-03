"use server";

import { createAction } from "@/lib/actions";
import { db, publicHolidays } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import { createHolidaySchema } from "../schemas/time-off";

export const createHoliday = createAction(
  createHolidaySchema,
  async (input, ctx) => {
    // Check for duplicate (name + year + orgId)
    const [existing] = await db
      .select({ id: publicHolidays.id })
      .from(publicHolidays)
      .where(
        and(
          eq(publicHolidays.orgId, ctx.orgId),
          eq(publicHolidays.name, input.name),
          eq(publicHolidays.year, input.year),
        ),
      )
      .limit(1);

    if (existing) {
      throw new Error(
        "A public holiday with this name already exists for the given year",
      );
    }

    const [holiday] = await db
      .insert(publicHolidays)
      .values({
        ...input,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
      })
      .returning();

    return holiday;
  },
  { permission: "time_off.create" },
);
