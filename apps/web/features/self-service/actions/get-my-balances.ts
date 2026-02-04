"use server";

import { createAction } from "@/lib/actions";
import { db, timeOffBalances, timeOffPolicies } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import { getMyBalancesSchema } from "../schemas/dashboard";

export const getMyBalances = createAction(
  getMyBalancesSchema,
  async (input, ctx) => {
    if (!ctx.employeeId) {
      throw new Error("No employee record linked to your account");
    }

    const data = await db
      .select({
        id: timeOffBalances.id,
        policyId: timeOffBalances.policyId,
        balanceYear: timeOffBalances.balanceYear,
        openingBalance: timeOffBalances.openingBalance,
        accrued: timeOffBalances.accrued,
        used: timeOffBalances.used,
        pending: timeOffBalances.pending,
        adjustment: timeOffBalances.adjustment,
        carryoverFromPrevious: timeOffBalances.carryoverFromPrevious,
        carryoverExpired: timeOffBalances.carryoverExpired,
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
          eq(timeOffBalances.employeeId, ctx.employeeId),
          eq(timeOffBalances.balanceYear, input.year),
          eq(timeOffBalances.orgId, ctx.orgId),
        ),
      );

    // Compute remaining balance for each policy
    return data.map((b) => {
      const opening = Number(b.openingBalance ?? 0);
      const accrued = Number(b.accrued ?? 0);
      const adjustment = Number(b.adjustment ?? 0);
      const carryover = Number(b.carryoverFromPrevious ?? 0);
      const expired = Number(b.carryoverExpired ?? 0);
      const used = Number(b.used ?? 0);
      const pending = Number(b.pending ?? 0);
      const remaining = opening + accrued + adjustment + carryover - expired - used - pending;

      return {
        id: b.id,
        policyName: b.policyName,
        policyType: b.policyType,
        policyColorHex: b.policyColorHex,
        used,
        pending,
        remaining: Math.max(0, remaining),
        total: opening + accrued + adjustment + carryover - expired,
      };
    });
  },
  // No permission required — employees can view their own balances
);
