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
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";

// Enums
export const resourceCategoryEnum = pgEnum("resource_category", [
  "policy",
  "benefit",
  "form",
  "training",
  "tool",
  "contact",
  "other",
]);

export const resourceVisibilityEnum = pgEnum("resource_visibility", [
  "all",
  "department",
  "role",
]);

// Company Resources — quick links, forms, policies
export const companyResources = pgTable(
  "hr_company_resources",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Content
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    url: text("url"),
    // document_id FK deferred to Stage 6 (document management)

    // Categorization
    category: resourceCategoryEnum("category").notNull(),
    icon: varchar("icon", { length: 100 }), // Icon name or emoji

    // Targeting (who can see)
    visibility: resourceVisibilityEnum("visibility").notNull().default("all"),
    visibleToDepartments: uuid("visible_to_departments").array(),
    visibleToRoles: text("visible_to_roles").array(),

    // Display
    displayOrder: integer("display_order").notNull().default(0),
    isFeatured: boolean("is_featured").notNull().default(false),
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
  },
  (table) => [
    index("hr_company_resources_category_idx").on(table.category),
    index("hr_company_resources_org_id_idx").on(table.orgId),
  ],
);

export const companyResourcesRelations = relations(
  companyResources,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [companyResources.orgId],
      references: [organizations.id],
    }),
  }),
);
