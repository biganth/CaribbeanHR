import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  decimal,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { departments } from "./departments";

export const jobTitles = pgTable(
  "hr_job_titles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    payGrade: text("pay_grade"),
    minSalary: decimal("min_salary", { precision: 12, scale: 2 }).notNull(),
    maxSalary: decimal("max_salary", { precision: 12, scale: 2 }).notNull(),
    currency: varchar("currency", { length: 3 }).default("BBD").notNull(),
    departmentId: uuid("department_id").references(() => departments.id),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("hr_job_titles_org_id_idx").on(table.orgId),
    index("hr_job_titles_department_id_idx").on(table.departmentId),
  ],
);

export const jobTitlesRelations = relations(jobTitles, ({ one }) => ({
  organization: one(organizations, {
    fields: [jobTitles.orgId],
    references: [organizations.id],
  }),
  department: one(departments, {
    fields: [jobTitles.departmentId],
    references: [departments.id],
  }),
}));
