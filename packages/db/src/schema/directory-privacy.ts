import {
  pgTable,
  uuid,
  boolean,
  timestamp,
  unique,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { employees } from "./employees";

// Directory Privacy — employee privacy settings for directory visibility
export const directoryPrivacy = pgTable(
  "hr_directory_privacy",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // One row per employee
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),

    // What to show in directory
    showPersonalEmail: boolean("show_personal_email").notNull().default(false),
    showPersonalPhone: boolean("show_personal_phone").notNull().default(false),
    showMobilePhone: boolean("show_mobile_phone").notNull().default(true),
    showBirthday: boolean("show_birthday").notNull().default(true), // Month/day only, not year
    showWorkAnniversary: boolean("show_work_anniversary")
      .notNull()
      .default(true),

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
    unique("hr_directory_privacy_employee_id_unique").on(table.employeeId),
    index("hr_directory_privacy_org_id_idx").on(table.orgId),
  ],
);

export const directoryPrivacyRelations = relations(
  directoryPrivacy,
  ({ one }) => ({
    employee: one(employees, {
      fields: [directoryPrivacy.employeeId],
      references: [employees.id],
    }),
    organization: one(organizations, {
      fields: [directoryPrivacy.orgId],
      references: [organizations.id],
    }),
  }),
);
