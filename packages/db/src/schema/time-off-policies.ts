import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  decimal,
  integer,
  boolean,
  timestamp,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";

// Enums
export const policyTypeEnum = pgEnum("policy_type", [
  "vacation",
  "sick",
  "personal",
  "bereavement",
  "maternity",
  "paternity",
  "unpaid",
  "public_holiday",
  "compensatory",
  "other",
]);

export const accrualTypeEnum = pgEnum("accrual_type", [
  "none",
  "annual",
  "monthly",
  "bi_weekly",
  "weekly",
  "per_pay_period",
  "hours_worked",
]);

export const accrualUnitEnum = pgEnum("accrual_unit", ["days", "hours"]);

export const accrualStartDateEnum = pgEnum("accrual_start_date", [
  "hire_date",
  "calendar_year",
  "fiscal_year",
  "custom",
]);

// Time Off Policies table
export const timeOffPolicies = pgTable(
  "hr_time_off_policies",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Identity
    name: varchar("name", { length: 255 }).notNull(),
    code: varchar("code", { length: 50 }).notNull(),
    description: text("description"),

    // Policy Configuration
    policyType: policyTypeEnum("policy_type").notNull(),

    // Accrual Settings
    accrualType: accrualTypeEnum("accrual_type").notNull().default("none"),
    accrualAmount: decimal("accrual_amount", { precision: 10, scale: 4 })
      .notNull()
      .default("0"),
    accrualUnit: accrualUnitEnum("accrual_unit").notNull().default("days"),
    accrualStartDate: accrualStartDateEnum("accrual_start_date"),

    // Limits
    maxBalance: decimal("max_balance", { precision: 10, scale: 2 }),
    maxCarryover: decimal("max_carryover", { precision: 10, scale: 2 }),
    carryoverExpiryMonths: integer("carryover_expiry_months"),
    minIncrement: decimal("min_increment", { precision: 10, scale: 2 })
      .notNull()
      .default("0.5"),

    // Waiting Period
    waitingPeriodDays: integer("waiting_period_days").notNull().default(0),

    // Request Settings
    requiresApproval: boolean("requires_approval").notNull().default(true),
    requiresDocumentation: boolean("requires_documentation")
      .notNull()
      .default(false),
    minNoticeDays: integer("min_notice_days").default(0),
    maxConsecutiveDays: integer("max_consecutive_days"),

    // Pay Settings
    isPaid: boolean("is_paid").notNull().default(true),
    payPercentage: decimal("pay_percentage", { precision: 5, scale: 2 }).default(
      "100.00",
    ),

    // Barbados Specific
    isStatutory: boolean("is_statutory").notNull().default(false),
    statutoryMinimum: decimal("statutory_minimum", { precision: 10, scale: 2 }),

    // Display
    colorHex: varchar("color_hex", { length: 7 }).default("#3B82F6"),
    displayOrder: integer("display_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),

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
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    index("hr_time_off_policies_org_id_idx").on(table.orgId),
    index("hr_time_off_policies_policy_type_idx").on(table.policyType),
    unique("hr_time_off_policies_org_id_code_unique").on(
      table.orgId,
      table.code,
    ),
  ],
);

export const timeOffPoliciesRelations = relations(
  timeOffPolicies,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [timeOffPolicies.orgId],
      references: [organizations.id],
    }),
  }),
);
