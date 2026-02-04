import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  timestamp,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";

// Enums
export const documentCategoryVisibilityEnum = pgEnum(
  "document_category_visibility",
  ["all_employees", "managers", "hr_only", "admin_only"],
);

// Document Categories — hierarchical folders with visibility settings
export const documentCategories = pgTable(
  "hr_document_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Content
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    slug: varchar("slug", { length: 255 }).notNull(),

    // Hierarchy
    parentId: uuid("parent_id"),

    // Access
    visibility: documentCategoryVisibilityEnum("visibility")
      .notNull()
      .default("all_employees"),

    // Display
    sortOrder: integer("sort_order").notNull().default(0),
    icon: varchar("icon", { length: 100 }),
    isActive: boolean("is_active").notNull().default(true),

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
    unique("hr_document_categories_org_slug_unique").on(
      table.orgId,
      table.slug,
    ),
    index("hr_document_categories_parent_id_idx").on(table.parentId),
    index("hr_document_categories_org_id_idx").on(table.orgId),
  ],
);

// Self-referencing FK handled via relations (same pattern as departments)
export const documentCategoriesRelations = relations(
  documentCategories,
  ({ one, many }) => ({
    parent: one(documentCategories, {
      fields: [documentCategories.parentId],
      references: [documentCategories.id],
      relationName: "categoryHierarchy",
    }),
    children: many(documentCategories, {
      relationName: "categoryHierarchy",
    }),
    organization: one(organizations, {
      fields: [documentCategories.orgId],
      references: [organizations.id],
    }),
  }),
);
