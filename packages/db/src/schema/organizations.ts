import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

export const organizations = pgTable("organizations", {
  id: uuid("id").primaryKey().defaultRandom(),

  // Identity
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  domain: varchar("domain", { length: 255 }),
  logo_url: text("logo_url"),

  // Address
  address_line_1: varchar("address_line_1", { length: 255 }),
  address_line_2: varchar("address_line_2", { length: 255 }),
  city: varchar("city", { length: 100 }),
  state_province: varchar("state_province", { length: 100 }),
  country: varchar("country", { length: 100 }).default("Barbados"),
  postal_code: varchar("postal_code", { length: 20 }),

  // Contact
  phone: varchar("phone", { length: 50 }),
  email: varchar("email", { length: 255 }),

  // Settings
  timezone: varchar("timezone", { length: 100 })
    .notNull()
    .default("America/Barbados"),
  currency: varchar("currency", { length: 3 }).notNull().default("BBD"),
  settings: jsonb("settings").$type<Record<string, unknown>>().default({}),

  // Audit
  created_at: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  created_by: uuid("created_by"),
  updated_by: uuid("updated_by"),

  // Soft delete
  deleted_at: timestamp("deleted_at", { withTimezone: true }),
});
