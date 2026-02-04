import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  boolean,
  timestamp,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";

// Enums
export const notificationFrequencyEnum = pgEnum("notification_frequency", [
  "immediate",
  "daily_digest",
  "weekly_digest",
  "never",
]);

// Notification Preferences — per-user delivery preferences
export const notificationPreferences = pgTable(
  "hr_notification_preferences",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Who
    userId: uuid("user_id").notNull(), // auth.users id

    // What notification type (matches notification_type enum values)
    notificationType: varchar("notification_type", { length: 100 }).notNull(),

    // Delivery channels
    inApp: boolean("in_app").notNull().default(true),
    email: boolean("email").notNull().default(true),
    push: boolean("push").notNull().default(false),

    // Frequency for digest types
    frequency: notificationFrequencyEnum("frequency")
      .notNull()
      .default("immediate"),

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
    unique("hr_notification_preferences_user_type_unique").on(
      table.userId,
      table.notificationType,
    ),
    index("hr_notification_preferences_user_id_idx").on(table.userId),
    index("hr_notification_preferences_org_id_idx").on(table.orgId),
  ],
);

export const notificationPreferencesRelations = relations(
  notificationPreferences,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [notificationPreferences.orgId],
      references: [organizations.id],
    }),
  }),
);
