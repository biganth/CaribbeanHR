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

// Enums
export const notificationTypeEnum = pgEnum("notification_type", [
  // Time Off
  "time_off_request",
  "time_off_approved",
  "time_off_denied",
  "time_off_cancelled",
  // Onboarding
  "onboarding_task_assigned",
  "onboarding_task_due_soon",
  "onboarding_task_overdue",
  "onboarding_task_completed",
  "onboarding_session_started",
  "onboarding_session_completed",
  "onboarding_reminder",
  // Self-Service Portal (Stage 5)
  "profile_update_approved",
  "profile_update_denied",
  "announcement",
  "document_shared",
  "birthday",
  "work_anniversary",
  "approval_needed",
  "system",
  "reminder",
  "general",
  // Signatures (Stage 6.5)
  "signature_requested",
  "signature_completed",
  "signature_declined",
  // Documents (Stage 6.6)
  "document_acknowledgment_required",
  "document_expiring_soon",
  "document_expired",
]);

export const notificationPriorityEnum = pgEnum("notification_priority", [
  "low",
  "normal",
  "high",
  "urgent",
]);

// Notifications — in-app notification system
export const notifications = pgTable(
  "hr_notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Target
    recipientId: uuid("recipient_id").notNull(), // auth.users id
    type: notificationTypeEnum("notification_type").notNull(),

    // Content
    title: varchar("title", { length: 255 }).notNull(),
    message: text("message"),
    actionUrl: text("action_url"), // Deep link to relevant page

    // Priority
    priority: notificationPriorityEnum("priority")
      .notNull()
      .default("normal"),

    // Reference to related entity
    entityType: varchar("entity_type", { length: 100 }),
    entityId: uuid("entity_id"),

    // Status
    isRead: boolean("is_read").notNull().default(false),
    readAt: timestamp("read_at", { withTimezone: true }),
    isArchived: boolean("is_archived").notNull().default(false),

    // Delivery tracking
    emailSent: boolean("email_sent").notNull().default(false),
    emailSentAt: timestamp("email_sent_at", { withTimezone: true }),
    pushSent: boolean("push_sent").notNull().default(false),
    pushSentAt: timestamp("push_sent_at", { withTimezone: true }),

    // Expiration
    expiresAt: timestamp("expires_at", { withTimezone: true }),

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
    index("hr_notifications_unread_idx")
      .on(table.recipientId, table.isRead),
    index("hr_notifications_type_idx").on(table.type),
    index("hr_notifications_org_id_idx").on(table.orgId),
  ],
);

export const notificationsRelations = relations(notifications, ({ one }) => ({
  organization: one(organizations, {
    fields: [notifications.orgId],
    references: [organizations.id],
  }),
}));
