import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";

export const divisions = pgTable(
  "hr_divisions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),
    name: varchar("name", { length: 255 }).notNull(),
    code: varchar("code", { length: 50 }),
    description: text("description"),
    // Will reference employees table — uses Drizzle relations to avoid circular imports
    divisionHeadId: uuid("division_head_id"),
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
    index("hr_divisions_org_id_idx").on(table.orgId),
    unique("hr_divisions_org_id_code_unique").on(table.orgId, table.code),
  ],
);

export const divisionsRelations = relations(divisions, ({ one }) => ({
  organization: one(organizations, {
    fields: [divisions.orgId],
    references: [organizations.id],
  }),
}));
