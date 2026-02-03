"use server";

import { createAction } from "@/lib/actions";
import { db, publicHolidays } from "@poultry-pro/db";
import { eq, and, asc } from "drizzle-orm";
import { listHolidaysSchema } from "../schemas/time-off";

export const listHolidays = createAction(
  listHolidaysSchema,
  async (input, ctx) => {
    // Build WHERE conditions
    const conditions: ReturnType<typeof eq>[] = [
      eq(publicHolidays.orgId, ctx.orgId),
    ];

    if (input.year) {
      conditions.push(eq(publicHolidays.year, input.year));
    }

    if (input.country) {
      conditions.push(eq(publicHolidays.country, input.country));
    }

    const where = and(...conditions);

    const data = await db
      .select()
      .from(publicHolidays)
      .where(where)
      .orderBy(asc(publicHolidays.date));

    return {
      data,
      pagination: {
        total: data.length,
      },
    };
  },
  { permission: "time_off.read" },
);
