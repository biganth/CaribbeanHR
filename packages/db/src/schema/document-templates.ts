import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  index,
  unique,
  jsonb,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { documentCategories } from "./document-categories";

// Enums
export const documentTemplateStatusEnum = pgEnum("document_template_status", [
  "draft",
  "active",
  "archived",
]);

// Document Templates — templates with placeholders for document generation
export const documentTemplates = pgTable(
  "hr_document_templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Content
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    content: text("content").notNull(), // HTML with {{placeholder}} syntax

    // Placeholders metadata (for UI: list of available placeholders)
    // e.g. [{ key: "employee_name", label: "Employee Name", type: "text" }]
    placeholders: jsonb("placeholders"),

    // Categorization
    categoryId: uuid("category_id").references(() => documentCategories.id, {
      onDelete: "set null",
    }),

    // Status
    status: documentTemplateStatusEnum("status").notNull().default("draft"),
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
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    unique("hr_document_templates_org_name_unique").on(
      table.orgId,
      table.name,
    ),
    index("hr_document_templates_category_id_idx").on(table.categoryId),
    index("hr_document_templates_status_idx").on(table.status),
    index("hr_document_templates_org_id_idx").on(table.orgId),
  ],
);

export const documentTemplatesRelations = relations(
  documentTemplates,
  ({ one }) => ({
    category: one(documentCategories, {
      fields: [documentTemplates.categoryId],
      references: [documentCategories.id],
    }),
    organization: one(organizations, {
      fields: [documentTemplates.orgId],
      references: [organizations.id],
    }),
  }),
);
