import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  integer,
  timestamp,
  index,
  unique,
  primaryKey,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { employees } from "./employees";

// Enums
export const roleEnum = pgEnum("role", [
  "super_admin",
  "admin",
  "hr_manager",
  "manager",
  "employee",
]);

export const permissionModuleEnum = pgEnum("permission_module", [
  "hr_employees",
  "hr_departments",
  "time_off",
  "onboarding",
  "documents",
  "reports",
  "settings",
]);

export const permissionActionEnum = pgEnum("permission_action", [
  "create",
  "read",
  "update",
  "delete",
  "approve",
  "export",
]);

// Profiles — extends Supabase auth.users
export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey(), // FK to auth.users (not defaultRandom — set by Supabase)
    employeeId: uuid("employee_id").references(() => employees.id),
    email: varchar("email", { length: 255 }).notNull(),
    role: roleEnum("role").notNull().default("employee"),
    avatarUrl: text("avatar_url"),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    loginCount: integer("login_count").notNull().default(0),

    // Multi-tenancy
    orgId: uuid("org_id").references(() => organizations.id),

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
    index("profiles_org_id_idx").on(table.orgId),
    index("profiles_employee_id_idx").on(table.employeeId),
    index("profiles_role_idx").on(table.role),
  ],
);

export const profilesRelations = relations(profiles, ({ one }) => ({
  organization: one(organizations, {
    fields: [profiles.orgId],
    references: [organizations.id],
  }),
  employee: one(employees, {
    fields: [profiles.employeeId],
    references: [employees.id],
  }),
}));

// Permissions — module × action pairs
export const permissions = pgTable(
  "permissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 100 }).notNull().unique(),
    description: text("description"),
    module: permissionModuleEnum("module").notNull(),
    action: permissionActionEnum("action").notNull(),

    // Audit
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("permissions_module_action_unique").on(table.module, table.action),
    index("permissions_module_idx").on(table.module),
  ],
);

// Role–Permission junction table
export const rolePermissions = pgTable(
  "role_permissions",
  {
    role: roleEnum("role").notNull(),
    permissionId: uuid("permission_id")
      .notNull()
      .references(() => permissions.id, { onDelete: "cascade" }),

    // Audit
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.role, table.permissionId] }),
    index("role_permissions_role_idx").on(table.role),
  ],
);

export const rolePermissionsRelations = relations(
  rolePermissions,
  ({ one }) => ({
    permission: one(permissions, {
      fields: [rolePermissions.permissionId],
      references: [permissions.id],
    }),
  }),
);
