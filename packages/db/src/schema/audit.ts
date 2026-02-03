import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  jsonb,
  text,
  timestamp,
  inet,
  index,
} from "drizzle-orm/pg-core";

export const auditActionEnum = pgEnum("audit_action", [
  "INSERT",
  "UPDATE",
  "DELETE",
]);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id").notNull(),
    tableName: varchar("table_name", { length: 255 }).notNull(),
    recordId: uuid("record_id").notNull(),
    action: auditActionEnum("action").notNull(),
    oldData: jsonb("old_data"),
    newData: jsonb("new_data"),
    changedFields: text("changed_fields").array(),
    userId: uuid("user_id"),
    ipAddress: inet("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("audit_log_table_name_record_id_idx").on(
      table.tableName,
      table.recordId,
    ),
    index("audit_log_org_id_idx").on(table.orgId),
    index("audit_log_created_at_idx").on(table.createdAt),
  ],
);
