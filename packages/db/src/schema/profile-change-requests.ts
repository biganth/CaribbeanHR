import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { employees } from "./employees";

// Enums
export const profileChangeStatusEnum = pgEnum("profile_change_status", [
  "pending",
  "approved",
  "denied",
  "cancelled",
]);

// Profile Change Requests — pending changes requiring HR approval
export const profileChangeRequests = pgTable(
  "hr_profile_change_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Who is requesting
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),

    // What's changing
    fieldName: varchar("field_name", { length: 100 }).notNull(),
    currentValue: text("current_value"),
    requestedValue: text("requested_value"),

    // Status
    status: profileChangeStatusEnum("status").notNull().default("pending"),

    // Approval
    reviewedBy: uuid("reviewed_by"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewerNotes: text("reviewer_notes"),

    // Employee notes
    reason: text("reason"),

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
    index("hr_profile_change_requests_employee_id_idx").on(table.employeeId),
    index("hr_profile_change_requests_status_idx").on(table.status),
    index("hr_profile_change_requests_org_id_idx").on(table.orgId),
  ],
);

export const profileChangeRequestsRelations = relations(
  profileChangeRequests,
  ({ one }) => ({
    employee: one(employees, {
      fields: [profileChangeRequests.employeeId],
      references: [employees.id],
    }),
    organization: one(organizations, {
      fields: [profileChangeRequests.orgId],
      references: [organizations.id],
    }),
  }),
);
