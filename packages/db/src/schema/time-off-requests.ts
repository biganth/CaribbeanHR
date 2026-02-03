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
import { organizations } from "./organizations";
import { employees } from "./employees";
import { timeOffPolicies } from "./time-off-policies";

// Enums
export const timeOffRequestStatusEnum = pgEnum("time_off_request_status", [
  "draft",
  "pending",
  "approved",
  "denied",
  "cancelled",
  "withdrawn",
]);

export const dayPortionEnum = pgEnum("day_portion", [
  "full",
  "first_half",
  "second_half",
]);

// Time Off Requests
export const timeOffRequests = pgTable(
  "hr_time_off_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // References
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    policyId: uuid("policy_id")
      .notNull()
      .references(() => timeOffPolicies.id),

    // Request Details
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    startHalf: dayPortionEnum("start_half").default("full"),
    endHalf: dayPortionEnum("end_half").default("full"),
    totalDays: decimal("total_days", { precision: 10, scale: 2 }).notNull(),
    totalHours: decimal("total_hours", { precision: 10, scale: 2 }),

    // Status
    status: timeOffRequestStatusEnum("status").notNull().default("pending"),

    // Employee Notes
    employeeNotes: text("employee_notes"),

    // Approval
    approverId: uuid("approver_id").references(() => employees.id),
    approverNotes: text("approver_notes"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    deniedAt: timestamp("denied_at", { withTimezone: true }),

    // Documentation
    documentationUrl: text("documentation_url"),

    // Cancellation
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancelledBy: uuid("cancelled_by"),
    cancellationReason: text("cancellation_reason"),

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
    index("hr_time_off_requests_employee_id_idx").on(table.employeeId),
    index("hr_time_off_requests_dates_idx").on(table.startDate, table.endDate),
    index("hr_time_off_requests_status_idx").on(table.status),
    index("hr_time_off_requests_approver_id_idx").on(table.approverId),
    index("hr_time_off_requests_org_id_idx").on(table.orgId),
  ],
);

export const timeOffRequestsRelations = relations(
  timeOffRequests,
  ({ one }) => ({
    employee: one(employees, {
      fields: [timeOffRequests.employeeId],
      references: [employees.id],
      relationName: "requestEmployee",
    }),
    policy: one(timeOffPolicies, {
      fields: [timeOffRequests.policyId],
      references: [timeOffPolicies.id],
    }),
    approver: one(employees, {
      fields: [timeOffRequests.approverId],
      references: [employees.id],
      relationName: "requestApprover",
    }),
    organization: one(organizations, {
      fields: [timeOffRequests.orgId],
      references: [organizations.id],
    }),
  }),
);
