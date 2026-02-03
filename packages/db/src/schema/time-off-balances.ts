import {
  pgTable,
  uuid,
  integer,
  decimal,
  date,
  timestamp,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { employees } from "./employees";
import { timeOffPolicies } from "./time-off-policies";

// Time Off Balances — per-employee, per-policy, per-year
// NOTE: The `current_balance` GENERATED ALWAYS AS column is added via custom SQL migration.
export const timeOffBalances = pgTable(
  "hr_time_off_balances",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // References
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    policyId: uuid("policy_id")
      .notNull()
      .references(() => timeOffPolicies.id, { onDelete: "cascade" }),

    // Period
    balanceYear: integer("balance_year").notNull(),

    // Balances
    openingBalance: decimal("opening_balance", { precision: 10, scale: 2 })
      .notNull()
      .default("0"),
    accrued: decimal("accrued", { precision: 10, scale: 2 })
      .notNull()
      .default("0"),
    used: decimal("used", { precision: 10, scale: 2 })
      .notNull()
      .default("0"),
    pending: decimal("pending", { precision: 10, scale: 2 })
      .notNull()
      .default("0"),
    adjustment: decimal("adjustment", { precision: 10, scale: 2 })
      .notNull()
      .default("0"),
    carryoverFromPrevious: decimal("carryover_from_previous", {
      precision: 10,
      scale: 2,
    })
      .notNull()
      .default("0"),
    carryoverExpired: decimal("carryover_expired", { precision: 10, scale: 2 })
      .notNull()
      .default("0"),

    // current_balance is a GENERATED ALWAYS AS stored column — added in custom migration
    // It computes: opening_balance + accrued + adjustment + carryover_from_previous - used - pending - carryover_expired

    lastAccrualDate: date("last_accrual_date"),

    // Multi-tenancy
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),

    // Audit
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("hr_time_off_balances_employee_id_idx").on(table.employeeId),
    index("hr_time_off_balances_policy_id_idx").on(table.policyId),
    index("hr_time_off_balances_year_idx").on(table.balanceYear),
    index("hr_time_off_balances_org_id_idx").on(table.orgId),
    unique("hr_time_off_balances_employee_policy_year_unique").on(
      table.employeeId,
      table.policyId,
      table.balanceYear,
    ),
  ],
);

export const timeOffBalancesRelations = relations(
  timeOffBalances,
  ({ one }) => ({
    employee: one(employees, {
      fields: [timeOffBalances.employeeId],
      references: [employees.id],
    }),
    policy: one(timeOffPolicies, {
      fields: [timeOffBalances.policyId],
      references: [timeOffPolicies.id],
    }),
    organization: one(organizations, {
      fields: [timeOffBalances.orgId],
      references: [organizations.id],
    }),
  }),
);
