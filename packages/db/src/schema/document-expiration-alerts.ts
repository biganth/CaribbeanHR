import {
  pgTable,
  pgEnum,
  uuid,
  integer,
  boolean,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { documents } from "./documents";

// Enums
export const expirationAlertStatusEnum = pgEnum("expiration_alert_status", [
  "active",
  "sent",
  "dismissed",
]);

// Document Expiration Alerts — alert configuration for expiring documents
export const documentExpirationAlerts = pgTable(
  "hr_document_expiration_alerts",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Document reference
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),

    // Alert configuration
    alertDaysBefore: integer("alert_days_before").notNull().default(30), // Days before expiry to alert
    isRecurring: boolean("is_recurring").notNull().default(false), // Alert again if not addressed

    // Status
    status: expirationAlertStatusEnum("status").notNull().default("active"),

    // Notification tracking
    lastAlertSentAt: timestamp("last_alert_sent_at", { withTimezone: true }),
    nextAlertAt: timestamp("next_alert_at", { withTimezone: true }),
    alertCount: integer("alert_count").notNull().default(0),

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
    createdBy: uuid("created_by"),
  },
  (table) => [
    index("hr_doc_expiration_alerts_document_id_idx").on(table.documentId),
    index("hr_doc_expiration_alerts_status_idx").on(table.status),
    index("hr_doc_expiration_alerts_next_alert_at_idx").on(table.nextAlertAt),
    index("hr_doc_expiration_alerts_org_id_idx").on(table.orgId),
  ],
);

export const documentExpirationAlertsRelations = relations(
  documentExpirationAlerts,
  ({ one }) => ({
    document: one(documents, {
      fields: [documentExpirationAlerts.documentId],
      references: [documents.id],
    }),
    organization: one(organizations, {
      fields: [documentExpirationAlerts.orgId],
      references: [organizations.id],
    }),
  }),
);
