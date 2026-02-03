import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { organizations } from "./organizations";

export const addressTypeEnum = pgEnum("address_type", [
  "home",
  "mailing",
  "emergency",
  "other",
]);

export const employeeAddresses = pgTable(
  "hr_employee_addresses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),
    // FK to employees table — constraint will be added when employees schema is created
    employeeId: uuid("employee_id").notNull(),
    addressType: addressTypeEnum("address_type").notNull(),
    addressLine1: varchar("address_line_1", { length: 255 }).notNull(),
    addressLine2: varchar("address_line_2", { length: 255 }),
    city: varchar("city", { length: 100 }).notNull(),
    // Barbados uses parishes instead of states/provinces
    parish: varchar("parish", { length: 100 }),
    postalCode: varchar("postal_code", { length: 20 }),
    country: varchar("country", { length: 100 }).default("Barbados").notNull(),
    isPrimary: boolean("is_primary").default(false).notNull(),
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
    index("hr_employee_addresses_org_id_idx").on(table.orgId),
    index("hr_employee_addresses_employee_id_idx").on(table.employeeId),
  ],
);
