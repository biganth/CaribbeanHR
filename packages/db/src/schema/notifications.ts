import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";

// Stub notifications table for Stage 3 (time-off approval notifications).
// Will be extended in Stage 5 (Self-Service Portal).

export const notificationTypeEnum = pgEnum("notification_type", [
  "time_off_request",
  "time_off_approved",
  "time_off_denied",
  "time_off_cancelled",
  "onboarding_task_assigned",
  "onboarding_task_due_soon",
  "onboarding_task_overdue",
  "onboarding_task_completed",
  "onboarding_session_started",
  "onboarding_session_completed",
  "onboarding_reminder",
  "general",
]);

export const notifications = pgTable(
  "hr_notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Target
    recipientId: uuid("recipient_id").notNull(),
    type: notificationTypeEnum("notification_type").notNull(),

    // Content
    title: varchar("title", { length: 255 }).notNull(),
    message: text("message"),
    actionUrl: text("action_url"),

    // Status
    isRead: boolean("is_read").notNull().default(false),
    readAt: timestamp("read_at", { withTimezone: true }),

    // Reference to related entity
    entityType: varchar("entity_type", { length: 100 }),
    entityId: uuid("entity_id"),

    // Multi-tenancy
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),

    // Audit
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    createdBy: uuid("created_by"),
  },
  (table) => [
    index("hr_notifications_recipient_id_idx").on(table.recipientId),
    index("hr_notifications_is_read_idx").on(table.isRead),
    index("hr_notifications_org_id_idx").on(table.orgId),
  ],
);

export const notificationsRelations = relations(notifications, ({ one }) => ({
  organization: one(organizations, {
    fields: [notifications.orgId],
    references: [organizations.id],
  }),
}));
