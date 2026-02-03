import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  decimal,
  date,
  jsonb,
  timestamp,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";

export const customFieldTypeEnum = pgEnum("custom_field_type", [
  "text",
  "number",
  "date",
  "boolean",
  "select",
  "multi_select",
  "url",
  "email",
  "phone",
]);

export const customFieldEntityEnum = pgEnum("custom_field_entity", [
  "employees",
  "departments",
  "locations",
]);

export const customFieldDefinitions = pgTable(
  "hr_custom_field_definitions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),
    fieldName: varchar("field_name", { length: 255 }).notNull(),
    fieldKey: varchar("field_key", { length: 100 }).notNull(),
    fieldType: customFieldTypeEnum("field_type").notNull(),
    options: jsonb("options").$type<string[]>(),
    isRequired: boolean("is_required").notNull().default(false),
    appliesTo: customFieldEntityEnum("applies_to").notNull().default("employees"),
    displayOrder: integer("display_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("hr_custom_field_definitions_org_id_idx").on(table.orgId),
    unique("hr_custom_field_definitions_org_id_field_key_unique").on(
      table.orgId,
      table.fieldKey,
    ),
  ],
);

export const customFieldDefinitionsRelations = relations(
  customFieldDefinitions,
  ({ one, many }) => ({
    organization: one(organizations, {
      fields: [customFieldDefinitions.orgId],
      references: [organizations.id],
    }),
    values: many(customFieldValues),
  }),
);

export const customFieldValues = pgTable(
  "hr_custom_field_values",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fieldDefinitionId: uuid("field_definition_id")
      .notNull()
      .references(() => customFieldDefinitions.id, { onDelete: "cascade" }),
    entityType: customFieldEntityEnum("entity_type").notNull(),
    entityId: uuid("entity_id").notNull(),
    valueText: text("value_text"),
    valueNumber: decimal("value_number", { precision: 15, scale: 4 }),
    valueDate: date("value_date"),
    valueBoolean: boolean("value_boolean"),
    valueJson: jsonb("value_json").$type<string[]>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("hr_custom_field_values_entity_idx").on(
      table.entityType,
      table.entityId,
    ),
    index("hr_custom_field_values_field_definition_id_idx").on(
      table.fieldDefinitionId,
    ),
  ],
);

export const customFieldValuesRelations = relations(
  customFieldValues,
  ({ one }) => ({
    fieldDefinition: one(customFieldDefinitions, {
      fields: [customFieldValues.fieldDefinitionId],
      references: [customFieldDefinitions.id],
    }),
  }),
);
