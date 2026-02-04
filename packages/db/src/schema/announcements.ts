import {
  pgTable,
  pgEnum,
  uuid,
  text,
  varchar,
  boolean,
  timestamp,
  integer,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { employees } from "./employees";

// Enums
export const announcementTargetEnum = pgEnum("announcement_target", [
  "all",
  "department",
  "location",
  "specific",
]);

export const announcementPriorityEnum = pgEnum("announcement_priority", [
  "low",
  "normal",
  "high",
  "critical",
]);

export const announcementStatusEnum = pgEnum("announcement_status", [
  "draft",
  "published",
  "archived",
]);

// Announcements — company-wide or targeted announcements
export const announcements = pgTable(
  "hr_announcements",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Content
    title: varchar("title", { length: 255 }).notNull(),
    content: text("content").notNull(), // Markdown supported

    // Targeting
    targetAudience: announcementTargetEnum("target_audience")
      .notNull()
      .default("all"),
    targetDepartmentIds: uuid("target_department_ids").array(),
    targetLocationIds: uuid("target_location_ids").array(),
    targetEmployeeIds: uuid("target_employee_ids").array(),

    // Display
    priority: announcementPriorityEnum("priority").notNull().default("normal"),
    isPinned: boolean("is_pinned").notNull().default(false),
    showOnDashboard: boolean("show_on_dashboard").notNull().default(true),

    // Scheduling
    publishAt: timestamp("publish_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),

    // Status
    status: announcementStatusEnum("status").notNull().default("draft"),

    // Acknowledgment
    requiresAcknowledgment: boolean("requires_acknowledgment")
      .notNull()
      .default(false),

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
    publishedBy: uuid("published_by"),
  },
  (table) => [
    index("hr_announcements_status_idx").on(table.status),
    index("hr_announcements_publish_at_idx").on(table.publishAt),
    index("hr_announcements_org_id_idx").on(table.orgId),
  ],
);

export const announcementsRelations = relations(
  announcements,
  ({ one, many }) => ({
    organization: one(organizations, {
      fields: [announcements.orgId],
      references: [organizations.id],
    }),
    acknowledgments: many(announcementAcknowledgments),
  }),
);

// Announcement Acknowledgments — tracking who acknowledged
export const announcementAcknowledgments = pgTable(
  "hr_announcement_acknowledgments",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // References
    announcementId: uuid("announcement_id")
      .notNull()
      .references(() => announcements.id, { onDelete: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),

    // When
    acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true })
      .defaultNow()
      .notNull(),

    // Multi-tenancy
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),
  },
  (table) => [
    unique("hr_announcement_ack_unique").on(
      table.announcementId,
      table.employeeId,
    ),
    index("hr_announcement_ack_announcement_id_idx").on(table.announcementId),
    index("hr_announcement_ack_org_id_idx").on(table.orgId),
  ],
);

export const announcementAcknowledgmentsRelations = relations(
  announcementAcknowledgments,
  ({ one }) => ({
    announcement: one(announcements, {
      fields: [announcementAcknowledgments.announcementId],
      references: [announcements.id],
    }),
    employee: one(employees, {
      fields: [announcementAcknowledgments.employeeId],
      references: [employees.id],
    }),
    organization: one(organizations, {
      fields: [announcementAcknowledgments.orgId],
      references: [organizations.id],
    }),
  }),
);
