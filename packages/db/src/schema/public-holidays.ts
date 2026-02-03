import {
  pgTable,
  uuid,
  varchar,
  date,
  integer,
  boolean,
  timestamp,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";

export const publicHolidays = pgTable(
  "hr_public_holidays",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Holiday details
    name: varchar("name", { length: 255 }).notNull(),
    date: date("date").notNull(),
    year: integer("year").notNull(),
    isObserved: boolean("is_observed").notNull().default(true),
    observedDate: date("observed_date"),
    country: varchar("country", { length: 100 }).notNull().default("Barbados"),
    isMandatory: boolean("is_mandatory").notNull().default(true),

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
    index("hr_public_holidays_date_idx").on(table.date),
    index("hr_public_holidays_year_idx").on(table.year),
    index("hr_public_holidays_org_id_idx").on(table.orgId),
    unique("hr_public_holidays_org_name_year_unique").on(
      table.orgId,
      table.name,
      table.year,
    ),
  ],
);

export const publicHolidaysRelations = relations(publicHolidays, ({ one }) => ({
  organization: one(organizations, {
    fields: [publicHolidays.orgId],
    references: [organizations.id],
  }),
}));
