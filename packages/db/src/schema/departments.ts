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

export const departments = pgTable(
  "hr_departments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    // FK to organizations table — constraint will be added when organizations schema is created
    orgId: uuid("org_id").notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    code: varchar("code", { length: 50 }).notNull(),
    description: text("description"),
    parentId: uuid("parent_id"),
    // Will reference employees table once created
    departmentHeadId: uuid("department_head_id"),
    costCenter: varchar("cost_center", { length: 50 }),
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
    index("hr_departments_org_id_idx").on(table.orgId),
    index("hr_departments_parent_id_idx").on(table.parentId),
    unique("hr_departments_org_id_code_unique").on(table.orgId, table.code),
  ],
);

// Self-referencing FK for parentId is handled via Drizzle relations instead of
// a direct .references() constraint because Drizzle cannot reference a table
// within its own definition without causing a circular reference error.
export const departmentsRelations = relations(departments, ({ one, many }) => ({
  parent: one(departments, {
    fields: [departments.parentId],
    references: [departments.id],
    relationName: "departmentHierarchy",
  }),
  children: many(departments, {
    relationName: "departmentHierarchy",
  }),
}));
