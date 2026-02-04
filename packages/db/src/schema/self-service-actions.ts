import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { employees } from "./employees";

// Enums
export const selfServiceActionTypeEnum = pgEnum("self_service_action_type", [
  "profile_view",
  "profile_update",
  "photo_upload",
  "document_view",
  "document_download",
  "time_off_request",
  "time_off_cancel",
  "directory_search",
  "org_chart_view",
  "password_change",
  "mfa_setup",
  "mfa_disable",
  "notification_read",
  "settings_update",
]);

// Self-Service Actions — audit trail of employee self-service activities
export const selfServiceActions = pgTable(
  "hr_self_service_actions",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Who performed the action
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull(), // auth.users id

    // What happened
    actionType: selfServiceActionTypeEnum("action_type").notNull(),

    // Related entity
    entityType: varchar("entity_type", { length: 100 }),
    entityId: uuid("entity_id"),

    // For profile updates, track what changed
    changes: jsonb("changes"), // { "field": { "old": "value", "new": "value" } }

    // Request metadata
    ipAddress: varchar("ip_address", { length: 45 }), // supports IPv6
    userAgent: text("user_agent"),

    // Multi-tenancy
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),

    // Audit (no updatedAt — actions are immutable)
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("hr_self_service_actions_employee_id_idx").on(table.employeeId),
    index("hr_self_service_actions_action_type_idx").on(table.actionType),
    index("hr_self_service_actions_created_at_idx").on(table.createdAt),
    index("hr_self_service_actions_org_id_idx").on(table.orgId),
  ],
);

export const selfServiceActionsRelations = relations(
  selfServiceActions,
  ({ one }) => ({
    employee: one(employees, {
      fields: [selfServiceActions.employeeId],
      references: [employees.id],
    }),
    organization: one(organizations, {
      fields: [selfServiceActions.orgId],
      references: [organizations.id],
    }),
  }),
);
