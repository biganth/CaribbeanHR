import {
  pgTable,
  pgEnum,
  uuid,
  text,
  decimal,
  date,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { timeOffBalances } from "./time-off-balances";

export const adjustmentTypeEnum = pgEnum("adjustment_type", [
  "manual",
  "accrual",
  "carryover",
  "expiry",
  "correction",
  "payout",
]);

export const timeOffBalanceAdjustments = pgTable(
  "hr_time_off_balance_adjustments",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Reference
    balanceId: uuid("balance_id")
      .notNull()
      .references(() => timeOffBalances.id, { onDelete: "cascade" }),

    // Adjustment details
    adjustmentType: adjustmentTypeEnum("adjustment_type").notNull(),
    amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
    previousBalance: decimal("previous_balance", { precision: 10, scale: 2 })
      .notNull(),
    newBalance: decimal("new_balance", { precision: 10, scale: 2 }).notNull(),
    reason: text("reason"),
    effectiveDate: date("effective_date").notNull(),

    // Audit
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    createdBy: uuid("created_by"),
  },
  (table) => [
    index("hr_time_off_balance_adj_balance_id_idx").on(table.balanceId),
  ],
);

export const timeOffBalanceAdjustmentsRelations = relations(
  timeOffBalanceAdjustments,
  ({ one }) => ({
    balance: one(timeOffBalances, {
      fields: [timeOffBalanceAdjustments.balanceId],
      references: [timeOffBalances.id],
    }),
  }),
);
