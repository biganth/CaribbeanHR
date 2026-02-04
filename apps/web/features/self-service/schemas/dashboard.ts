import { z } from "zod";

// ---------------------------------------------------------------------------
// Portal Dashboard — My Balances
// ---------------------------------------------------------------------------

export const getMyBalancesSchema = z.object({
  year: z.number().int().min(2000).max(2100),
});

export type GetMyBalancesInput = z.infer<typeof getMyBalancesSchema>;

// ---------------------------------------------------------------------------
// Portal Dashboard — My Upcoming Time Off
// ---------------------------------------------------------------------------

export const getMyUpcomingTimeOffSchema = z.object({
  limit: z.number().int().min(1).max(10).default(3),
});

export type GetMyUpcomingTimeOffInput = z.infer<
  typeof getMyUpcomingTimeOffSchema
>;

// ---------------------------------------------------------------------------
// Portal Dashboard — Upcoming Birthdays & Anniversaries
// ---------------------------------------------------------------------------

export const getUpcomingCelebrationsSchema = z.object({});

export type GetUpcomingCelebrationsInput = z.infer<
  typeof getUpcomingCelebrationsSchema
>;
