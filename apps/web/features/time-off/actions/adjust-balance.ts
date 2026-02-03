"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  timeOffBalances,
  timeOffBalanceAdjustments,
} from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import { adjustBalanceSchema } from "../schemas/time-off";

export const adjustBalance = createAction(
  adjustBalanceSchema,
  async (input, ctx) => {
    // Validate balance exists and belongs to org
    const [balance] = await db
      .select()
      .from(timeOffBalances)
      .where(
        and(
          eq(timeOffBalances.id, input.balanceId),
          eq(timeOffBalances.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!balance) {
      throw new Error("Balance record not found");
    }

    const amount = parseFloat(input.amount);
    const previousAdjustment = parseFloat(balance.adjustment);
    const newAdjustment = previousAdjustment + amount;

    // Compute previous current_balance for the audit record
    const previousBalance =
      parseFloat(balance.openingBalance) +
      parseFloat(balance.accrued) +
      previousAdjustment +
      parseFloat(balance.carryoverFromPrevious) -
      parseFloat(balance.used) -
      parseFloat(balance.pending) -
      parseFloat(balance.carryoverExpired);

    const newBalance = previousBalance + amount;

    const result = await db.transaction(async (tx) => {
      // Record the adjustment
      await tx.insert(timeOffBalanceAdjustments).values({
        balanceId: balance.id,
        adjustmentType: input.adjustmentType,
        amount: input.amount,
        previousBalance: previousBalance.toFixed(2),
        newBalance: newBalance.toFixed(2),
        reason: input.reason,
        effectiveDate: input.effectiveDate,
        createdBy: ctx.userId,
      });

      // Update the adjustment field in timeOffBalances
      const [updated] = await tx
        .update(timeOffBalances)
        .set({ adjustment: newAdjustment.toFixed(2) })
        .where(eq(timeOffBalances.id, balance.id))
        .returning();

      return updated;
    });

    return result;
  },
  { permission: "time_off.approve" },
);
