"use server";

import { createAction } from "@/lib/actions";
import { db, timeOffBalances, timeOffPolicies } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import { getBalancesSchema } from "../schemas/time-off";

export const getBalances = createAction(
  getBalancesSchema,
  async (input, ctx) => {
    const data = await db
      .select({
        id: timeOffBalances.id,
        employeeId: timeOffBalances.employeeId,
        policyId: timeOffBalances.policyId,
        balanceYear: timeOffBalances.balanceYear,
        openingBalance: timeOffBalances.openingBalance,
        accrued: timeOffBalances.accrued,
        used: timeOffBalances.used,
        pending: timeOffBalances.pending,
        adjustment: timeOffBalances.adjustment,
        carryoverFromPrevious: timeOffBalances.carryoverFromPrevious,
        carryoverExpired: timeOffBalances.carryoverExpired,
        lastAccrualDate: timeOffBalances.lastAccrualDate,
        createdAt: timeOffBalances.createdAt,
        updatedAt: timeOffBalances.updatedAt,
        // Joined policy info
        policyName: timeOffPolicies.name,
        policyColorHex: timeOffPolicies.colorHex,
        policyType: timeOffPolicies.policyType,
      })
      .from(timeOffBalances)
      .leftJoin(
        timeOffPolicies,
        eq(timeOffBalances.policyId, timeOffPolicies.id),
      )
      .where(
        and(
          eq(timeOffBalances.employeeId, input.employeeId),
          eq(timeOffBalances.balanceYear, input.year),
          eq(timeOffBalances.orgId, ctx.orgId),
        ),
      );

    return data;
  },
  { permission: "time_off.read" },
);
